import os
from datetime import datetime, timedelta, timezone
import pytest
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, Session, create_engine, select
from sqlmodel.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["AUTO_SEED"] = "false"

from app.main import app
from app.database import get_session
from app.models import (
    User,
    UserRole,
    Product,
    Debtor,
    Expense,
    ExpenseCategory,
    StaffWorkSession,
    Sale,
    PaymentMethod,
)
from app.auth import hash_password, create_access_token

client = TestClient(app)

@pytest.fixture(name="session", autouse=True)
def session_fixture():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        def get_session_override():
            return session
        app.dependency_overrides[get_session] = get_session_override

        # Seed admin and cashiers
        owner = User(
            username="owner",
            full_name="Alisher Usmonov",
            role=UserRole.OWNER,
            hashed_password=hash_password("owner123")
        )
        cashier1 = User(
            username="cashier_aziza",
            full_name="Aziza Karimova (1-smena)",
            role=UserRole.CASHIER,
            hashed_password=hash_password("cashier123")
        )
        product = Product(
            name="Test Non",
            barcode="4780009999999",
            sale_price=4000.0,
            purchase_price=3000.0,
            stock_quantity=50.0,
            unit="dona",
            is_quick=True
        )
        scale_product = Product(
            name="Olma Qizil (Tarozi)",
            barcode="2100123",
            sale_price=15000.0,
            purchase_price=10000.0,
            stock_quantity=100.0,
            unit="kg"
        )
        debtor = Debtor(
            full_name="Bobur Mirzo",
            phone="+998901234567",
            balance=0.0,
            due_date="2026-11-20"
        )
        session.add(owner)
        session.add(cashier1)
        session.add(product)
        session.add(scale_product)
        session.add(debtor)
        session.commit()
        session.refresh(owner)
        session.refresh(product)
        session.refresh(scale_product)
        session.refresh(debtor)

        yield session

    app.dependency_overrides.clear()


def test_auth_and_cashier_switch(session):
    assert client.get("/api/v1/auth/cashiers").status_code == 401
    assert client.post("/api/v1/auth/switch-cashier", json={"cashier_id": 1, "password": "cashier123"}).status_code == 401

    # Login as cashier via /token
    res = client.post("/api/v1/auth/token", json={"username": "cashier_aziza", "password": "cashier123"})
    assert res.status_code == 200
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Get active cashiers list
    c_res = client.get("/api/v1/auth/cashiers", headers=headers)
    assert c_res.status_code == 200
    cashiers = c_res.json()
    assert len(cashiers) >= 1

    # Switching requires both a valid session and the selected cashier's password.
    wrong = client.post("/api/v1/auth/switch-cashier", json={"cashier_id": cashiers[0]["id"], "password": "wrong-password"}, headers=headers)
    assert wrong.status_code == 401
    sw_res = client.post("/api/v1/auth/switch-cashier", json={"cashier_id": cashiers[0]["id"], "password": "cashier123"}, headers=headers)
    assert sw_res.status_code == 200
    assert "access_token" in sw_res.json()


def test_owner_can_rotate_password(session):
    token = client.post("/api/v1/auth/token", json={"username": "owner", "password": "owner123"}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    for bad_pin in ("short", "123", "12345", "12ab"):
        assert client.post("/api/v1/auth/change-password", json={
            "current_password": "owner123",
            "new_password": bad_pin
        }, headers=headers).status_code == 422

    changed = client.post("/api/v1/auth/change-password", json={
        "current_password": "owner123",
        "new_password": "4829"
    }, headers=headers)
    assert changed.status_code == 204
    assert client.post("/api/v1/auth/token", json={"username": "owner", "password": "owner123"}).status_code == 401
    assert client.post("/api/v1/auth/token", json={"username": "owner", "password": "4829"}).status_code == 200


def test_only_owner_can_create_cashiers(session):
    cashier_token = client.post("/api/v1/auth/token", json={
        "username": "cashier_aziza", "password": "cashier123"
    }).json()["access_token"]
    cashier_headers = {"Authorization": f"Bearer {cashier_token}"}
    payload = {"username": "new_cashier", "full_name": "New Cashier", "password": "5931"}
    assert client.post("/api/v1/auth/cashiers", json=payload, headers=cashier_headers).status_code == 403

    owner_token = client.post("/api/v1/auth/token", json={
        "username": "owner", "password": "owner123"
    }).json()["access_token"]
    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    assert client.post("/api/v1/auth/cashiers", json={**payload, "password": "short"}, headers=owner_headers).status_code == 422
    assert client.post("/api/v1/auth/cashiers", json={**payload, "password": "12ab"}, headers=owner_headers).status_code == 422
    created = client.post("/api/v1/auth/cashiers", json=payload, headers=owner_headers)
    assert created.status_code == 201
    assert created.json()["username"] == "new_cashier"


def test_weight_barcode_parser(session):
    # Barcode prefix 21, PLU 00123, weight 1250g (1.25kg), checksum digit 3
    # 2100123012503 -> matches Product.barcode == '2100123'
    owner_token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {owner_token}"}

    res = client.get("/api/v1/products/barcode/2100123012503", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "Olma Qizil (Tarozi)"
    assert data["detected_weight"] == 1.25


def test_checkout_persists_sale_and_updates_stock(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    prod = session.exec(select(Product).where(Product.barcode == "4780009999999")).first()
    init_stock = prod.stock_quantity

    checkout_payload = {
        "items": [{"product_id": prod.id, "quantity": 2.0}],
        "payment_method": "CASH",
        "cash_received": 8000.0
    }
    res = client.post("/api/v1/pos/checkout", json=checkout_payload, headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_amount"] == 8000.0
    assert data["payment_method"] == "CASH"

    # Verify stock decremented
    session.refresh(prod)
    assert prod.stock_quantity == init_stock - 2.0

    # Verify analytics reflect the sale
    an_res = client.get("/api/v1/analytics/dashboard", headers=headers)
    assert an_res.status_code == 200
    an_data = an_res.json()
    assert an_data["revenue"] == 8000.0


def test_debt_checkout_and_due_date(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    debtor = session.exec(select(Debtor)).first()
    prod = session.exec(select(Product)).first()

    checkout_payload = {
        "items": [{"product_id": prod.id, "quantity": 1.0}],
        "payment_method": "DEBT",
        "debtor_id": debtor.id,
        "due_date": "2026-11-25"
    }
    res = client.post("/api/v1/pos/checkout", json=checkout_payload, headers=headers)
    assert res.status_code == 200
    session.refresh(debtor)
    assert debtor.balance == prod.sale_price
    assert debtor.due_date == "2026-11-25"


def test_clear_catalog_and_reseed(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # Clear catalog
    clr_res = client.post("/api/v1/products/clear-catalog", headers=headers, json={"confirmation": "DELETE ALL STORE DATA", "current_password": "owner123"})
    assert clr_res.status_code == 200

    # Products count should be 0
    p_res = client.get("/api/v1/products", headers=headers)
    assert p_res.status_code == 200
    assert len(p_res.json()["items"]) == 0

    # Reseed catalog
    reseed_res = client.post("/api/v1/products/reseed-catalog?target_count=50", headers=headers)
    assert reseed_res.status_code == 200
    p_res2 = client.get("/api/v1/products", headers=headers)
    assert len(p_res2.json()["items"]) > 0


def test_ai_store_assistant(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # Voice debt parsing
    voice_res = client.post(
        "/api/v1/ai/parse-debt-voice",
        json={"speech_text": "Alisher aka 50 ming so'm nonga oldi, dushanba beradi"},
        headers=headers
    )
    assert voice_res.status_code == 200
    v_data = voice_res.json()
    assert "Alisher" in v_data["debtor_name"]
    assert v_data["amount"] == 50000.0
    assert "dushanba" in (v_data.get("due_date_label") or "").lower() or v_data.get("due_date") is not None

    # Smart store assistant natural query
    ai_res = client.post(
        "/api/v1/ai/assistant",
        json={"query": "Bugun qancha savdo bo'ldi?"},
        headers=headers
    )
    assert ai_res.status_code == 200
    assert "savdo" in ai_res.json()["answer"].lower() or "tushum" in ai_res.json()["answer"].lower()

    # Smart store assistant numbered menu "1"
    ai_num1 = client.post(
        "/api/v1/ai/assistant",
        json={"query": "1"},
        headers=headers
    )
    assert ai_num1.status_code == 200
    assert "kunlik savdo" in ai_num1.json()["answer"].lower() or "tushum" in ai_num1.json()["answer"].lower()


def test_transliteration_and_quick_products(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # Search Latin "Test Non" with Cyrillic "тест" or "нон"
    res_cyr = client.get("/api/v1/products?search=нон", headers=headers)
    assert res_cyr.status_code == 200
    items = res_cyr.json()["items"]
    assert len(items) >= 1
    assert any("non" in it["name"].lower() for it in items)

    # Search with "буханка" (synonym maps to non/buxanka)
    res_syn = client.get("/api/v1/products?search=буханка", headers=headers)
    assert res_syn.status_code == 200

    # Quick products endpoint
    quick_res = client.get("/api/v1/products/quick", headers=headers)
    assert quick_res.status_code == 200
    quick_items = quick_res.json()
    assert len(quick_items) >= 1
    assert quick_items[0]["is_quick"] is True


def test_expense_delete(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # Create expense
    exp_res = client.post(
        "/api/v1/expenses",
        json={
            "category": "UTILITIES",
            "amount": 25000.0,
            "description": "Elektr energiyasi to'lovi"
        },
        headers=headers
    )
    assert exp_res.status_code == 200
    exp_id = exp_res.json()["id"]

    # Delete expense
    del_res = client.delete(f"/api/v1/expenses/{exp_id}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "ok"

    # Verify not found
    del_again = client.delete(f"/api/v1/expenses/{exp_id}", headers=headers)
    assert del_again.status_code == 404


def test_voice_command_actions(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Open scanner
    res_sc = client.post(
        "/api/v1/ai/voice-command",
        json={"speech_text": "Skanerni och", "language": "uz"},
        headers=headers
    )
    assert res_sc.status_code == 200
    assert res_sc.json()["action"] == "open_scanner"
    assert "ochildi" in res_sc.json()["voice_text"].lower()

    # 2. Add to cart
    res_cart = client.post(
        "/api/v1/ai/voice-command",
        json={"speech_text": "Savatga 2 ta non qo'sh", "language": "uz"},
        headers=headers
    )
    assert res_cart.status_code == 200
    assert res_cart.json()["action"] == "add_to_cart"
    assert res_cart.json()["data"]["quantity"] == 2.0
    assert "non" in res_cart.json()["data"]["product"]["name"].lower()

    # 3. Calculate finances / profit
    res_fin = client.post(
        "/api/v1/ai/voice-command",
        json={"speech_text": "Bugungi foyda va marja qancha?", "language": "uz"},
        headers=headers
    )
    assert res_fin.status_code == 200
    assert res_fin.json()["action"] == "calculate_finances"
    assert "profit" in res_fin.json()["data"]

    # 4. Debt voice command
    res_debt = client.post(
        "/api/v1/ai/voice-command",
        json={"speech_text": "Bobur Mirzoga 30 ming qarz yoz", "language": "uz"},
        headers=headers
    )
    assert res_debt.status_code == 200
    assert res_debt.json()["action"] == "open_debt"
    assert res_debt.json()["data"]["amount"] == 30000.0


def test_scan_image_barcode(session):
    import io, qrcode
    qr = qrcode.make('4780009999999')
    buf = io.BytesIO()
    qr.save(buf, format='PNG')
    buf.seek(0)

    token = create_access_token({"sub": "cashier_aziza", "role": "cashier"})
    headers = {"Authorization": f"Bearer {token}"}
    res = client.post(
        '/api/v1/pos/scan-image',
        headers=headers,
        files={'file': ('test_qr.png', buf.getvalue(), 'image/png')}
    )
    assert res.status_code == 200
    data = res.json()
    assert data['success'] is True
    assert data['barcode'] == '4780009999999'
    assert data['product'] is not None
    assert data['product']['name'] == 'Test Non'


def test_day_details_and_custom_date_analytics(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    from datetime import date
    today_str = date.today().isoformat()

    # Query day-details
    res = client.get(f"/api/v1/analytics/day-details?date_str={today_str}", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "revenue" in data
    assert "sales_count" in data
    assert "cogs" in data
    assert "net_profit" in data
    assert "sales" in data

    # Query custom date dashboard
    res_dash = client.get(f"/api/v1/analytics/dashboard?period=custom&date={today_str}", headers=headers)
    assert res_dash.status_code == 200
    dash_data = res_dash.json()
    assert "revenue" in dash_data
    assert "daily_breakdown" in dash_data


def test_supplier_reconciliation_and_autocreate_product(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create a supplier
    res_sup = client.post(
        "/api/v1/suppliers",
        json={"name": "Sut Mahsulotlari MCHJ", "phone": "+998901234567"},
        headers=headers
    )
    assert res_sup.status_code == 200
    supplier_id = res_sup.json()["id"]

    # 2. Create invoice with missing product name -> auto creates product!
    res_inv = client.post(
        "/api/v1/suppliers/invoices",
        json={
            "supplier_id": supplier_id,
            "items": [
                {"product_name": "Qaymoq 200g", "quantity": 15, "purchase_price": 12000}
            ],
            "paid_amount": 50000
        },
        headers=headers
    )
    assert res_inv.status_code == 200
    inv_data = res_inv.json()
    assert inv_data["total_amount"] == 15 * 12000
    assert inv_data["debt_to_supplier"] == (15 * 12000) - 50000

    # 3. Check reconciliation endpoint
    res_rec = client.get(f"/api/v1/suppliers/{supplier_id}/reconciliation", headers=headers)
    assert res_rec.status_code == 200
    rec_data = res_rec.json()
    assert rec_data["supplier"]["id"] == supplier_id
    assert rec_data["summary"]["total_invoiced"] == 180000
    assert rec_data["summary"]["total_paid"] == 50000
    assert rec_data["summary"]["current_debt"] == 130000
    assert len(rec_data["invoices"]) >= 1


def test_inventory_act_and_stock_movements(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create an inventory act
    res_act = client.post(
        "/api/v1/inventory/act",
        json={"name": "Oylik inventarizatsiya - Mart", "description": "Do'kon to'liq qayta sanash"},
        headers=headers
    )
    assert res_act.status_code == 200
    act_data = res_act.json()
    act_id = act_data["id"]
    assert act_data["total_products"] >= 1
    assert act_data["status"] == "IN_PROGRESS"

    # Find a product
    prod = session.exec(select(Product).where(Product.is_active == True)).first()
    assert prod is not None
    original_stock = prod.stock_quantity

    # 2. Scan item with surplus count (+5)
    new_counted = original_stock + 5.0
    res_scan = client.post(
        f"/api/v1/inventory/act/{act_id}/scan",
        json={"product_id": prod.id, "actual_quantity": new_counted, "note": "Ortiqcha 5 ta topildi"},
        headers=headers
    )
    assert res_scan.status_code == 200
    scan_data = res_scan.json()
    assert scan_data["diff"] == 5.0
    assert scan_data["is_surplus"] is True

    # 3. Apply the act
    res_apply = client.post(f"/api/v1/inventory/act/{act_id}/apply", headers=headers)
    assert res_apply.status_code == 200
    assert res_apply.json()["adjusted_products_count"] >= 1

    # 4. Verify product stock is updated
    session.refresh(prod)
    assert prod.stock_quantity == new_counted

    # 5. Verify StockMovement was recorded
    res_mov = client.get(f"/api/v1/inventory/movements?product_id={prod.id}", headers=headers)
    assert res_mov.status_code == 200
    mov_data = res_mov.json()
    assert mov_data["total"] >= 1
    latest_mov = mov_data["items"][0]
    assert latest_mov["movement_type"] == "REVISION_ADJUSTMENT"
    assert latest_mov["quantity_delta"] == 5.0
    assert latest_mov["new_stock"] == new_counted


def test_cash_shifts_and_refunds_and_scale_barcodes(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Open a cash shift with 100 000 so'm initial drawer cash
    res_open = client.post(
        "/api/v1/pos/shift/open",
        json={"initial_cash": 100000.0, "note": "Ertalabki smena (Dada)"},
        headers=headers
    )
    assert res_open.status_code == 200
    shift_data = res_open.json()
    assert shift_data["initial_cash"] == 100000.0
    assert shift_data["success"] is True

    # 2. Check current shift status
    res_cur = client.get("/api/v1/pos/shift/current", headers=headers)
    assert res_cur.status_code == 200
    assert res_cur.json()["is_open"] is True
    assert res_cur.json()["shift"]["expected_cash"] == 100000.0

    # 3. Cash In action: add 50 000 so'm for change
    res_cin = client.post(
        "/api/v1/pos/shift/cash-action",
        json={"action_type": "CASH_IN", "amount": 50000.0, "reason": "Mayda pul qo'shildi"},
        headers=headers
    )
    assert res_cin.status_code == 200
    assert res_cin.json()["expected_cash"] == 150000.0

    # 4. Scale barcode checkout: product code 2100123 with weight 1.500 kg (1500 grams) -> barcode 2100123015004
    scale_prod = session.exec(select(Product).where(Product.barcode == "2100123")).first()
    assert scale_prod is not None
    orig_scale_stock = scale_prod.stock_quantity

    res_sale = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"barcode": "2100123015004", "quantity": 1.0}],
            "payment_method": "CASH",
            "cash_received": 50000.0
        },
        headers=headers
    )
    assert res_sale.status_code == 200
    sale_data = res_sale.json()
    receipt_num = sale_data["receipt_number"]
    assert sale_data["items"][0]["quantity"] == 1.5
    assert sale_data["total_amount"] == round(scale_prod.sale_price * 1.5, 2)

    # Verify inventory decremented by 1.5 kg
    session.refresh(scale_prod)
    assert scale_prod.stock_quantity == round(orig_scale_stock - 1.5, 3)

    # 5. Look up receipt details
    res_rcpt = client.get(f"/api/v1/pos/receipt/{receipt_num}", headers=headers)
    assert res_rcpt.status_code == 200
    rcpt_data = res_rcpt.json()
    assert rcpt_data["receipt_number"] == receipt_num
    assert rcpt_data["items"][0]["refundable_quantity"] == 1.5

    # 6. Refund partial item: return 0.5 kg
    res_ref = client.post(
        "/api/v1/pos/refund",
        json={
            "receipt_number": receipt_num,
            "items": [{"product_id": scale_prod.id, "quantity": 0.5}],
            "reason": "Mijozga ko'plik qildi"
        },
        headers=headers
    )
    assert res_ref.status_code == 200
    ref_data = res_ref.json()
    assert ref_data["success"] is True
    assert ref_data["cash_refunded"] == round(scale_prod.sale_price * 0.5, 2)

    # Verify inventory was restored by 0.5 kg
    session.refresh(scale_prod)
    assert scale_prod.stock_quantity == round(orig_scale_stock - 1.0, 3)

    # 7. Close shift with actual cash count
    res_close = client.post(
        "/api/v1/pos/shift/close",
        json={"actual_cash": 160000.0, "note": "Kechki smena yakuni"},
        headers=headers
    )
    assert res_close.status_code == 200
    close_data = res_close.json()
    assert close_data["status"] == "CLOSED"
    assert "difference" in close_data
    assert close_data["refunds_count"] >= 1


def test_enhanced_voice_debt_parser_and_multi_store(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Voice debt with phone number & relative deadline (3 kundan keyin)
    res1 = client.post(
        "/api/v1/ai/parse-debt-voice",
        json={"speech_text": "Valisher aka +998 90 123 45 67 30 ming qarz oldi 3 kundan keyin", "language": "uz"},
        headers=headers
    )
    assert res1.status_code == 200
    d1 = res1.json()
    assert d1["transaction_type"] == "DEBT_INCREASE"
    assert d1["phone"] == "+998901234567"
    assert d1["amount"] == 30000.0
    assert d1["due_date"] is not None

    # 2. Voice payment intent detection ("to'ladi")
    res2 = client.post(
        "/api/v1/ai/parse-debt-voice",
        json={"speech_text": "Alisher aka 50 ming qarz to'ladi", "language": "uz"},
        headers=headers
    )
    assert res2.status_code == 200
    d2 = res2.json()
    assert d2["transaction_type"] == "DEBT_PAYMENT"
    assert d2["amount"] == 50000.0

    # 3. Item price estimation from catalog ("2 ta non" -> Test Non 4000 * 2 = 8000)
    res3 = client.post(
        "/api/v1/ai/parse-debt-voice",
        json={"speech_text": "Sardor 2 ta non qarzga oldi", "language": "uz"},
        headers=headers
    )
    assert res3.status_code == 200
    d3 = res3.json()
    assert d3["amount"] == 8000.0

    # 4. Multi-store / Tobacco outlet readiness
    res_st = client.post(
        "/api/v1/pos/stores",
        json={"name": "Tobacco House #1", "store_type": "tobacco", "address": "Chilonzor 5"},
        headers=headers
    )
    assert res_st.status_code == 200
    assert res_st.json()["store_type"] == "tobacco"

    res_list = client.get("/api/v1/pos/stores", headers=headers)
    assert res_list.status_code == 200
    assert len(res_list.json()) >= 1


def test_offline_assets_served(session):
    res_html = client.get("/")
    assert res_html.status_code == 200
    assert "cdn.tailwindcss.com" not in res_html.text
    assert "/static/app.css" in res_html.text
    assert "/static/vendor/tesseract.min.js" in res_html.text

    res_css = client.get("/static/app.css")
    assert res_css.status_code == 200
    assert len(res_css.content) > 5000


def test_expiry_discount_receipts_and_telegram_status(session):
    from datetime import date, timedelta
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Product with expiry date within 3 days
    soon_date = (date.today() + timedelta(days=3)).isoformat()
    res_p = client.post(
        "/api/v1/products",
        json={
            "barcode": "4780005551112",
            "name": "Kefir 500ml",
            "purchase_price": 6000,
            "sale_price": 8000,
            "stock_quantity": 20,
            "expiry_date": soon_date,
        },
        headers=headers,
    )
    assert res_p.status_code == 200
    created_p = res_p.json()
    assert created_p["expiry_date"] == soon_date
    assert created_p["is_expiring_soon"] is True
    assert created_p["name"] == "Kefir 500ml"

    # Filter expiring_soon_only
    res_exp = client.get("/api/v1/products?expiring_soon_only=true", headers=headers)
    assert res_exp.status_code == 200
    assert any(it["barcode"] == "4780005551112" for it in res_exp.json()["items"])

    # 2. Checkout with discount_amount
    res_chk = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"product_id": created_p["id"], "quantity": 2}],
            "payment_method": "CASH",
            "discount_amount": 1000,
            "cash_received": 15000,
        },
        headers=headers,
    )
    assert res_chk.status_code == 200
    chk = res_chk.json()
    assert chk["gross_total"] == 16000.0
    assert chk["discount_amount"] == 1000.0
    assert chk["total_amount"] == 15000.0

    # 3. Recent receipts listing endpoint
    res_rcpts = client.get("/api/v1/pos/receipts?limit=10", headers=headers)
    assert res_rcpts.status_code == 200
    rcpts = res_rcpts.json()
    assert any(r["receipt_number"] == chk["receipt_number"] and r["discount_amount"] == 1000.0 for r in rcpts)

    # 4. Telegram status endpoint (safe masked response)
    res_tg = client.get("/api/v1/telegram/status", headers=headers)
    assert res_tg.status_code == 200
    assert "configured" in res_tg.json()


def test_ensure_categories_and_purge_demo_data(session):
    from app.seed import seed_database, ensure_default_categories
    cats = ensure_default_categories(session)
    assert len(cats) >= 11
    assert any("Tamaki" in k for k in cats)

    stats = seed_database(session, target_sku_count=30)

    # Real product added by owner should survive demo purge
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}
    real_res = client.post(
        "/api/v1/products",
        json={
            "barcode": "4780007778889",
            "name": "Real Milk 1L",
            "purchase_price": 8000,
            "sale_price": 11000,
            "stock_quantity": 12,
        },
        headers=headers,
    )
    assert real_res.status_code == 200

    purge_res = client.post("/api/v1/products/purge-demo", headers=headers)
    assert purge_res.status_code == 200
    removed = purge_res.json()["removed"]
    assert removed["products"] == stats["products"] == 28
    assert removed["suppliers"] >= 3
    assert removed["debtors"] >= 5

    remaining = session.exec(select(Product)).all()
    barcodes = {p.barcode for p in remaining}
    assert "4780007778889" in barcodes
    assert not any(b.startswith("460700000") for b in barcodes)


def test_uz_tax_profile_tobacco_datamatrix_and_report(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Configure Uzbekistan taxpayer profile with strict tobacco DataMatrix check & VAT 12%
    res_prof = client.put(
        "/api/v1/tax/profile",
        json={
            "legal_name": "YaTT Shoxrux Tamaki",
            "inn_stir": "123456789",
            "tax_regime": "VAT_12",
            "tax_rate_percent": 12.0,
            "tobacco_license_note": "Soliq tamaki yig'imi 2026 to'langan",
            "strict_tobacco_marking": True,
        },
        headers=headers,
    )
    assert res_prof.status_code == 200
    assert res_prof.json()["profile"]["inn_stir"] == "123456789"

    # 2. Create tobacco product with 17-digit IKPU & VAT 12%
    res_prod = client.post(
        "/api/v1/products",
        json={
            "barcode": "4606203099999",
            "name": "Winston Blue KS",
            "purchase_price": 22000,
            "sale_price": 28000,
            "stock_quantity": 20,
            "ikpu_code": "02402001001000001",
            "vat_rate": 12.0,
            "is_tobacco": True,
            "requires_marking": True,
        },
        headers=headers,
    )
    assert res_prod.status_code == 200
    tob_prod = res_prod.json()
    assert tob_prod["ikpu_valid"] is True
    assert tob_prod["is_tobacco"] is True
    assert tob_prod["requires_marking"] is True

    # 3. Scanning GS1 DataMatrix matches pack GTIN and extracts marking_code
    from urllib.parse import quote
    dm_raw = "010460620309999921PACK001\x1d93AB12"
    res_dm = client.get(f"/api/v1/products/barcode/{quote(dm_raw)}", headers=headers)
    assert res_dm.status_code == 200
    dm_data = res_dm.json()
    assert dm_data["id"] == tob_prod["id"]
    assert dm_data["detected_marking_code"] == "010460620309999921PACK00193AB12"
    assert dm_data["marking_already_sold"] is False

    # 4. Strict mode blocks tobacco checkout without DataMatrix
    res_block = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"product_id": tob_prod["id"], "quantity": 1}],
            "payment_method": "CARD",
        },
        headers=headers,
    )
    assert res_block.status_code == 400

    # 5. Checkout with DataMatrix succeeds and computes VAT 12%
    res_ok = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"product_id": tob_prod["id"], "quantity": 1, "marking_code": dm_data["detected_marking_code"]}],
            "payment_method": "CARD",
        },
        headers=headers,
    )
    assert res_ok.status_code == 200
    chk = res_ok.json()
    assert chk["vat_amount"] == round(28000 * 12.0 / 112.0, 2)
    assert chk["tax_profile"]["inn_stir"] == "123456789"
    assert chk["items"][0]["marking_code"] == "010460620309999921PACK00193AB12"

    # 6. Selling the exact same DataMatrix pack a second time is rejected (409)
    res_dup = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"product_id": tob_prod["id"], "quantity": 1, "marking_code": dm_data["detected_marking_code"]}],
            "payment_method": "CARD",
        },
        headers=headers,
    )
    assert res_dup.status_code == 409

    # 7. Switch to IP Turnover 1% and verify tax report + tobacco ledger + CSV + MXIK search
    client.put("/api/v1/tax/profile", json={"tax_regime": "TURNOVER_1", "tax_rate_percent": 1.0}, headers=headers)
    res_rep = client.get("/api/v1/tax/report?period=today", headers=headers)
    assert res_rep.status_code == 200
    rep = res_rep.json()
    assert rep["summary"]["net_taxable_revenue"] >= 28000.0
    assert rep["summary"]["estimated_tax_due"] == round(rep["summary"]["net_taxable_revenue"] * 0.01, 2)
    assert rep["tobacco_and_marking"]["tobacco_units_sold"] == 1.0
    assert rep["tobacco_and_marking"]["marked_with_datamatrix_count"] == 1
    assert rep["tobacco_and_marking"]["missing_datamatrix_count"] == 0
    assert len(rep["tobacco_and_marking"]["marking_ledger"]) == 1
    assert any(r["ikpu_code"] == "02402001001000001" for r in rep["ikpu_breakdown"])

    res_csv = client.get("/api/v1/tax/export-csv?period=today", headers=headers)
    assert res_csv.status_code == 200
    assert "02402001001000001" in res_csv.text
    assert "010460620309999921PACK00193AB12" in res_csv.text

    res_mxik = client.get("/api/v1/tax/mxik-search?q=02402", headers=headers)
    assert res_mxik.status_code == 200
    assert len(res_mxik.json()["items"]) >= 1


def test_uz_grocery_and_tobacco_100pct_compliance(session):
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Configure OFD token + strict beverage marking; verify secret masking
    res_prof = client.put(
        "/api/v1/tax/profile",
        json={
            "legal_name": "YaTT Grocery & Tobacco",
            "inn_stir": "301234567",
            "tax_regime": "TURNOVER_1",
            "tax_rate_percent": 1.0,
            "kkm_serial": "UZ-KKM-009911",
            "ofd_api_token": "super-secret-ofd-token-123",
            "strict_tobacco_marking": True,
            "strict_beverage_marking": True,
        },
        headers=headers,
    )
    assert res_prof.status_code == 200
    prof_get = client.get("/api/v1/tax/profile", headers=headers).json()["profile"]
    assert prof_get["has_ofd_token"] is True
    assert "ofd_api_token" not in prof_get

    # 2. Grocery beverage (PKM №631) with PackageCode, IKPU & marking_group=BEVERAGES
    res_bev = client.post(
        "/api/v1/products",
        json={
            "barcode": "4780000112233",
            "name": "Coca-Cola 1.5L",
            "purchase_price": 9000,
            "sale_price": 12000,
            "stock_quantity": 24,
            "ikpu_code": "02202001001000000",
            "package_code": "1501337",
            "vat_rate": 0.0,
            "is_tobacco": False,
            "requires_marking": True,
            "marking_group": "BEVERAGES",
        },
        headers=headers,
    )
    assert res_bev.status_code == 200
    bev = res_bev.json()
    assert bev["package_code"] == "1501337"
    assert bev["marking_group"] == "BEVERAGES"

    # marked_only filter lists beverage product
    res_list = client.get("/api/v1/products?marked_only=true", headers=headers)
    assert res_list.status_code == 200
    assert any(p["id"] == bev["id"] for p in res_list.json()["items"])

    # Strict beverage marking blocks sale without DataMatrix
    res_blk = client.post(
        "/api/v1/pos/checkout",
        json={"items": [{"product_id": bev["id"], "quantity": 1}], "payment_method": "CASH", "cash_received": 12000},
        headers=headers,
    )
    assert res_blk.status_code == 400

    # Sale with GS1 DataMatrix succeeds
    bev_dm = "010478000011223321BEVDM00193XY12"
    res_sale = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"product_id": bev["id"], "quantity": 1, "marking_code": bev_dm}],
            "payment_method": "CASH",
            "cash_received": 15000,
        },
        headers=headers,
    )
    assert res_sale.status_code == 200
    sale_data = res_sale.json()
    assert sale_data["items"][0]["package_code"] == "1501337"
    assert sale_data["items"][0]["marking_group"] == "BEVERAGES"
    receipt_no = sale_data["receipt_number"]

    # 3. Inspect PKM №943 OFD JSON payload (sums in tiyins)
    res_ofd = client.get(f"/api/v1/tax/ofd-payload/{receipt_no}", headers=headers)
    assert res_ofd.status_code == 200
    ofd = res_ofd.json()["ofd_payload"]
    assert ofd["SellerINN"] == "301234567"
    assert ofd["KKMSerial"] == "UZ-KKM-009911"
    assert ofd["ReceivedCash"] == 1200000
    assert ofd["Items"][0]["SPIC"] == "02202001001000000"
    assert ofd["Items"][0]["PackageCode"] == "1501337"
    assert ofd["Items"][0]["Price"] == 1200000
    assert ofd["Items"][0]["MarkingCode"] == bev_dm

    # Fiscalize endpoint fails gracefully when gateway URL is not set
    res_fisc = client.post(f"/api/v1/tax/fiscalize/{receipt_no}", headers=headers)
    assert res_fisc.status_code == 200
    assert res_fisc.json()["ok"] is False

    # 4. Tax report includes 5-point readiness checklist and marking group label
    rep = client.get("/api/v1/tax/report?period=today", headers=headers).json()
    keys = {c["key"] for c in rep["compliance_checklist"]}
    assert keys == {"requisites", "ikpu", "package", "marking", "ofd"}
    assert rep["catalog_compliance"]["with_package_code"] >= 1
    assert any(m["marking_group"] == "BEVERAGES" for m in rep["tobacco_and_marking"]["marking_ledger"])

    # 5. Debt repayment returns PKM №943 CREDIT_REPAYMENT receipt fields
    res_deb = client.post("/api/v1/debts/debtors", json={"full_name": "Nasiya Testov", "phone": "+998901234567"}, headers=headers)
    deb_id = res_deb.json()["id"]
    res_chk_debt = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"product_id": bev["id"], "quantity": 1, "marking_code": "010478000011223321BEVDM00293XY12"}],
            "payment_method": "DEBT",
            "debt_amount": 12000,
            "debtor_id": deb_id,
        },
        headers=headers,
    )
    assert res_chk_debt.status_code == 200
    res_pay = client.post(
        f"/api/v1/debts/debtors/{deb_id}/pay",
        json={"amount": 5000, "note": "Qarz to'lovi"},
        headers=headers,
    )
    assert res_pay.status_code == 200
    pay_json = res_pay.json()
    assert pay_json["payment_receipt_type"] == "CREDIT_REPAYMENT"
    assert pay_json["previous_balance"] == 12000.0
    assert pay_json["amount_paid"] == 5000.0
    assert pay_json["new_balance"] == 7000.0
    assert pay_json["tax_profile"]["inn_stir"] == "301234567"


def test_auth_refresh_and_expired_token_handling(session):
    from app.config import settings

    # Token lifetime extended to 7 days for active POS mobile terminals
    assert settings.ACCESS_TOKEN_EXPIRE_MINUTES == 60 * 24 * 7

    # Expired token triggers clean 401 on shift & voice-debt endpoints
    expired = create_access_token({"sub": "owner", "role": "owner"}, expires_delta_seconds=-300)
    exp_headers = {"Authorization": f"Bearer {expired}"}
    assert client.get("/api/v1/pos/shift/current", headers=exp_headers).status_code == 401
    assert client.post(
        "/api/v1/pos/shift/open",
        json={"initial_cash": 100000.0},
        headers=exp_headers,
    ).status_code == 401
    assert client.post(
        "/api/v1/ai/parse-debt-voice",
        json={"speech_text": "Alisher 50 ming qarz", "language": "uz"},
        headers=exp_headers,
    ).status_code == 401
    assert client.post(
        "/api/v1/ai/voice-command",
        json={"speech_text": "Bobur 30 ming qarz", "language": "uz"},
        headers=exp_headers,
    ).status_code == 401

    # Fresh login -> /auth/me -> /auth/refresh produces working token
    login = client.post("/api/v1/auth/token", json={"username": "owner", "password": "owner123"})
    assert login.status_code == 200
    tok = login.json()["access_token"]
    h = {"Authorization": f"Bearer {tok}"}

    me_res = client.get("/api/v1/auth/me", headers=h)
    assert me_res.status_code == 200
    assert me_res.json()["username"] == "owner"

    ref_res = client.post("/api/v1/auth/refresh", headers=h)
    assert ref_res.status_code == 200
    ref_tok = ref_res.json()["access_token"]
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {ref_tok}"}).status_code == 200


def test_full_e2e_store_workflow_0_to_100(session):
    # 1. Authenticate + verify PWA shell assets
    login = client.post("/api/v1/auth/token", json={"username": "owner", "password": "owner123"})
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get("/health").status_code == 200
    html_res = client.get("/")
    assert html_res.status_code == 200
    assert "app.css?v=17" in html_res.text and "app.js?v=17" in html_res.text

    # 2. Multi-store & Tax Profile setup
    st_res = client.post("/api/v1/pos/stores", json={"name": "Markaziy Savdo", "store_type": "grocery"}, headers=headers)
    assert st_res.status_code == 200
    assert len(client.get("/api/v1/pos/stores", headers=headers).json()) >= 1
    assert client.put(
        "/api/v1/tax/profile",
        json={
            "legal_name": "E2E Market LLC",
            "inn_stir": "309876543",
            "tax_regime": "TURNOVER_1",
            "tax_rate_percent": 1.0,
            "kkm_serial": "UZ-KKM-000777",
            "strict_tobacco_marking": True,
        },
        headers=headers,
    ).status_code == 200
    assert client.get("/api/v1/tax/mxik-search?q=sut", headers=headers).status_code == 200

    # 3. Cash shift open -> cash in -> cash out
    assert client.get("/api/v1/pos/shift/current", headers=headers).json()["is_open"] is False
    assert client.post("/api/v1/pos/shift/open", json={"initial_cash": 150000.0}, headers=headers).status_code == 200
    assert client.post(
        "/api/v1/pos/shift/cash-action",
        json={"action_type": "CASH_IN", "amount": 50000.0, "reason": "Mayda"},
        headers=headers,
    ).status_code == 200
    assert client.post(
        "/api/v1/pos/shift/cash-action",
        json={"action_type": "CASH_OUT", "amount": 20000.0, "reason": "Kuryer"},
        headers=headers,
    ).status_code == 200

    # 4. Catalog create / edit / lookup / export + Supplier & Invoice kirish + Price tag
    cats = client.get("/api/v1/products/categories/all", headers=headers).json()
    cat_id = cats[0]["id"] if cats else None
    p_res = client.post(
        "/api/v1/products",
        json={
            "name": "Qatiq 1L",
            "barcode": "4780001122334",
            "category_id": cat_id,
            "purchase_price": 9000.0,
            "sale_price": 12000.0,
            "stock_quantity": 20.0,
            "unit": "dona",
            "ikpu_code": "00401001001000000",
            "is_quick": True,
        },
        headers=headers,
    )
    assert p_res.status_code == 200
    prod_id = p_res.json()["id"]
    assert client.put(f"/api/v1/products/{prod_id}", json={"sale_price": 12500.0}, headers=headers).status_code == 200
    assert client.get("/api/v1/products/barcode/4780001122334", headers=headers).json()["sale_price"] == 12500.0
    assert client.get("/api/v1/products/quick", headers=headers).status_code == 200
    assert client.get("/api/v1/products/export-csv", headers=headers).status_code == 200

    sup = client.post("/api/v1/suppliers", json={"name": "Sut Zavod #1", "phone": "+998901112233"}, headers=headers).json()
    inv = client.post(
        "/api/v1/suppliers/invoices",
        json={
            "supplier_id": sup["id"],
            "items": [{"product_id": prod_id, "product_name": "Qatiq 1L", "quantity": 5, "purchase_price": 9000}],
            "paid_amount": 20000,
        },
        headers=headers,
    )
    assert inv.status_code == 200
    inv_id = inv.json()["invoice_id"]
    assert client.post(f"/api/v1/suppliers/invoices/{inv_id}/pay", json={"amount": 25000}, headers=headers).status_code == 200
    assert client.get(f"/api/v1/suppliers/{sup['id']}/reconciliation", headers=headers).status_code == 200

    # 5. Inventory revision act create -> scan -> apply -> movements
    act = client.post("/api/v1/inventory/act", json={"name": "Kunlik reviziya"}, headers=headers)
    assert act.status_code == 200
    act_id = act.json()["id"]
    assert client.post(f"/api/v1/inventory/act/{act_id}/scan", json={"product_id": prod_id, "actual_quantity": 24.0}, headers=headers).status_code == 200
    assert client.post(f"/api/v1/inventory/act/{act_id}/apply", headers=headers).status_code == 200
    assert client.get("/api/v1/inventory/movements?limit=10", headers=headers).status_code == 200

    # 6. POS Checkout (CASH + CARD + MIXED Debt) + Receipt + Partial Refund
    chk_cash = client.post(
        "/api/v1/pos/checkout",
        json={"items": [{"product_id": prod_id, "quantity": 2}], "payment_method": "CASH", "cash_received": 30000.0},
        headers=headers,
    )
    assert chk_cash.status_code == 200
    receipt_no = chk_cash.json()["receipt_number"]
    assert chk_cash.json()["change_given"] == 5000.0

    chk_card = client.post(
        "/api/v1/pos/checkout",
        json={"items": [{"product_id": prod_id, "quantity": 1}], "payment_method": "CARD", "card_amount": 12500.0},
        headers=headers,
    )
    assert chk_card.status_code == 200
    assert len(client.get("/api/v1/pos/receipts", headers=headers).json()) >= 2
    assert client.get(f"/api/v1/pos/receipt/{receipt_no}", headers=headers).status_code == 200
    assert client.post(
        "/api/v1/pos/refund",
        json={"receipt_number": receipt_no, "items": [{"product_id": prod_id, "quantity": 1}], "reason": "Test qaytarish"},
        headers=headers,
    ).status_code == 200

    # 7. Debts & AI Voice / Assistant / OCR endpoints (all authenticated)
    deb = client.post("/api/v1/debts/debtors", json={"full_name": "Sardor Karimov", "phone": "+998917778899", "initial_debt": 40000.0}, headers=headers).json()
    assert client.post(f"/api/v1/debts/debtors/{deb['id']}/add-debt", json={"amount": 10000.0, "note": "Non"}, headers=headers).status_code == 200
    assert client.post(f"/api/v1/debts/debtors/{deb['id']}/pay", json={"amount": 15000.0, "note": "Qisman"}, headers=headers).status_code == 200
    assert len(client.get(f"/api/v1/debts/debtors/{deb['id']}/history", headers=headers).json()) == 3
    assert client.get("/api/v1/debts/summary", headers=headers).json()["total_outstanding_debt"] == 35000.0

    vc_debt = client.post("/api/v1/ai/voice-command", json={"speech_text": "Sardorga 20 ming qarz yoz", "language": "uz"}, headers=headers)
    assert vc_debt.status_code == 200
    assert vc_debt.json()["action"] == "open_debt"
    assert vc_debt.json()["data"]["amount"] == 20000.0

    vc_fallback = client.post("/api/v1/ai/voice-command", json={"speech_text": "Bugungi savdo holati", "language": "uz"}, headers=headers)
    assert vc_fallback.status_code == 200
    assert "action" in vc_fallback.json()

    assert client.post("/api/v1/ai/parse-debt-ocr", json={"raw_text": "Sardor 25000 non"}, headers=headers).status_code == 200
    assert client.post("/api/v1/ai/parse-invoice-ocr", json={"raw_text": "Qatiq 10 x 9000"}, headers=headers).status_code == 200

    # 8. Expenses, Price Tag (single + batch), Shift Close Z-Report, Analytics, Tax Report, Backup, Telegram status
    assert client.post("/api/v1/expenses", json={"category": "UTILITIES", "amount": 15000.0, "description": "Suv"}, headers=headers).status_code == 200
    pt_res = client.post("/api/v1/expenses/price-tag", json={"product_id": prod_id, "price": 12500.0, "quantity": 1}, headers=headers)
    assert pt_res.status_code == 200
    assert "Qatiq 1L" in pt_res.json()["template"]
    assert client.post(
        "/api/v1/expenses/price-tags/batch",
        json={"products": [{"product_id": prod_id, "price": 12500.0, "quantity": 2}]},
        headers=headers,
    ).status_code == 200

    close_res = client.post("/api/v1/pos/shift/close", json={"actual_cash": 192500.0, "note": "Ok"}, headers=headers)
    assert close_res.status_code == 200
    assert close_res.json()["status"] == "CLOSED"
    assert len(client.get("/api/v1/pos/shift/history", headers=headers).json()) >= 1

    assert client.get("/api/v1/analytics/dashboard?period=today", headers=headers).status_code == 200
    assert client.get("/api/v1/ai/insights?period=month", headers=headers).status_code == 200
    assert client.get("/api/v1/tax/report?period=today", headers=headers).json()["profile"]["inn_stir"] == "309876543"
    assert client.get("/api/v1/tax/export-csv?period=today", headers=headers).status_code == 200
    assert client.get(f"/api/v1/tax/ofd-payload/{receipt_no}", headers=headers).status_code == 200
    assert client.get("/api/v1/backup/info", headers=headers).status_code == 200
    assert client.get("/api/v1/backup/download", headers=headers).status_code == 200
    assert client.get("/api/v1/telegram/status", headers=headers).status_code == 200


def test_discounted_multi_datamatrix_refund_and_oversell_guard(session):
    """Peak-hour regression: returning multiple DataMatrix packs on discounted receipt and overselling check."""
    token = create_access_token({"sub": "owner", "role": "owner"})
    headers = {"Authorization": f"Bearer {token}"}

    # Create marked tobacco SKU with 2 packs in stock
    p_tob = client.post(
        "/api/v1/products",
        json={
            "name": "Kent Rush Pack",
            "barcode": "4606203088881",
            "purchase_price": 22000.0,
            "sale_price": 28000.0,
            "stock_quantity": 2.0,
            "unit": "dona",
            "ikpu_code": "02402001001000001",
            "is_tobacco": True,
            "requires_marking": True,
        },
        headers=headers,
    ).json()

    # Sell both packs in one receipt with a 6 000 discount (gross 56 000 -> paid 50 000)
    chk = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [
                {"product_id": p_tob["id"], "quantity": 1, "marking_code": "010460620308888121RUSH0193XY11"},
                {"product_id": p_tob["id"], "quantity": 1, "marking_code": "010460620308888121RUSH0293XY22"},
            ],
            "discount_amount": 6000.0,
            "payment_method": "CASH",
            "cash_received": 50000.0,
        },
        headers=headers,
    )
    assert chk.status_code == 200
    rc_no = chk.json()["receipt_number"]
    assert chk.json()["total_amount"] == 50000.0

    # Selling a 3rd pack when stock is 0 returns 409
    chk_zero = client.post(
        "/api/v1/pos/checkout",
        json={
            "items": [{"product_id": p_tob["id"], "quantity": 1, "marking_code": "010460620308888121RUSH0393XY33"}],
            "payment_method": "CASH",
            "cash_received": 30000.0,
        },
        headers=headers,
    )
    assert chk_zero.status_code == 409

    # Receipt details report both lines accurately
    det = client.get(f"/api/v1/pos/receipt/{rc_no}", headers=headers).json()
    assert sum(it["refundable_quantity"] for it in det["items"]) == 2.0

    # Full return of all 2 packs must succeed and refund ONLY the discounted 50 000 (not 56 000)
    ref = client.post(
        "/api/v1/pos/refund",
        json={"receipt_number": rc_no, "items": [{"product_id": p_tob["id"], "quantity": 2}], "reason": "Full return"},
        headers=headers,
    )
    assert ref.status_code == 200
    assert ref.json()["total_refund_amount"] == 50000.0
    assert ref.json()["cash_refunded"] == 50000.0

    # Stock restored back to 2.0 and receipt shows fully refunded
    det_after = client.get(f"/api/v1/pos/receipt/{rc_no}", headers=headers).json()
    assert det_after["is_fully_refunded"] is True
    prod_after = client.get("/api/v1/products/barcode/4606203088881", headers=headers).json()
    assert prod_after["stock_quantity"] == 2.0


def test_first_run_bootstrap_owner_and_family_pins(session):
    # Clear seeded fixture users to simulate fresh store DB
    for u in session.exec(select(User)).all():
        session.delete(u)
    session.commit()

    assert client.get("/api/v1/auth/setup-status").json()["needs_setup"] is True

    # Invalid PIN formats rejected (must be exactly 4 digits)
    assert client.post("/api/v1/auth/bootstrap-owner", json={
        "username": "nasim", "full_name": "Nasim", "pin": "abcd", "members": []
    }).status_code == 422

    # First-run setup creates Owner Nasim + 4 family cashiers with 4-digit numeric PINs
    boot = client.post("/api/v1/auth/bootstrap-owner", json={
        "username": "nasim",
        "full_name": "Nasim",
        "pin": "1111",
        "members": [
            {"username": "akram", "full_name": "Akram", "pin": "2222"},
            {"username": "umida", "full_name": "Umida", "pin": "3333"},
            {"username": "madina", "full_name": "Madina", "pin": "4444"},
            {"username": "eldor", "full_name": "Eldor", "pin": "5555"},
        ],
    })
    assert boot.status_code == 201
    boot_data = boot.json()
    assert boot_data["username"] == "nasim"
    assert boot_data["role"] == "owner"

    assert client.get("/api/v1/auth/setup-status").json()["needs_setup"] is False
    # Re-bootstrapping once users exist is forbidden
    assert client.post("/api/v1/auth/bootstrap-owner", json={
        "username": "hacker", "full_name": "Hacker", "pin": "9999", "members": []
    }).status_code == 403

    headers = {"Authorization": f"Bearer {boot_data['access_token']}"}
    roster = client.get("/api/v1/auth/cashiers?include_owner=true", headers=headers).json()
    by_user = {r["username"]: r for r in roster}
    assert {"nasim", "akram", "umida", "madina", "eldor"}.issubset(by_user.keys())

    # Switch Nasim -> Madina -> Nasim (Owner) via 4-digit PIN
    sw_madina = client.post(
        "/api/v1/auth/switch-member",
        json={"cashier_id": by_user["madina"]["id"], "password": "4444"},
        headers=headers,
    )
    assert sw_madina.status_code == 200
    madina_tok = sw_madina.json()["access_token"]
    assert sw_madina.json()["username"] == "madina"

    sw_nasim = client.post(
        "/api/v1/auth/switch-member",
        json={"cashier_id": by_user["nasim"]["id"], "password": "1111"},
        headers={"Authorization": f"Bearer {madina_tok}"},
    )
    assert sw_nasim.status_code == 200
    assert sw_nasim.json()["role"] == "owner"


def test_family_batch_upsert_work_hours_day_week_month_and_staff_report(session):
    owner_login = client.post("/api/v1/auth/token", json={"username": "owner", "password": "owner123"})
    assert owner_login.status_code == 200
    headers = {"Authorization": f"Bearer {owner_login.json()['access_token']}"}

    # Owner configures family accounts & rotates own username/PIN to 4 digits
    upsert = client.post(
        "/api/v1/auth/family/batch-upsert",
        json={
            "owner_username": "nasim",
            "owner_full_name": "Nasim",
            "owner_pin": "1590",
            "members": [
                {"username": "akram", "full_name": "Akram", "pin": "2040"},
                {"username": "umida", "full_name": "Umida", "pin": "3050"},
                {"username": "madina", "full_name": "Madina", "pin": "4060"},
                {"username": "eldor", "full_name": "Eldor", "pin": "5070"},
            ],
        },
        headers=headers,
    )
    assert upsert.status_code == 200
    up_data = upsert.json()
    assert up_data["created"] == 4
    headers = {"Authorization": f"Bearer {up_data['access_token']}"}

    # Verify family list & Cashier 403 isolation
    fam_list = client.get("/api/v1/auth/family", headers=headers).json()
    by_name = {u["username"]: u for u in fam_list}
    assert {"nasim", "akram", "umida", "madina", "eldor"}.issubset(by_name.keys())

    akram_tok = client.post("/api/v1/auth/token", json={"username": "akram", "password": "2040"}).json()["access_token"]
    akram_h = {"Authorization": f"Bearer {akram_tok}"}
    assert client.get("/api/v1/auth/family", headers=akram_h).status_code == 403
    assert client.get("/api/v1/analytics/staff-report?period=today", headers=akram_h).status_code == 403

    # Update Eldor PIN via PUT and verify
    eldor_id = by_name["eldor"]["id"]
    upd_eldor = client.put(f"/api/v1/auth/users/{eldor_id}", json={"new_pin": "7788"}, headers=headers)
    assert upd_eldor.status_code == 200
    assert client.post("/api/v1/auth/token", json={"username": "eldor", "password": "7788"}).status_code == 200

    # Akram opens shift, conducts checkout, debtor creation (even with initial_debt > 0!), and logout
    assert client.post("/api/v1/pos/shift/open", json={"initial_cash": 100000.0}, headers=akram_h).status_code == 200
    prod = session.exec(select(Product).where(Product.barcode == "4780009999999")).first()
    chk = client.post(
        "/api/v1/pos/checkout",
        json={"items": [{"product_id": prod.id, "quantity": 3}], "payment_method": "CARD"},
        headers=akram_h,
    )
    assert chk.status_code == 200
    d_create = client.post(
        "/api/v1/debts/debtors",
        json={"full_name": "Karim Aka", "phone": "+998901112233", "initial_debt": 5000.0},
        headers=akram_h,
    )
    assert d_create.status_code == 200
    debtor_id = d_create.json()["id"]
    d_pay = client.post(
        f"/api/v1/debts/debtors/{debtor_id}/pay",
        json={"amount": 2000.0, "note": "Chast dolga"},
        headers=akram_h,
    )
    assert d_pay.status_code == 200
    assert client.post("/api/v1/auth/logout", headers=akram_h).status_code == 200

    # Seed historical work sessions + sales to deterministically test Day / Week / Month / Custom hours
    now_utc = datetime.now(timezone.utc)
    akram_id = by_name["akram"]["id"]
    umida_id = by_name["umida"]["id"]
    madina_id = by_name["madina"]["id"]

    # 3 days ago: Akram worked 4h 30m (16200s) -> visible in Week & Month
    w_start = now_utc - timedelta(days=3, hours=5)
    session.add(StaffWorkSession(
        user_id=akram_id, started_at=w_start, last_active_at=w_start + timedelta(hours=4, minutes=30),
        ended_at=w_start + timedelta(hours=4, minutes=30), is_active=False, source="test_week"
    ))
    # 15 days ago: Umida worked 8h 00m (28800s) -> visible in Month only (not Week)
    m_start = now_utc - timedelta(days=15, hours=9)
    session.add(StaffWorkSession(
        user_id=umida_id, started_at=m_start, last_active_at=m_start + timedelta(hours=8),
        ended_at=m_start + timedelta(hours=8), is_active=False, source="test_month"
    ))
    session.add(Sale(
        receipt_number="HIST-UMIDA-1", total_amount=75000.0, payment_method=PaymentMethod.CASH,
        cash_received=75000.0, cashier_id=umida_id, created_at=m_start + timedelta(hours=2)
    ))
    # Exact fixed day (2026-11-10 in Tashkent): Eldor worked 3h 30m (12600s)
    d_start = datetime(2026, 11, 10, 4, 0, tzinfo=timezone.utc)  # 09:00 Tashkent
    session.add(StaffWorkSession(
        user_id=eldor_id, started_at=d_start, last_active_at=d_start + timedelta(hours=3, minutes=30),
        ended_at=d_start + timedelta(hours=3, minutes=30), is_active=False, source="test_day"
    ))
    session.add(Sale(
        receipt_number="HIST-ELDOR-1", total_amount=24000.0, payment_method=PaymentMethod.CARD,
        card_amount=24000.0, cashier_id=eldor_id, created_at=d_start + timedelta(hours=1)
    ))
    # Madina currently online via heartbeat
    madina_tok = client.post("/api/v1/auth/token", json={"username": "madina", "password": "4060"}).json()["access_token"]
    assert client.post("/api/v1/auth/heartbeat", headers={"Authorization": f"Bearer {madina_tok}"}).status_code == 200
    session.commit()

    # Check Week report (Akram has >= 4.5h + today's checkout)
    rep_week = client.get("/api/v1/analytics/staff-report?period=week", headers=headers).json()
    w_by_user = {r["username"]: r for r in rep_week["staff"]}
    assert w_by_user["akram"]["worked_hours"] >= 4.5
    assert w_by_user["akram"]["sales_count"] == 1
    assert w_by_user["akram"]["card_total"] == 12000.0
    assert w_by_user["akram"]["debt_payments_collected"] == 2000.0
    assert w_by_user["madina"]["is_online_now"] is True
    assert w_by_user["umida"]["worked_hours"] == 0.0  # 15 days ago is outside 7-day week

    # Check Month report (Umida 8.0h + 75 000 sales included)
    rep_month = client.get("/api/v1/analytics/staff-report?period=month", headers=headers).json()
    m_by_user = {r["username"]: r for r in rep_month["staff"]}
    assert m_by_user["umida"]["worked_hours"] == 8.0
    assert m_by_user["umida"]["sales_count"] == 1
    assert m_by_user["umida"]["cash_total"] == 75000.0

    # Check exact single day (custom selected_date=2026-11-10) -> Eldor 3.5h, 210 min
    rep_day = client.get("/api/v1/analytics/staff-report?period=custom&selected_date=2026-11-10", headers=headers).json()
    d_by_user = {r["username"]: r for r in rep_day["staff"]}
    assert d_by_user["eldor"]["worked_hours"] == 3.5
    assert d_by_user["eldor"]["worked_minutes"] == 210
    assert d_by_user["eldor"]["sales_count"] == 1
    assert d_by_user["eldor"]["card_total"] == 24000.0


def test_postgresql_dialect_sql_compatibility():
    """Ensure atomic SQL updates emit PostgreSQL-valid NUMERIC round casts & CASE clamps without 2-arg round/max."""
    import glob
    from sqlalchemy import update as sa_update, func
    from sqlalchemy.dialects import postgresql
    from app.database import sql_round, sql_clamp_min
    from app.models import Debtor, CashShift

    pg = postgresql.dialect()
    stmt_stock = sa_update(Product).where(Product.id == 1).values(
        stock_quantity=sql_round(func.coalesce(Product.stock_quantity, 0.0) - 1.5, 3)
    )
    sql_stock = str(stmt_stock.compile(dialect=pg))
    assert "CAST(" in sql_stock and "AS NUMERIC)" in sql_stock

    stmt_shift = sa_update(CashShift).where(CashShift.id == 1).values(
        expected_cash=sql_clamp_min(sql_round(func.coalesce(CashShift.expected_cash, 0.0) - 5000.0, 2), 0.0)
    )
    sql_shift = str(stmt_shift.compile(dialect=pg))
    assert "CASE WHEN" in sql_shift and "max(" not in sql_shift.lower()

    stmt_debt = sa_update(Debtor).where(Debtor.id == 1).values(
        balance=sql_clamp_min(sql_round(func.coalesce(Debtor.balance, 0.0) - 2500.0, 2), 0.0)
    )
    sql_debt = str(stmt_debt.compile(dialect=pg))
    assert "CAST(" in sql_debt and "CASE WHEN" in sql_debt

    router_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "app", "routers")
    for path in glob.glob(os.path.join(router_dir, "*.py")):
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
        assert "func.round(" not in text, f"Unsafe func.round found in {path}"
        assert "func.max(" not in text, f"Unsafe 2-arg func.max found in {path}"


def test_expanded_bilingual_categories_and_quick_stock_intake(session):
    from app.seed import ensure_default_categories
    cat_map = ensure_default_categories(session)
    assert len(cat_map) >= 22
    assert any("Соусы" in k and "/" in k for k in cat_map)
    assert any("Снеки" in k and "/" in k for k in cat_map)

    owner_tok = client.post("/api/v1/auth/token", json={"username": "owner", "password": "owner123"}).json()["access_token"]
    h = {"Authorization": f"Bearer {owner_tok}"}
    cashier_tok = client.post("/api/v1/auth/token", json={"username": "cashier_aziza", "password": "cashier123"}).json()["access_token"]
    ch = {"Authorization": f"Bearer {cashier_tok}"}

    # Custom inline category creation
    cat_res = client.post("/api/v1/products/categories", json={"name": "Kantselyariya / Канцтовары"}, headers=h)
    assert cat_res.status_code == 200
    assert cat_res.json()["name"] == "Kantselyariya / Канцтовары"

    # Quick-stock endpoint for multi-phone shelf intake
    prod = session.exec(select(Product).where(Product.barcode == "4780009999999")).first()
    start_stock = float(prod.stock_quantity)
    assert client.post(f"/api/v1/products/{prod.id}/quick-stock", json={"delta": 5}, headers=ch).status_code == 403

    inc = client.post(f"/api/v1/products/{prod.id}/quick-stock", json={"delta": 5}, headers=h)
    assert inc.status_code == 200
    assert inc.json()["stock_quantity"] == round(start_stock + 5.0, 3)

    dec_bad = client.post(f"/api/v1/products/{prod.id}/quick-stock", json={"delta": -99999}, headers=h)
    assert dec_bad.status_code == 400


def test_owner_full_account_management_add_edit_pin_and_delete(session):
    owner_tok = client.post("/api/v1/auth/token", json={"username": "owner", "password": "owner123"}).json()["access_token"]
    h = {"Authorization": f"Bearer {owner_tok}"}

    # 1. Owner adds a new cashier with 4-digit PIN
    c1 = client.post(
        "/api/v1/auth/cashiers",
        json={"username": "dilshod", "full_name": "Dilshod", "password": "2468"},
        headers=h,
    )
    assert c1.status_code == 201
    c1_id = c1.json()["id"]

    # Cashier role cannot list /family, edit, or delete users
    dil_tok = client.post("/api/v1/auth/token", json={"username": "dilshod", "password": "2468"}).json()["access_token"]
    dil_h = {"Authorization": f"Bearer {dil_tok}"}
    assert client.get("/api/v1/auth/family", headers=dil_h).status_code == 403
    assert client.put(f"/api/v1/auth/users/{c1_id}", json={"new_pin": "1111"}, headers=dil_h).status_code == 403
    assert client.delete(f"/api/v1/auth/users/{c1_id}", headers=dil_h).status_code == 403

    # 2. Owner changes Dilshod's PIN and name
    upd = client.put(
        f"/api/v1/auth/users/{c1_id}",
        json={"full_name": "Dilshod K.", "new_pin": "8642"},
        headers=h,
    )
    assert upd.status_code == 200
    assert upd.json()["full_name"] == "Dilshod K."
    assert client.post("/api/v1/auth/token", json={"username": "dilshod", "password": "2468"}).status_code == 401
    assert client.post("/api/v1/auth/token", json={"username": "dilshod", "password": "8642"}).status_code == 200

    # 3. Owner deletes unused cashier (hard delete)
    del1 = client.delete(f"/api/v1/auth/users/{c1_id}", headers=h)
    assert del1.status_code == 200
    assert del1.json()["mode"] == "deleted"
    assert client.post("/api/v1/auth/token", json={"username": "dilshod", "password": "8642"}).status_code == 401
    assert not any(u["id"] == c1_id for u in client.get("/api/v1/auth/family", headers=h).json())

    # 4. Cashier with sales history is safely archived on delete, preserving sales in staff report
    c2 = client.post(
        "/api/v1/auth/cashiers",
        json={"username": "sarvar", "full_name": "Sarvar", "password": "1357"},
        headers=h,
    )
    assert c2.status_code == 201
    c2_id = c2.json()["id"]
    sar_tok = client.post("/api/v1/auth/token", json={"username": "sarvar", "password": "1357"}).json()["access_token"]
    prod = session.exec(select(Product).where(Product.barcode == "4780009999999")).first()
    chk = client.post(
        "/api/v1/pos/checkout",
        json={"items": [{"product_id": prod.id, "quantity": 1}], "payment_method": "CASH", "cash_received": 4000.0},
        headers={"Authorization": f"Bearer {sar_tok}"},
    )
    assert chk.status_code == 200

    del2 = client.delete(f"/api/v1/auth/users/{c2_id}", headers=h)
    assert del2.status_code == 200
    assert del2.json()["mode"] == "archived"
    assert client.post("/api/v1/auth/token", json={"username": "sarvar", "password": "1357"}).status_code == 401
    assert not any(u["id"] == c2_id for u in client.get("/api/v1/auth/family", headers=h).json())

    # Username 'sarvar' can now be recreated cleanly without conflict
    c2_re = client.post(
        "/api/v1/auth/cashiers",
        json={"username": "sarvar", "full_name": "Sarvar New", "password": "9753"},
        headers=h,
    )
    assert c2_re.status_code == 201

    # Owner cannot delete themselves
    me_id = client.get("/api/v1/auth/me", headers=h).json()["id"]
    assert client.delete(f"/api/v1/auth/users/{me_id}", headers=h).status_code == 400









