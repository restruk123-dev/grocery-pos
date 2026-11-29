import threading
import time
from collections import deque
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi import Request
from pydantic import BaseModel, Field
from sqlalchemy import delete as sa_delete
from sqlmodel import Session, select

from ..database import get_session, sqlite_write_lock
from ..models import (
    User,
    UserRole,
    StaffWorkSession,
    Sale,
    CashShift,
    CashShiftAction,
    SaleRefund,
    DebtTransaction,
    Expense,
    StockMovement,
    InventoryAct,
    utc_now,
)
from ..auth import verify_password, hash_password, needs_password_rehash, create_access_token, get_current_user, require_role

router = APIRouter(prefix="/auth", tags=["Authentication"])
_login_attempts: dict[str, deque[float]] = {}
_login_attempts_lock = threading.Lock()
_LOGIN_WINDOW_SECONDS = 15 * 60
_LOGIN_MAX_FAILURES = 5
PIN_REGEX = r"^\d{4}$"
SESSION_IDLE_TIMEOUT = timedelta(minutes=20)


def _client_key(request: Request, suffix: str = "") -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip() if request.headers else ""
    host = forwarded or (request.client.host if request.client else "unknown")
    return f"{host}:{suffix}" if suffix else host


def _as_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def close_active_work_sessions(session: Session, user_id: int, end_time: Optional[datetime] = None) -> None:
    """Close any open work sessions for a user cleanly."""
    now = end_time or utc_now()
    open_rows = session.exec(
        select(StaffWorkSession).where(StaffWorkSession.user_id == user_id, StaffWorkSession.is_active == True)
    ).all()
    for row in open_rows:
        last_seen = _as_utc(row.last_active_at)
        # If abandoned past idle timeout, cap end time at last_active_at instead of counting dead overnight hours
        effective_end = last_seen if (_as_utc(now) - last_seen) > SESSION_IDLE_TIMEOUT else now
        row.ended_at = effective_end
        row.is_active = False
        session.add(row)


def start_work_session(session: Session, user_id: int, source: str = "login") -> StaffWorkSession:
    """Ensure a clean active work session starts or resumes smoothly for this user."""
    now = utc_now()
    open_rows = session.exec(
        select(StaffWorkSession)
        .where(StaffWorkSession.user_id == user_id, StaffWorkSession.is_active == True)
        .order_by(StaffWorkSession.started_at.desc())
    ).all()
    latest = open_rows[0] if open_rows else None
    for stale in open_rows[1:]:
        stale.ended_at = _as_utc(stale.last_active_at)
        stale.is_active = False
        session.add(stale)

    if latest is not None:
        last_seen = _as_utc(latest.last_active_at)
        if (now - last_seen) <= SESSION_IDLE_TIMEOUT:
            latest.last_active_at = now
            session.add(latest)
            return latest
        latest.ended_at = last_seen
        latest.is_active = False
        session.add(latest)

    ws = StaffWorkSession(
        user_id=user_id,
        started_at=now,
        last_active_at=now,
        ended_at=None,
        is_active=True,
        source=source,
    )
    session.add(ws)
    return ws


def touch_work_session(session: Session, user_id: int, source: str = "heartbeat") -> None:
    """Update active work session timestamp without breaking continuous shifts or outer transactions."""
    try:
        if session.in_transaction():
            with session.begin_nested():
                start_work_session(session, user_id, source=source)
        else:
            start_work_session(session, user_id, source=source)
    except Exception:
        pass

def _check_login_rate_limit(client_key: str) -> None:
    now = time.monotonic()
    with _login_attempts_lock:
        attempts = _login_attempts.setdefault(client_key, deque())
        while attempts and now - attempts[0] >= _LOGIN_WINDOW_SECONDS:
            attempts.popleft()
        if len(_login_attempts) > 10_000:
            stale_keys = [key for key, values in _login_attempts.items() if not values or now - values[-1] >= _LOGIN_WINDOW_SECONDS]
            for key in stale_keys:
                _login_attempts.pop(key, None)
        if len(attempts) >= _LOGIN_MAX_FAILURES:
            raise HTTPException(status_code=429, detail="Too many login attempts. Try again in 15 minutes.", headers={"Retry-After": "900"})

def _record_failed_login(client_key: str) -> None:
    with _login_attempts_lock:
        _login_attempts.setdefault(client_key, deque()).append(time.monotonic())

def reset_login_rate_limits() -> None:
    with _login_attempts_lock:
        _login_attempts.clear()

class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=128)
    password: str = Field(min_length=1, max_length=1024)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    username: str
    full_name: str

class UserProfile(BaseModel):
    id: int
    username: str
    full_name: str
    role: UserRole

class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=1024)
    new_password: str = Field(min_length=4, max_length=4, pattern=PIN_REGEX)

class CashierCreateRequest(BaseModel):
    username: str = Field(min_length=2, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    full_name: str = Field(min_length=1, max_length=150)
    password: str = Field(min_length=4, max_length=4, pattern=PIN_REGEX)

class SwitchCashierRequest(BaseModel):
    cashier_id: int
    password: str = Field(min_length=1, max_length=1024)

class BootstrapMemberInput(BaseModel):
    username: str = Field(min_length=2, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    full_name: str = Field(min_length=1, max_length=150)
    pin: str = Field(min_length=4, max_length=4, pattern=PIN_REGEX)
    role: UserRole = UserRole.CASHIER

class BootstrapOwnerRequest(BaseModel):
    username: str = Field(default="nasim", min_length=2, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    full_name: str = Field(default="Nasim", min_length=1, max_length=150)
    pin: str = Field(min_length=4, max_length=4, pattern=PIN_REGEX)
    members: List[BootstrapMemberInput] = []

class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    username: Optional[str] = Field(default=None, min_length=2, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    new_pin: Optional[str] = Field(default=None, min_length=4, max_length=4, pattern=PIN_REGEX)
    is_active: Optional[bool] = None

class FamilyBatchUpsertRequest(BaseModel):
    owner_full_name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    owner_username: Optional[str] = Field(default=None, min_length=2, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    owner_pin: Optional[str] = Field(default=None, min_length=4, max_length=4, pattern=PIN_REGEX)
    members: List[BootstrapMemberInput] = []

@router.get("/setup-status", response_model=dict)
def get_setup_status(session: Session = Depends(get_session)):
    """Check if store accounts have been initialized yet."""
    first_user = session.exec(select(User.id)).first()
    return {"needs_setup": first_user is None}

@router.post("/bootstrap-owner", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def bootstrap_owner(req: BootstrapOwnerRequest, session: Session = Depends(get_session)):
    """Initialize the owner (and optional family cashiers) only when DB has zero users."""
    with sqlite_write_lock(session):
        if session.exec(select(User.id)).first() is not None:
            raise HTTPException(status_code=403, detail="Accounts already exist. Log in as Owner to manage family accounts.")
        now = utc_now()
        owner = User(
            username=req.username.strip().lower(),
            full_name=req.full_name.strip(),
            role=UserRole.OWNER,
            hashed_password=hash_password(req.pin),
            is_active=True,
            created_at=now,
        )
        session.add(owner)
        session.flush()
        seen_usernames = {owner.username}
        for m in req.members:
            uname = m.username.strip().lower()
            if uname in seen_usernames:
                continue
            seen_usernames.add(uname)
            session.add(User(
                username=uname,
                full_name=m.full_name.strip(),
                role=UserRole.CASHIER,
                hashed_password=hash_password(m.pin),
                is_active=True,
                created_at=now,
            ))
        start_work_session(session, owner.id, source="login")
        session.commit()
        session.refresh(owner)

    token = create_access_token(data={"sub": owner.username, "role": owner.role.value})
    return TokenResponse(
        access_token=token,
        role=owner.role,
        username=owner.username,
        full_name=owner.full_name,
    )

@router.post("/token", response_model=TokenResponse)
def login(req: LoginRequest, request: Request, session: Session = Depends(get_session)):
    uname = req.username.strip()
    client_key = _client_key(request, uname.lower())
    _check_login_rate_limit(client_key)
    user = session.exec(select(User).where(User.username == uname)).first()
    if not user:
        user = session.exec(select(User).where(User.username == uname.lower())).first()
    if not user or not verify_password(req.password, user.hashed_password):
        _record_failed_login(client_key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверное имя пользователя или пароль"
        )
    if not user.is_active:
        _record_failed_login(client_key)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Учетная запись деактивирована"
        )

    with _login_attempts_lock:
        _login_attempts.pop(client_key, None)

    with sqlite_write_lock(session):
        if needs_password_rehash(user.hashed_password):
            user.hashed_password = hash_password(req.password)
            session.add(user)
        start_work_session(session, user.id, source="login")
        session.commit()
        session.refresh(user)

    token = create_access_token(data={"sub": user.username, "role": user.role.value})
    return TokenResponse(
        access_token=token,
        role=user.role,
        username=user.username,
        full_name=user.full_name
    )

@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(
    request: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if not verify_password(request.current_password, current_user.hashed_password):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    if request.current_password == request.new_password:
        raise HTTPException(status_code=400, detail="Choose a different PIN")
    current_user.hashed_password = hash_password(request.new_password)
    session.add(current_user)
    session.commit()
    return None

@router.get("/me", response_model=UserProfile)
def get_me(current_user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    touch_work_session(session, current_user.id, source="me")
    session.commit()
    return UserProfile(
        id=current_user.id,
        username=current_user.username,
        full_name=current_user.full_name,
        role=current_user.role
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(current_user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    """Re-issue a fresh access token and touch work session for an active POS session."""
    touch_work_session(session, current_user.id, source="refresh")
    session.commit()
    access_token = create_access_token(
        data={"sub": current_user.username, "role": current_user.role.value}
    )
    return TokenResponse(
        access_token=access_token,
        role=current_user.role,
        username=current_user.username,
        full_name=current_user.full_name,
    )


@router.post("/heartbeat", response_model=dict)
def work_session_heartbeat(current_user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    """Record active terminal heartbeat for accurate worked hours."""
    with sqlite_write_lock(session):
        ws = start_work_session(session, current_user.id, source="heartbeat")
        session.commit()
        session.refresh(ws)
    return {"ok": True, "session_id": ws.id, "started_at": _as_utc(ws.started_at).isoformat()}


@router.post("/logout", response_model=dict)
def logout_work_session(current_user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    """Close current user's open work session on explicit logout."""
    uid = current_user.id
    with sqlite_write_lock(session):
        close_active_work_sessions(session, uid)
        session.commit()
    return {"ok": True}


@router.get("/cashiers", response_model=list[dict])
def list_cashiers(
    include_owner: bool = Query(False),
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """List active staff accounts for 1-tap PIN shift switching."""
    q = select(User).where(User.is_active == True)
    if not include_owner:
        q = q.where(User.role == UserRole.CASHIER)
    users = session.exec(q.order_by(User.role, User.id)).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "full_name": u.full_name,
            "role": u.role.value
        }
        for u in users
    ]

@router.post("/cashiers", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_cashier(
    request: CashierCreateRequest,
    current_user: User = Depends(require_role([UserRole.OWNER])),
    session: Session = Depends(get_session),
):
    username = request.username.strip().lower()
    if session.exec(select(User).where(User.username == username)).first():
        raise HTTPException(status_code=409, detail="Этот логин уже занят / Login allaqachon band")
    user = User(
        username=username,
        full_name=request.full_name.strip(),
        role=UserRole.CASHIER,
        hashed_password=hash_password(request.password),
        is_active=True,
        created_at=utc_now(),
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return {
        "id": user.id,
        "username": user.username,
        "full_name": user.full_name,
        "role": user.role.value,
        "is_active": user.is_active,
    }


@router.get("/family", response_model=list[dict])
def list_family_accounts(
    current_user: User = Depends(require_role([UserRole.OWNER])),
    session: Session = Depends(get_session),
):
    """Owner endpoint listing active/disabled family & staff accounts (excluding hard/soft deleted)."""
    now = utc_now()
    users = session.exec(
        select(User).where(~User.username.contains("__deleted_")).order_by(User.role, User.id)
    ).all()
    active_sessions = session.exec(
        select(StaffWorkSession).where(StaffWorkSession.is_active == True)
    ).all()
    online_ids = {
        ws.user_id
        for ws in active_sessions
        if (now - _as_utc(ws.last_active_at)) <= SESSION_IDLE_TIMEOUT
    }
    return [
        {
            "id": u.id,
            "username": u.username,
            "full_name": u.full_name,
            "role": u.role.value,
            "is_active": u.is_active,
            "is_online_now": u.id in online_ids,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.put("/users/{user_id}", response_model=dict)
def update_family_user(
    user_id: int,
    req: UserUpdateRequest,
    current_user: User = Depends(require_role([UserRole.OWNER])),
    session: Session = Depends(get_session),
):
    """Update any family/staff account's display name, username, active status, or 4-digit PIN (Owner only)."""
    target = session.get(User, user_id)
    if not target or "__deleted_" in (target.username or ""):
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    if req.username is not None:
        clean_u = req.username.strip().lower()
        if clean_u != target.username:
            dup = session.exec(select(User).where(User.username == clean_u)).first()
            if dup and dup.id != target.id:
                raise HTTPException(status_code=409, detail="Логин уже занят")
            target.username = clean_u

    if req.full_name is not None:
        target.full_name = req.full_name.strip()

    if req.new_pin is not None:
        target.hashed_password = hash_password(req.new_pin)

    if req.is_active is not None:
        if target.id == current_user.id and not req.is_active:
            raise HTTPException(status_code=400, detail="Нельзя отключить собственный аккаунт владельца")
        target.is_active = req.is_active
        if not req.is_active:
            close_active_work_sessions(session, target.id)

    session.add(target)
    session.commit()
    session.refresh(target)
    out = {
        "id": target.id,
        "username": target.username,
        "full_name": target.full_name,
        "role": target.role.value,
        "is_active": target.is_active,
    }
    if target.id == current_user.id:
        out["access_token"] = create_access_token(data={"sub": target.username, "role": target.role.value})
    return out


@router.delete("/users/{user_id}", response_model=dict)
def delete_cashier_account(
    user_id: int,
    current_user: User = Depends(require_role([UserRole.OWNER])),
    session: Session = Depends(get_session),
):
    """Delete a cashier account (hard delete if unused; safe archive preserving accounting integrity otherwise)."""
    with sqlite_write_lock(session):
        target = session.get(User, user_id)
        if not target or "__deleted_" in (target.username or ""):
            raise HTTPException(status_code=404, detail="Сотрудник не найден / Xodim topilmadi")
        if target.id == current_user.id or target.role == UserRole.OWNER:
            raise HTTPException(status_code=400, detail="Нельзя удалить аккаунт владельца / Do'kon egasi akkauntini o'chirib bo'lmaydi")

        deleted_name = target.full_name
        has_history = any([
            session.exec(select(Sale.id).where(Sale.cashier_id == target.id)).first() is not None,
            session.exec(select(CashShift.id).where(CashShift.user_id == target.id)).first() is not None,
            session.exec(select(CashShiftAction.id).where(CashShiftAction.user_id == target.id)).first() is not None,
            session.exec(select(SaleRefund.id).where(SaleRefund.processed_by_user_id == target.id)).first() is not None,
            session.exec(select(DebtTransaction.id).where(DebtTransaction.created_by_user_id == target.id)).first() is not None,
            session.exec(select(Expense.id).where(Expense.created_by_user_id == target.id)).first() is not None,
            session.exec(select(StockMovement.id).where(StockMovement.created_by_user_id == target.id)).first() is not None,
            session.exec(select(InventoryAct.id).where(InventoryAct.created_by_user_id == target.id)).first() is not None,
        ])

        if has_history:
            close_active_work_sessions(session, target.id)
            target.is_active = False
            target.username = f"{target.username[:40]}__deleted_{target.id}"
            session.add(target)
            session.commit()
            return {
                "ok": True,
                "mode": "archived",
                "message": f"Аккаунт {deleted_name} удалён из доступа (чеки в отчётах сохранены)",
            }

        session.exec(sa_delete(StaffWorkSession).where(StaffWorkSession.user_id == target.id))
        session.delete(target)
        session.commit()
        return {
            "ok": True,
            "mode": "deleted",
            "message": f"Аккаунт {deleted_name} полностью удалён",
        }


@router.post("/family/batch-upsert", response_model=dict)
def batch_upsert_family_accounts(
    req: FamilyBatchUpsertRequest,
    current_user: User = Depends(require_role([UserRole.OWNER])),
    session: Session = Depends(get_session),
):
    """Configure or update Owner (Nasim) and family cashier accounts with 4-digit PINs in one call."""
    owner_id = current_user.id
    created = 0
    updated = 0
    with sqlite_write_lock(session):
        owner = session.get(User, owner_id)
        if owner:
            if req.owner_username:
                clean_u = req.owner_username.strip().lower()
                dup = session.exec(select(User).where(User.username == clean_u)).first()
                if dup and dup.id != owner.id:
                    raise HTTPException(status_code=409, detail=f"Логин '{clean_u}' уже занят")
                owner.username = clean_u
            if req.owner_full_name:
                owner.full_name = req.owner_full_name.strip()
            if req.owner_pin:
                owner.hashed_password = hash_password(req.owner_pin)
            session.add(owner)

        for m in req.members:
            uname = m.username.strip().lower()
            existing = session.exec(select(User).where(User.username == uname)).first()
            if existing:
                existing.full_name = m.full_name.strip()
                existing.hashed_password = hash_password(m.pin)
                existing.is_active = True
                session.add(existing)
                updated += 1
            else:
                session.add(User(
                    username=uname,
                    full_name=m.full_name.strip(),
                    role=UserRole.CASHIER,
                    hashed_password=hash_password(m.pin),
                    is_active=True,
                    created_at=utc_now(),
                ))
                created += 1

        session.commit()
        session.refresh(owner)

    # Re-issue token with possibly updated owner username/full_name
    token = create_access_token(data={"sub": owner.username, "role": owner.role.value})
    return {
        "created": created,
        "updated": updated,
        "owner": {
            "id": owner.id,
            "username": owner.username,
            "full_name": owner.full_name,
            "role": owner.role.value,
        },
        "access_token": token,
    }


def _perform_member_switch(
    target_user: User,
    password: str,
    current_user_id: int,
    request: Request,
    session: Session,
) -> TokenResponse:
    client_key = _client_key(request, target_user.username.lower())
    _check_login_rate_limit(client_key)
    if not verify_password(password, target_user.hashed_password):
        _record_failed_login(client_key)
        raise HTTPException(status_code=401, detail="Неверный ПИН-код / пароль")

    with _login_attempts_lock:
        _login_attempts.pop(client_key, None)

    with sqlite_write_lock(session):
        if needs_password_rehash(target_user.hashed_password):
            target_user.hashed_password = hash_password(password)
            session.add(target_user)
        if current_user_id != target_user.id:
            close_active_work_sessions(session, current_user_id)
        start_work_session(session, target_user.id, source="switch")
        session.commit()
        session.refresh(target_user)

    token = create_access_token(data={"sub": target_user.username, "role": target_user.role.value})
    return TokenResponse(
        access_token=token,
        role=target_user.role,
        username=target_user.username,
        full_name=target_user.full_name
    )


@router.post("/switch-cashier", response_model=TokenResponse)
def switch_cashier(
    req: SwitchCashierRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Switch the active register identity to a cashier after PIN/password auth."""
    user = session.get(User, req.cashier_id)
    if not user or not user.is_active or user.role != UserRole.CASHIER:
        _record_failed_login(_client_key(request, f"id-{req.cashier_id}"))
        raise HTTPException(status_code=404, detail="Kassir topilmadi / Кассир не найден")
    return _perform_member_switch(user, req.password, current_user.id, request, session)


@router.post("/switch-member", response_model=TokenResponse)
def switch_family_member(
    req: SwitchCashierRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Switch register session to any active family member (including Owner Nasim) via 4-digit PIN."""
    user = session.get(User, req.cashier_id)
    if not user or not user.is_active:
        _record_failed_login(_client_key(request, f"id-{req.cashier_id}"))
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    return _perform_member_switch(user, req.password, current_user.id, request, session)
