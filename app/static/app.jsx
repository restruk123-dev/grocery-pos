const { useState, useEffect, useMemo, useRef } = React;

const API_BASE = '/api/v1';

// Global 401 session interceptor: immediately catches expired/invalid JWTs across all screens & modals
if (typeof window !== 'undefined' && !window.__posFetchWrapped) {
  window.__posFetchWrapped = true;
  const __origFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const res = await __origFetch(...args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
      if (url.includes('/api/v1/') && res && typeof res.json === 'function') {
        const __origText = res.text.bind(res);
        res.json = async () => {
          const raw = await __origText();
          if (!raw) return {};
          try {
            return JSON.parse(raw);
          } catch {
            return { detail: `HTTP ${res.status}: ${raw.slice(0, 140).trim()}` };
          }
        };
      }
      if (
        res && res.status === 401 &&
        url.includes('/api/v1/') &&
        !url.includes('/auth/token') &&
        !url.includes('/auth/switch-cashier') &&
        !url.includes('/auth/switch-member') &&
        !url.includes('/auth/bootstrap-owner') &&
        !url.includes('/auth/change-password') &&
        !url.includes('/products/clear-catalog')
      ) {
        window.dispatchEvent(new CustomEvent('pos-unauthorized'));
      }
    } catch (e) {}
    return res;
  };
}

// Global fallback for lang
var lang = (typeof localStorage !== 'undefined' && localStorage.getItem('pos_lang')) || 'uz';

// ------------------- I18N TRANSLATIONS -------------------
const TRANSLATIONS = {
  uz: {
    appName: "GroceryStore POS",
    appSubtitle: "Do'kon savdosi & Buxgalteriya",
    switchCashierBtn: "Smena / Kassir",
    cashierSwitchTitle: "Smenadagi kassirni tanlang (1-bosish)",
    installAppBtn: "Ilovani o'rnatish",
    installedMsg: "Ilova smartfoningizga o'rnatildi!",
    cameraScannerBtn: "Kamera skaner",
    torchOn: "Fonar (Yoqish)",
    torchOff: "Fonar (O'chirish)",
    barcodeScanned: "Shtrixkod o'qildi",
    scaleWeightDetected: "Tarozidan tortilgan vazn aniqlandi",
    voiceSearchBtn: "Ovoz",
    voiceListening: "Eshitilmoqda... gapiring",
    quickItemsTitle: "Tezkor tovarlar (Shtrixkodsiz)",
    toggleAllCatalog: "Barcha tovarlar",
    instantCashBtn: "Naqd (Aniq)",
    instantCardBtn: "Karta (Humo/Uzcard)",
    instantDebtBtn: "Qarzga",
    saleSuccessToast: "Savdo muvaffaqiyatli saqlandi!",
    printReceiptOptional: "Chekni chop etish",
    voiceDebtBtn: "Ovozli qarz yozish",
    voiceDebtPrompt: "Masalan: «Alisher 50 ming so'm nonga oldi, dushanba beradi»",
    scanPaperNotebookBtn: "Qog'oz daftardan rasm olish",
    ocrPreviewTitle: "Daftardan o'qilgan qarzlar predprosmotri",
    importAllDebts: "Barchasini qarzlar daftariga kiritish",
    dueDateLabel: "Qaytarish muddati",
    scanInvoiceBtn: "Faktura / Yuk xatini skanerlash",
    invoiceOcrTitle: "Faktura qatorlari predprosmotri",
    importInvoiceBtn: "Omborga qabul qilish",
    addProductBtn: "+ Tovar qo'shish",
    addProductTitle: "Yangi tovar qo'shish (Katalog / POS)",
    productNameLabel: "Mahsulot nomi *",
    barcodeLabel: "Shtrixkod *",
    scanBarcodeBtn: "Kamera skaner",
    categoryLabel: "Kategoriya",
    unitLabel: "O'lchov birligi",
    purchasePriceLabel: "Tannarxi / Kirim narxi (so'm)",
    salePriceLabel: "Sotish narxi (so'm) *",
    stockQtyLabel: "Ombordagi qoldiq soni",
    isQuickLabel: "Tezkor tovar (Kassada 1-bosish bilan sotish uchun)",
    pwaBannerTitle: "Ilovani to'liq ekranga o'rnatish (Brauzersiz ochish)",
    pwaBannerDesc: "Brauzer manzil qatorisiz, qulay ilova ko'rinishida ochish uchun: brauzer menyusida (3 nuqta) «Bosh ekranga qo'shish» tugmasini bosing.",
    pwaBannerClose: "Tushunarli",
    clearCatalogBtn: "Test tovarlarni tozalash / Toza varaqdan boshlash",
    clearCatalogWarning: "Rostdan ham barcha test tovarlar va cheklarni tozalamoqchimisiz? Kechki savdo uchun toza baza tayyorlanadi.",
    ownerRole: "Ega (Xo'jayin)",
    cashierRole: "Kassir",
    tabPos: "📱 Kassa (POS)",
    tabDebts: "📓 Qarzlar daftari",
    tabCatalog: "📦 Mahsulotlar",
    tabSuppliers: "🚚 Ta'minotchilar",
    tabExpenses: "💸 Xarajatlar",
    tabAnalytics: "📊 Buxgalteriya",
    mobileQrBtn: "📱 Mobil QR",
    backupBtn: "💾 Baza",
    logout: "Chiqish",
    welcome: "Xush kelibsiz",
    loginTitle: "GroceryStore POS",
    loginSubtitle: "Oziq-ovqat do'koni avtomatizatsiyasi",
    usernameLabel: "Foydalanuvchi (Login)",
    passwordLabel: "Maxfiy parol",
    loginBtn: "Kassaga kirish",
    loggingIn: "Kirilmoqda...",
    ownerBtn: "👑 Ega (owner)",
    cashierBtn: "👩‍💼 Kassir (cashier)",
    searchProductPlaceholder: "🔍 Shtrixkod yoki mahsulot nomi bo'yicha qidirish...",
    barcodeScanPlaceholder: "⚡ Shtrixkod skaneri (Enter)",
    allCategories: "Barcha toifalar",
    stockLabel: "Qoldiq:",
    outOfStock: "Qolmagan",
    cartTitle: "Savdo cheki (Savat)",
    clearCart: "Tozalash",
    cartEmpty: "Savat bo'sh. Mahsulotni tanlang yoki shtrixkodni skanerlang",
    totalToPay: "Jami to'lov:",
    checkoutBtn: "To'lovni qabul qilish",
    checkoutTitle: "Xarid to'lovi",
    methodCash: "Naqd pul",
    methodCard: "Karta",
    methodDebt: "Qarzga berish",
    cashReceivedLabel: "Berilgan naqd pul (so'm):",
    changeLabel: "Qaytim:",
    exactAmount: "Aniq summa",
    cardSwipePrompt: "Bank kartasini tolov terminaliga tekkizing",
    selectDebtorLabel: "Qarzdor mijozni tanlang:",
    newDebtorBtn: "+ Yangi mijoz qo'shish",
    debtorNameLabel: "Mijoz F.I.Sh. *",
    phoneLabel: "Telefon raqami",
    noteLabel: "Izoh",
    confirmPayBtn: "To'lovni tasdiqlash",
    processing: "Bajarilmoqda...",
    receiptHeader: "KASSA CHEKI",
    receiptNumber: "Chek №:",
    dateLabel: "Sana:",
    cashierLabel: "Kassir:",
    paymentMethodLabel: "To'lov turi:",
    amountPaid: "To'langan summa:",
    debtRecorded: "Qarzga yozildi:",
    clientName: "Mijoz:",
    printReceipt: "Chekni chop etish (80mm)",
    closeBtn: "Yopish",
    cancelBtn: "Bekor qilish",
    saveBtn: "Saqlash",
    saving: "Saqlanmoqda...",
    createBtn: "Yaratish",
    creating: "Yaratilmoqda...",
    debtsTitle: "Qarzlar daftari",
    totalOutstandingDebt: "Jami mijozlar qarzi:",
    activeDebtorsCount: "faol qarzdor",
    addDebtorModalTitle: "+ Yangi qarzdor qo'shish",
    searchDebtorPlaceholder: "🔍 Qarzdorni qidirish (ism, telefon)...",
    onlyWithDebtFilter: "⚠️ Faqat qarzi borlar",
    payDebtBtn: "Qarz to'lash",
    addDebtBtn: "Qarz qo'shish",
    historyBtn: "Tarix",
    currentDebtBalance: "Qarz qoldig'i:",
    payDebtModalTitle: "Qarz tolovini qabul qilish",
    paymentAmountLabel: "To'lov summasi (so'm) *",
    addDebtModalTitle: "Qo'shimcha qarz yozish",
    debtAmountLabel: "Qarz summasi (so'm) *",
    historyModalTitle: "Qarz operatsiyalari tarixi",
    catalogTitle: "Mahsulotlar katalogi",
    lowStockFilter: "⚠️ Oz qolganlar",
    colBarcode: "Shtrixkod",
    colName: "Nomi",
    colCategory: "Kategoriya",
    colPurchasePrice: "Tannarx (Xarid)",
    colSalePrice: "Sotish narxi",
    colStock: "Qoldiq",
    colStatus: "Holat",
    statusOrderMore: "Buyurtma berish",
    statusInNorm: "Yetarli",
    paginationShown: "Ko'rsatildi:",
    paginationOf: "dan",
    prevBtn: "← Oldingi",
    nextBtn: "Keyingi →",
    suppliersTitle: "Yetkazib beruvchilar va yuk xatlari",
    addSupplierBtn: "+ Yangi yetkazib beruvchi",
    addInvoiceBtn: "+ Yangi yuk xati (nakladnaya)",
    supplierNameLabel: "Yetkazib beruvchi nomi *",
    contactPersonLabel: "Mas'ul shaxs",
    addressLabel: "Manzil",
    invoiceNumberLabel: "Yuk xati raqami",
    invoiceItemsLabel: "Tovarlar ro'yxati",
    paidAmountLabel: "To'langan summa (so'm)",
    debtToSupplierLabel: "Ta'minotchiga qarz:",
    payInvoiceBtn: "Yuk xatini to'lash",
    invoiceStatusPaid: "To'langan",
    invoiceStatusPartial: "Qisman to'langan",
    invoiceStatusPending: "To'lanmagan",
    expensesTitle: "Operatsion xarajatlar va hisobdan chiqarish",
    addExpenseBtn: "+ Yangi xarajat",
    spoilageBtn: "⚠️ Yaroqsiz tovar hisobdan chiqarish (Spisanie)",
    expenseCategoryLabel: "Xarajat toifasi",
    expenseAmountLabel: "Xarajat summasi (so'm) *",
    expenseDescLabel: "Tavsif / Sabab *",
    spoilageProductLabel: "Yaroqsiz tovar *",
    spoilageQtyLabel: "Hisobdan chiqariladigan miqdor *",
    analyticsTitle: "Buxgalteriya va tahliliy hisobot",
    periodLabel: "Davr tanlash:",
    periodToday: "Bugun",
    periodWeek: "Hafta (7 kun)",
    periodMonth: "Oy (30 kun)",
    periodAll: "Barcha davr",
    kpiRevenue: "Tushum (Savdo)",
    kpiCogs: "Tannarx (COGS)",
    kpiGrossMargin: "Yalpi foyda",
    kpiNetProfit: "Sof foyda",
    kpiMarginPct: "Rentabellik:",
    kpiAvgReceipt: "O'rtacha chek:",
    kpiReceiptsCount: "ta chek",
    kpiCustomerDebt: "Mijozlar qarzi (Jami)",
    paymentsBreakdownTitle: "To'lov turlari bo'yicha tushum",
    expensesBreakdownTitle: "Davriy operatsion xarajatlar",
    topSellingTitle: "🏆 Eng ko'p sotilgan Top-5 tovarlar",
    mobileModalTitle: "Smartfon orqali ulash (PWA)",
    mobileModalDesc: "Kassani telefondan ishlatish uchun ushbu QR-kodni smartfoningiz kamerasi bilan skanerlang:",
    mobileModalUrlLabel: "Yoki brauzerda to'g'ridan-to'g'ri oching:",
    mobileModalPwaHelp: "Ilovani o'rnatish: Telefonda sahifa ochilgach, brauzer menyusidan 'Bosh ekranga qo'shish' tugmasini bosing.",
    themeDark: "Qorong'i mavzu",
    themeLight: "Yorug' mavzu",
    currency: "so'm",
    parkCartBtn: "Navbatga qo'yish (F4)",
    parkedCartsTitle: "Kechiktirilgan cheklar",
    numpadBtn: "Raqamlar",
    voiceBarcode: "Shtrixkodni ovoz bilan aytish",
    cogsDesc: "Sotilgan tovarlar tannarxi",
    colId: "ID",
    colQty: "Miqdor",
    colTotal: "Jami",
    colActions: "Amallar",
    unknownBarcodeTitle: "Mahsulot topilmadi",
    unknownBarcodePrompt: "Ushbu shtrixkod bazada yo'q. Uni yangi tovar sifatida qo'shasizmi?",
    voiceAssistantListening: "Eshitilmoqda... gapiring",
    voiceAssistantHint: "Masalan: «non 2 ta qo'sh», «kola 1», «to'lov», «skaner», «qarz yoz»",
    voiceAssistantSuccess: "Buyruq bajarildi",
    voiceAssistantNotFound: "Tovar topilmadi",
    // Quick items translations
    quick_bread: "Tandir non",
    quick_tandyr_lepeshka: "Tandir non",
    quick_sugar: "Shakar",
    quick_potatoes: "Kartoshka",
    quick_onions: "Piyoz",
    quick_eggs: "Tuxum",
  },
  ru: {
    appName: "GroceryStore POS",
    appSubtitle: "Автоматизация и Бухгалтерия",
    switchCashierBtn: "Смена / Кассир",
    cashierSwitchTitle: "Выберите кассира на смену (в 1 клик)",
    installAppBtn: "Установить приложение",
    installedMsg: "Приложение установлено на смартфон!",
    cameraScannerBtn: "Камера-сканер",
    torchOn: "Фонарик (Вкл)",
    torchOff: "Фонарик (Выкл)",
    barcodeScanned: "Штрихкод считан",
    scaleWeightDetected: "Определен вес с весов",
    voiceSearchBtn: "Голос",
    voiceListening: "Слушаю... говорите",
    quickItemsTitle: "Быстрые товары (без штрихкода)",
    toggleAllCatalog: "Все товары",
    instantCashBtn: "Наличные (Ровно)",
    instantCardBtn: "Карта (Humo/Uzcard)",
    instantDebtBtn: "В долг",
    saleSuccessToast: "Продажа успешно сохранена!",
    printReceiptOptional: "Распечатать чек",
    voiceDebtBtn: "Голосовая запись долга",
    voiceDebtPrompt: "Например: «Алишер 50 тысяч на хлеб, вернет в пятницу»",
    scanPaperNotebookBtn: "Сфотографировать тетрадь долгов",
    ocrPreviewTitle: "Предпросмотр долгов из тетради",
    importAllDebts: "Внести все в тетрадь долгов",
    dueDateLabel: "Срок возврата",
    scanInvoiceBtn: "Скан накладной (OCR)",
    invoiceOcrTitle: "Предпросмотр строк накладной",
    importInvoiceBtn: "Оприходовать на склад",
    addProductBtn: "+ Добавить товар",
    addProductTitle: "Добавление нового товара в базу",
    productNameLabel: "Наименование товара *",
    barcodeLabel: "Штрихкод *",
    scanBarcodeBtn: "Камера сканер",
    categoryLabel: "Категория",
    unitLabel: "Единица измерения",
    purchasePriceLabel: "Цена закупки / Себестоимость (сум)",
    salePriceLabel: "Цена продажи (сум) *",
    stockQtyLabel: "Остаток на складе (кол-во)",
    isQuickLabel: "Быстрый товар на кассе (без штрихкода)",
    pwaBannerTitle: "Установить на домашний экран (Открыть без браузера)",
    pwaBannerDesc: "Чтобы приложение открывалось в отдельном изолированном окне без адресной строки: нажмите Меню браузера (3 точки) ➔ «Добавить на главный экран» (или «Установить приложение»).",
    pwaBannerClose: "Понятно",
    clearCatalogBtn: "Очистить базу / Начать с чистого листа",
    clearCatalogWarning: "Вы действительно хотите удалить все товары и чеки? База будет очищена для старта с нуля.",
    ownerRole: "Хозяин",
    cashierRole: "Кассир",
    tabPos: "📱 Касса (POS)",
    tabDebts: "📓 Тетрадь долгов",
    tabCatalog: "📦 Каталог товаров",
    tabSuppliers: "🚚 Поставщики",
    tabExpenses: "💸 Расходы",
    tabAnalytics: "📊 Бухгалтерия",
    mobileQrBtn: "📱 Телефон (QR)",
    backupBtn: "💾 Бэкап",
    logout: "Выход",
    welcome: "Добро пожаловать",
    loginTitle: "GroceryStore POS",
    loginSubtitle: "Автоматизация продуктового магазина",
    usernameLabel: "Логин",
    passwordLabel: "Пароль",
    loginBtn: "Войти в терминал",
    loggingIn: "Вход в систему...",
    ownerBtn: "👑 Хозяин (owner)",
    cashierBtn: "👩‍💼 Кассир (cashier)",
    searchProductPlaceholder: "🔍 Поиск по штрихкоду или названию товара...",
    barcodeScanPlaceholder: "⚡ Сканер штрихкода (Enter)",
    allCategories: "Все категории",
    stockLabel: "Остаток:",
    outOfStock: "Нет в наличии",
    cartTitle: "Текущий чек (Корзина)",
    clearCart: "Очистить",
    cartEmpty: "Корзина пуста. Выберите товар или отсканируйте штрихкод",
    totalToPay: "Итого к оплате:",
    checkoutBtn: "Принять оплату",
    checkoutTitle: "Оплата покупки",
    methodCash: "Наличные",
    methodCard: "Карта",
    methodDebt: "В долг",
    cashReceivedLabel: "Получено наличных (сум):",
    changeLabel: "Сдача:",
    exactAmount: "Ровно",
    cardSwipePrompt: "Приложите банковскую карту к терминалу",
    selectDebtorLabel: "Выберите клиента для записи долга:",
    newDebtorBtn: "+ Создать клиента",
    debtorNameLabel: "ФИО клиента *",
    phoneLabel: "Номер телефона",
    noteLabel: "Примечание",
    confirmPayBtn: "Подтвердить оплату",
    processing: "Обработка...",
    receiptHeader: "КАССОВЫЙ ЧЕК",
    receiptNumber: "Чек №:",
    dateLabel: "Дата:",
    cashierLabel: "Кассир:",
    paymentMethodLabel: "Способ оплаты:",
    amountPaid: "Оплачено:",
    debtRecorded: "Записано в долг:",
    clientName: "Клиент:",
    printReceipt: "Распечатать чек (80мм)",
    closeBtn: "Закрыть",
    cancelBtn: "Отмена",
    saveBtn: "Сохранить",
    saving: "Сохранение...",
    createBtn: "Создать",
    creating: "Создание...",
    debtsTitle: "Тетрадь долгов",
    totalOutstandingDebt: "Общий долг клиентов:",
    activeDebtorsCount: "активных должников",
    addDebtorModalTitle: "+ Новый должник",
    searchDebtorPlaceholder: "🔍 Поиск должника (имя, телефон)...",
    onlyWithDebtFilter: "⚠️ Только с долгом",
    payDebtBtn: "Погасить долг",
    addDebtBtn: "Записать долг",
    historyBtn: "История",
    currentDebtBalance: "Баланс долга:",
    payDebtModalTitle: "Прием оплаты долга",
    paymentAmountLabel: "Сумма оплаты (сум) *",
    addDebtModalTitle: "Запись дополнительного долга",
    debtAmountLabel: "Сумма долга (сум) *",
    historyModalTitle: "История операций по долгу",
    catalogTitle: "Каталог товаров",
    lowStockFilter: "⚠️ Мало на складе",
    colBarcode: "Штрихкод",
    colName: "Наименование",
    colCategory: "Категория",
    colPurchasePrice: "Закупка",
    colSalePrice: "Продажа",
    colStock: "Остаток",
    colStatus: "Статус",
    statusOrderMore: "Заказать",
    statusInNorm: "В норме",
    paginationShown: "Показано:",
    paginationOf: "из",
    prevBtn: "← Назад",
    nextBtn: "Вперед →",
    suppliersTitle: "Поставщики и накладные",
    addSupplierBtn: "+ Новый поставщик",
    addInvoiceBtn: "+ Новая накладная (приход)",
    supplierNameLabel: "Название поставщика *",
    contactPersonLabel: "Контактное лицо",
    addressLabel: "Адрес",
    invoiceNumberLabel: "Номер накладной",
    invoiceItemsLabel: "Список товаров",
    paidAmountLabel: "Оплачено поставщику (сум)",
    debtToSupplierLabel: "Долг перед поставщиком:",
    payInvoiceBtn: "Оплатить накладную",
    invoiceStatusPaid: "Оплачена",
    invoiceStatusPartial: "Частично",
    invoiceStatusPending: "Не оплачена",
    expensesTitle: "Операционные расходы и списания",
    addExpenseBtn: "+ Новый расход",
    spoilageBtn: "⚠️ Списание испорченного товара",
    expenseCategoryLabel: "Категория расхода",
    expenseAmountLabel: "Сумма расхода (сум) *",
    expenseDescLabel: "Описание / Причина *",
    spoilageProductLabel: "Товар для списания *",
    spoilageQtyLabel: "Списываемое количество *",
    analyticsTitle: "Бухгалтерия и финансовая аналитика",
    periodLabel: "Период отчета:",
    periodToday: "Сегодня",
    periodWeek: "Неделя (7 дн)",
    periodMonth: "Месяц (30 дн)",
    periodAll: "Все время",
    kpiRevenue: "Выручка",
    kpiCogs: "Себестоимость (COGS)",
    kpiGrossMargin: "Валовая прибыль",
    kpiNetProfit: "Чистая прибыль",
    kpiMarginPct: "Маржинальность:",
    kpiAvgReceipt: "Ср. чек:",
    kpiReceiptsCount: "чеков",
    kpiCustomerDebt: "Долг покупателей (Всего)",
    paymentsBreakdownTitle: "Выручка по видам оплат",
    expensesBreakdownTitle: "Операционные расходы за период",
    topSellingTitle: "🏆 Топ-5 продаваемых товаров",
    mobileModalTitle: "Открыть на смартфоне (PWA)",
    mobileModalDesc: "Для работы с телефона наведите камеру смартфона на этот QR-код:",
    mobileModalUrlLabel: "Или перейдите в мобильном браузере по ссылке:",
    mobileModalPwaHelp: "Установка на экран: В браузере телефона нажмите меню и выберите 'Добавить на главный экран' (Add to Home screen).",
    themeDark: "Темная тема",
    themeLight: "Светлая тема",
    currency: "сум",
    parkCartBtn: "Отложить чек (F4)",
    parkedCartsTitle: "Отложенные чеки",
    numpadBtn: "Клавиатура",
    voiceBarcode: "Сказать штрихкод голосом",
    cogsDesc: "Себестоимость проданных товаров",
    colId: "ID",
    colQty: "Количество",
    colTotal: "Итого",
    colActions: "Действия",
    unknownBarcodeTitle: "Товар не найден",
    unknownBarcodePrompt: "Этого штрихкода нет в базе. Добавить его в базу прямо сейчас?",
    voiceAssistantListening: "Слушаю... говорите",
    voiceAssistantHint: "Например: «добавь хлеб 2 штуки», «кола 1», «чек», «сканер», «запиши долг»",
    voiceAssistantSuccess: "Команда выполнена",
    voiceAssistantNotFound: "Товар не найден",
    // Quick items translations
    quick_bread: "Хлеб",
    quick_tandyr_lepeshka: "Тандыр лепешка",
    quick_sugar: "Сахар",
    quick_potatoes: "Картофель",
    quick_onions: "Лук",
    quick_eggs: "Яйца",
  }
};

const EXPENSE_CATEGORY_NAMES = {
  uz: { RENT: 'Ijara', UTILITIES: 'Kommunal to‘lovlar', SALARY: 'Ish haqi', SPOILAGE: 'Buzilgan tovarni hisobdan chiqarish', TAXES: 'Soliqlar', TRANSPORT: 'Transport', OTHER: 'Boshqa' },
  ru: { RENT: 'Аренда', UTILITIES: 'Коммунальные услуги', SALARY: 'Зарплата', SPOILAGE: 'Порча и списание товара', TAXES: 'Налоги', TRANSPORT: 'Транспорт', OTHER: 'Прочее' },
};
const expenseCategoryName = (category, language) => EXPENSE_CATEGORY_NAMES[language]?.[category] || String(category).replace(/_/g, ' ').toLocaleLowerCase(language === 'ru' ? 'ru' : 'uz');

// Formats number to Uzbek sum with space separators: e.g. "12 500 so'm"

// ------------------- TRANSLITERATION CLIENT HELPERS -------------------
const CYR_TO_LAT_MAP = {
  'ш': 'sh', 'ч': 'ch', 'ё': 'yo', 'ю': 'yu', 'я': 'ya', 'ц': 'ts',
  'ў': "o'", 'ғ': "g'", 'қ': 'q', 'ҳ': 'h', 'х': 'x', 'ж': 'j',
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'э': 'e',
  'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
  'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f',
  'ъ': "'", 'ь': '', 'ы': 'i', 'щ': 'sh'
};
function cyrToLat(text) {
  if (!text) return '';
  return text.toLowerCase().split('').map(c => CYR_TO_LAT_MAP[c] || c).join('');
}


// ------------------- SPEECH SYNTHESIS & VOICE HELPERS -------------------

// ------------------- WEB AUDIO SOUND EFFECTS -------------------
function playAudioCue(type = 'success') {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem('pos_sound') === 'false') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'success' || type === 'add') {
      // Pleasant high double beep
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.1);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'listen') {
      // Gentle start listening chirp
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.08); // E5
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'error') {
      // Low double error beep
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.setValueAtTime(240, now + 0.1);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    }
    setTimeout(() => { try { ctx.close(); } catch(e){} }, 400);
  } catch (e) {
    // Audio context not allowed or failed, ignore
  }
}

function speakAloud(text, lang = 'uz') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*_#`•\n]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleanText) return;
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    const voices = window.speechSynthesis.getVoices() || [];
    if (lang === 'ru') {
      const ruVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ru'));
      if (ruVoice) utterance.voice = ruVoice;
      utterance.lang = 'ru-RU';
    } else {
      const uzVoice = voices.find(v => v.lang && (v.lang.toLowerCase().startsWith('uz') || v.lang.toLowerCase().startsWith('tr')));
      if (uzVoice) utterance.voice = uzVoice;
      utterance.lang = uzVoice ? uzVoice.lang : 'ru-RU';
    }
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.error('Speech synthesis error:', e);
  }
}

function VoiceInputBtn({ onResult, lang = 'uz', title = 'Ovozli kiritish', className = '' }) {
  const [listening, setListening] = useState(false);
  const start = (e) => {
    if (e) e.preventDefault();
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert(lang === 'uz' ? "Brauzeringizda ovozli kiritish qo'llab-quvvatlanmaydi" : "Голосовой ввод не поддерживается браузером");
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'uz' ? 'uz-UZ' : 'ru-RU';
      rec.continuous = false;
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (ev) => {
        setListening(false);
        const txt = ev.results[0][0].transcript;
        if (txt && onResult) onResult(txt);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch (err) {
      setListening(false);
    }
  };
  return (
    <button
      type="button"
      onClick={start}
      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center ${
        listening
          ? 'bg-rose-600 text-white animate-pulse shadow-md shadow-rose-600/30'
          : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
      } ${className}`}
      title={title}
    >
      <span>🎙️</span>
    </button>
  );
}

function safeArray(val) {
  if (Array.isArray(val)) return val;
  if (val && typeof val === 'object') {
    if (Array.isArray(val.categories)) return val.categories;
    if (Array.isArray(val.items)) return val.items;
    if (Array.isArray(val.products)) return val.products;
    if (Array.isArray(val.debtors)) return val.debtors;
    if (Array.isArray(val.suppliers)) return val.suppliers;
    if (Array.isArray(val.invoices)) return val.invoices;
    if (Array.isArray(val.expenses)) return val.expenses;
    if (Array.isArray(val.history)) return val.history;
    if (Array.isArray(val.cashiers)) return val.cashiers;
    if (Array.isArray(val.data)) return val.data;
    if (Array.isArray(val.results)) return val.results;
  }
  return [];
}

function formatMoney(amount, currency = "so'm") {
  if (amount === undefined || amount === null || isNaN(amount)) return `0 ${currency}`;
  const parts = Math.round(Number(amount)).toString().split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${parts.join(".")} ${currency}`;
}


function getInitials(name) {
  if (!name || typeof name !== "string") return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatRelativeDate(dateStr, lang = "uz") {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now - d;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return lang === "uz" ? "Bugun" : "Сегодня";
    if (diffDays === 1) return lang === "uz" ? "Kecha" : "Вчера";
    if (diffDays < 7) return lang === "uz" ? `${diffDays} kun oldin` : `${diffDays} дн. назад`;
    if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return lang === "uz" ? `${weeks} hafta oldin` : `${weeks} нед. назад`;
    }
    const months = Math.floor(diffDays / 30);
    return lang === "uz" ? `${months} oy oldin` : `${months} мес. назад`;
  } catch (e) {
    return dateStr;
  }
}

function checkOverdueStatus(dueDateStr, balance, lang = "uz") {
  if (!dueDateStr || Number(balance) <= 0) return null;
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDateStr);
    due.setHours(0, 0, 0, 0);
    const diffTime = today - due;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 0) {
      return {
        isOverdue: true,
        days: diffDays,
        badge: lang === "uz" ? `${diffDays} kun kechikdi` : `Просрочено на ${diffDays} дн.`,
        color: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 dark:border-rose-800"
      };
    } else if (diffDays === 0) {
      return {
        isOverdue: false,
        days: 0,
        badge: lang === "uz" ? "Bugun to'lov kuni" : "Оплата сегодня",
        color: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800"
      };
    }
  } catch (e) {}
  return null;
}

// ------------------- MINIMAL VECTOR ICON SET -------------------
function Icon({ name, size = 16, className = "" }) {
  const s = size;
  const props = {
    width: s,
    height: s,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: `shrink-0 ${className}`
  };
  switch (name) {
    case 'bag': return <svg {...props}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>;
    case 'pos': return <svg {...props}><rect width="18" height="14" x="3" y="5" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
    case 'debts': return <svg {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
    case 'box': return <svg {...props}><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
    case 'truck': return <svg {...props}><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>;
    case 'chart': return <svg {...props}><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>;
    case 'scan': return <svg {...props}><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/></svg>;
    case 'search': return <svg {...props}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>;
    case 'mic': return <svg {...props}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>;
    case 'tag': return <svg {...props}><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>;
    case 'receipt': return <svg {...props}><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17V7"/></svg>;
    case 'pause': return <svg {...props}><rect width="4" height="14" x="6" y="5" rx="1"/><rect width="4" height="14" x="14" y="5" rx="1"/></svg>;
    case 'folder': return <svg {...props}><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>;
    case 'trash': return <svg {...props}><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>;
    case 'settings': return <svg {...props}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>;
    case 'sun': return <svg {...props}><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>;
    case 'moon': return <svg {...props}><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>;
    case 'soundOn': return <svg {...props}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>;
    case 'soundOff': return <svg {...props}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>;
    case 'cash': return <svg {...props}><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>;
    case 'split': return <svg {...props}><path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/></svg>;
    case 'plus': return <svg {...props}><path d="M5 12h14"/><path d="M12 5v14"/></svg>;
    case 'minus': return <svg {...props}><path d="M5 12h14"/></svg>;
    case 'close': return <svg {...props}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;
    case 'check': return <svg {...props}><path d="M20 6 9 17l-5-5"/></svg>;
    case 'arrowRight': return <svg {...props}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>;
    case 'user': return <svg {...props}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
    case 'camera': return <svg {...props}><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/></svg>;
    case 'printer': return <svg {...props}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>;
    case 'shield': return <svg {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>;
    case 'phone': return <svg {...props}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;
    case 'edit': return <svg {...props}><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>;
    case 'bell': return <svg {...props}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>;
    case 'history': return <svg {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>;
    case 'download': return <svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
    case 'upload': return <svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
    case 'alert': return <svg {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
    case 'bolt': return <svg {...props}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
    case 'sparkles': return <svg {...props}><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>;
    default: return <svg {...props}><circle cx="12" cy="12" r="9"/></svg>;
  }
}

// ------------------- UNIFIED SETTINGS MODAL -------------------
function SettingsModal({
  token,
  user,
  lang,
  onLangChange,
  theme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  onOpenPasswordModal,
  onOpenFamilyModal,
  onOpenPhoneModal,
  onLogout,
  onClose,
  notify,
  t
}) {
  const [downloading, setDownloading] = useState(false);
  const [purgeLoading, setPurgeLoading] = useState(false);
  const [clearLoading, setClearLoading] = useState(false);
  const [showDangerZone, setShowDangerZone] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearPassword, setClearPassword] = useState('');
  const [stores, setStores] = useState([]);
  const [activeStoreId, setActiveStoreId] = useState(() => localStorage.getItem('pos_store_id') || '');
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreType, setNewStoreType] = useState('grocery');
  const [showTaxProfile, setShowTaxProfile] = useState(false);
  const [taxProfile, setTaxProfile] = useState({
    legal_name: '',
    inn_stir: '',
    tax_regime: 'TURNOVER_1',
    tax_rate_percent: '1',
    address: '',
    kkm_serial: '',
    ofd_gateway_url: '',
    ofd_api_token: '',
    has_ofd_token: false,
    tobacco_license_note: '',
    strict_tobacco_marking: false,
    strict_beverage_marking: false
  });
  const [savingTax, setSavingTax] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/pos/stores`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then(list => setStores(safeArray(list)))
      .catch(() => {});
    if (user?.role === 'owner') {
      fetch(`${API_BASE}/tax/profile`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.ok ? r.json() : null)
        .then(d => {
          if (d?.profile) {
            setTaxProfile({
              legal_name: d.profile.legal_name || '',
              inn_stir: d.profile.inn_stir || '',
              tax_regime: d.profile.tax_regime || 'TURNOVER_1',
              tax_rate_percent: String(d.profile.tax_rate_percent ?? '1'),
              address: d.profile.address || '',
              kkm_serial: d.profile.kkm_serial || '',
              ofd_gateway_url: d.profile.ofd_gateway_url || '',
              ofd_api_token: '',
              has_ofd_token: Boolean(d.profile.has_ofd_token),
              tobacco_license_note: d.profile.tobacco_license_note || '',
              strict_tobacco_marking: Boolean(d.profile.strict_tobacco_marking),
              strict_beverage_marking: Boolean(d.profile.strict_beverage_marking)
            });
          }
        })
        .catch(() => {});
    }
  }, []);

  const saveTaxProfile = async () => {
    setSavingTax(true);
    try {
      const payload = {
        legal_name: taxProfile.legal_name,
        inn_stir: taxProfile.inn_stir,
        tax_regime: taxProfile.tax_regime,
        tax_rate_percent: Number(taxProfile.tax_rate_percent) || 0,
        address: taxProfile.address,
        kkm_serial: taxProfile.kkm_serial,
        ofd_gateway_url: taxProfile.ofd_gateway_url,
        tobacco_license_note: taxProfile.tobacco_license_note,
        strict_tobacco_marking: Boolean(taxProfile.strict_tobacco_marking),
        strict_beverage_marking: Boolean(taxProfile.strict_beverage_marking),
        store_id: activeStoreId ? Number(activeStoreId) : null
      };
      if (taxProfile.ofd_api_token && taxProfile.ofd_api_token.trim()) {
        payload.ofd_api_token = taxProfile.ofd_api_token.trim();
      }
      const res = await fetch(`${API_BASE}/tax/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      setTaxProfile(p => ({ ...p, ofd_api_token: '', has_ofd_token: Boolean(d?.profile?.has_ofd_token) }));
      notify(lang === 'uz' ? 'Soliq profili saqlandi!' : 'Налоговый профиль сохранён!');
      setShowTaxProfile(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingTax(false);
    }
  };

  const createStoreOutlet = async () => {
    if (!newStoreName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/pos/stores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newStoreName.trim(), store_type: newStoreType })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      setStores(prev => [...prev, data]);
      setActiveStoreId(String(data.id));
      localStorage.setItem('pos_store_id', String(data.id));
      localStorage.setItem('pos_store_name', data.name);
      setNewStoreName('');
      notify(lang === 'uz' ? `Filial qo'shildi: ${data.name}` : `Точка добавлена: ${data.name}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const downloadBackup = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`${API_BASE}/backup/download`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error(lang === "uz" ? "Zaxira nusxa yaratib bo'lmadi" : "Не удалось создать бэкап");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `grocery_pos_backup_${new Date().toISOString().slice(0, 10)}.db`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify(lang === "uz" ? "Zaxira nusxa yuklab olindi!" : "Резервная копия скачана!");
    } catch (e) {
      notify(e.message || (lang === "uz" ? "Yuklab olishda xatolik" : "Ошибка скачивания бэкапа"), "error");
    } finally {
      setDownloading(false);
    }
  };

  const purgeDemoOnly = async () => {
    setPurgeLoading(true);
    try {
      const res = await fetch(`${API_BASE}/products/purge-demo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      const r = data.removed || {};
      notify(lang === "uz"
        ? `Demo tozalandi: ${r.products || 0} tovar, ${r.debtors || 0} qarz, ${r.suppliers || 0} ta'minotchi`
        : `Демо очищено: ${r.products || 0} товаров, ${r.debtors || 0} долгов, ${r.suppliers || 0} поставщ.`);
    } catch (e) {
      notify(e.message || (lang === "uz" ? "Tozalashda xatolik" : "Ошибка очистки"), "error");
    } finally {
      setPurgeLoading(false);
    }
  };

  const clearCatalog = async (e) => {
    e.preventDefault();
    if (clearConfirmText.trim() !== "DELETE ALL STORE DATA" || !clearPassword) {
      notify(lang === "uz" ? "Tasdiq matni va parolni kiriting" : "Введите фразу подтверждения и пароль", "error");
      return;
    }
    setClearLoading(true);
    try {
      const res = await fetch(`${API_BASE}/products/clear-catalog`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ confirmation: clearConfirmText.trim(), current_password: clearPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      notify(data.message || (lang === "uz" ? "Baza tozalandi!" : "База очищена!"));
      setShowDangerZone(false);
      setClearConfirmText('');
      setClearPassword('');
    } catch (e) {
      notify(e.message || (lang === "uz" ? "Tozalashda xatolik" : "Ошибка очистки"), "error");
    } finally {
      setClearLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4 backdrop-blur-md">
      <div className="atelier-modal rounded-[28px] w-full max-w-lg p-4 sm:p-5 modal-mobile-safe">
        <div className="flex items-center justify-between pb-3 border-b atelier-border mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl atelier-subtle flex items-center justify-center">
              <Icon name="settings" size={18} />
            </div>
            <div>
              <h3 className="font-bold text-base">
                {lang === "uz" ? "Tizim sozlamalari" : "Настройки"}
              </h3>
              <p className="text-xs atelier-text-muted">
                {user?.full_name || user?.username} ({user?.role === 'owner' ? t.ownerRole : t.cashierRole})
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="close" size={16} /></button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1 text-xs">
          {/* Language & Theme + Sound */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 atelier-subtle rounded-2xl">
              <label className="font-semibold atelier-text-muted block mb-2">{lang === "uz" ? "Til / Язык" : "Язык интерфейса"}</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => onLangChange("uz")} className={`py-2 rounded-xl font-semibold transition ${lang === "uz" ? "atelier-btn-primary shadow-sm" : "atelier-card"}`}>O'zbekcha</button>
                <button type="button" onClick={() => onLangChange("ru")} className={`py-2 rounded-xl font-semibold transition ${lang === "ru" ? "atelier-btn-primary shadow-sm" : "atelier-card"}`}>Русский</button>
              </div>
            </div>

            <div className="p-3 atelier-subtle rounded-2xl">
              <label className="font-semibold atelier-text-muted block mb-2">{lang === "uz" ? "Mavzu va Ovoz" : "Оформление и звук"}</label>
              <div className="grid grid-cols-3 gap-1.5">
                <button type="button" onClick={() => onToggleTheme("light")} className={`py-2 rounded-xl font-semibold transition flex items-center justify-center gap-1 ${theme === "light" ? "atelier-btn-primary shadow-sm" : "atelier-btn-soft"}`} title="Royal Crystal Light 3D">
                  <Icon name="sun" size={14} /><span>{lang === "uz" ? "Kun" : "День"}</span>
                </button>
                <button type="button" onClick={() => onToggleTheme("dark")} className={`py-2 rounded-xl font-semibold transition flex items-center justify-center gap-1 ${theme === "dark" ? "atelier-btn-primary shadow-sm" : "atelier-btn-soft"}`} title="Royal Indigo Glass 3D">
                  <Icon name="moon" size={14} /><span>{lang === "uz" ? "Tun" : "Ночь"}</span>
                </button>
                <button type="button" onClick={onToggleSound} className={`py-2 rounded-xl font-semibold transition flex items-center justify-center ${soundEnabled ? "atelier-btn-cta" : "atelier-btn-soft atelier-text-muted"}`} title={lang === "uz" ? "Tovush signallari" : "Звуковые сигналы"}>
                  <Icon name={soundEnabled ? 'soundOn' : 'soundOff'} size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* Store / Branch selector */}
          {user?.role === 'owner' && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-bold text-slate-800 dark:text-slate-200">🏪 {lang === "uz" ? "Do'konlar / Filiallar" : "Точки / Филиалы"}</div>
              {stores.length > 0 && (
                <select
                  value={activeStoreId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setActiveStoreId(id);
                    const st = stores.find(s => String(s.id) === id);
                    localStorage.setItem('pos_store_id', id);
                    localStorage.setItem('pos_store_name', st ? st.name : '');
                  }}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold"
                >
                  <option value="">{lang === "uz" ? "Asosiy do'kon" : "Основной магазин"}</option>
                  {stores.map(s => <option key={s.id} value={s.id}>{s.name} ({s.store_type})</option>)}
                </select>
              )}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder={lang === "uz" ? "Yangi filial (masalan: Tamaki #1)" : "Новый филиал (напр: Табак #1)"}
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs"
                />
                <select value={newStoreType} onChange={(e) => setNewStoreType(e.target.value)} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs">
                  <option value="grocery">Oziq-ovqat</option>
                  <option value="tobacco">Tamaki</option>
                  <option value="general">Boshqa</option>
                </select>
                <button type="button" onClick={createStoreOutlet} className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl font-bold">+</button>
              </div>
            </div>
          )}

          {/* Soliq / Tax & Tobacco Compliance Profile */}
          {user?.role === 'owner' && (
            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-indigo-950 dark:text-indigo-200">🏛️ {lang === "uz" ? "Soliq va Tamaki profili (STIR / KKM)" : "Налоговый профиль (ИНН / Табачка)"}</div>
                  <div className="text-[11px] text-indigo-700 dark:text-indigo-400">
                    {taxProfile.inn_stir ? `STIR: ${taxProfile.inn_stir} • ${taxProfile.tax_regime} (${taxProfile.tax_rate_percent}%)` : (lang === "uz" ? "STIR, soliq rejimi va Asl Belgisi sozlamalari" : "Укажите ИНН, налог и правила DataMatrix")}
                  </div>
                </div>
                <button type="button" onClick={() => setShowTaxProfile(!showTaxProfile)} className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl font-bold">
                  {showTaxProfile ? '▲' : (lang === "uz" ? "Sozlash" : "Настроить")}
                </button>
              </div>
              {showTaxProfile && (
                <div className="space-y-2 pt-2 border-t border-indigo-200 dark:border-indigo-800">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input type="text" placeholder={lang === "uz" ? "YaTT / MChJ nomi" : "Название ИП / ООО"} value={taxProfile.legal_name} onChange={(e) => setTaxProfile(p => ({ ...p, legal_name: e.target.value }))} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs" />
                    <input type="text" placeholder={lang === "uz" ? "STIR / INN (9 raqam)" : "ИНН / СТИР (9 цифр)"} value={taxProfile.inn_stir} onChange={(e) => setTaxProfile(p => ({ ...p, inn_stir: e.target.value }))} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono" />
                  </div>
                  <div className="flex gap-1.5">
                    <select
                      value={taxProfile.tax_regime}
                      onChange={(e) => {
                        const r = e.target.value;
                        const defRate = r === 'TURNOVER_1' ? '1' : r === 'TURNOVER_4' ? '4' : r === 'VAT_12' ? '12' : r === 'VAT_6' ? '6' : taxProfile.tax_rate_percent;
                        setTaxProfile(p => ({ ...p, tax_regime: r, tax_rate_percent: defRate }));
                      }}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold"
                    >
                      <option value="TURNOVER_1">{lang === "uz" ? "YaTT aylanmadan soliq (1%)" : "ИП: Налог с оборота (1%)"}</option>
                      <option value="TURNOVER_4">{lang === "uz" ? "MChJ aylanmadan soliq (4%)" : "ООО: Налог с оборота (4%)"}</option>
                      <option value="TURNOVER_CUSTOM">{lang === "uz" ? "Aylanmadan soliq (boshqa %)" : "Налог с оборота (свой %)"}</option>
                      <option value="VAT_12">{lang === "uz" ? "QQS to'lovchi (12%)" : "Плательщик НДС (12%)"}</option>
                      <option value="VAT_6">{lang === "uz" ? "Soddalashtirilgan QQS (6%)" : "Упрощённый НДС (6%)"}</option>
                    </select>
                    <input type="number" step="0.5" value={taxProfile.tax_rate_percent} onChange={(e) => setTaxProfile(p => ({ ...p, tax_rate_percent: e.target.value }))} className="w-16 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs font-mono font-bold text-center" title="%" />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input type="text" placeholder={lang === "uz" ? "KKM / FM seriya (ixtiyoriy)" : "Серийник ККМ / ФМ (опц.)"} value={taxProfile.kkm_serial} onChange={(e) => setTaxProfile(p => ({ ...p, kkm_serial: e.target.value }))} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono" />
                    <input type="text" placeholder={lang === "uz" ? "Tamaki ruxsatnomasi / yig'im" : "Сбор/разрешение на табак"} value={taxProfile.tobacco_license_note} onChange={(e) => setTaxProfile(p => ({ ...p, tobacco_license_note: e.target.value }))} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input type="url" placeholder={lang === "uz" ? "OFD / Virtual KKM URL (ixtiyoriy)" : "URL шлюза ОФД / Virtual KKM (опц.)"} value={taxProfile.ofd_gateway_url} onChange={(e) => setTaxProfile(p => ({ ...p, ofd_gateway_url: e.target.value }))} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono" />
                    <input type="password" placeholder={taxProfile.has_ofd_token ? (lang === "uz" ? "🟢 Token saqlangan (almashtirish...)" : "🟢 Токен сохранён (заменить...)") : (lang === "uz" ? "OFD API Token (ixtiyoriy)" : "API-токен ОФД (опц.)")} value={taxProfile.ofd_api_token} onChange={(e) => setTaxProfile(p => ({ ...p, ofd_api_token: e.target.value }))} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono" />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-indigo-950 dark:text-indigo-200">
                    <input type="checkbox" checked={taxProfile.strict_tobacco_marking} onChange={(e) => setTaxProfile(p => ({ ...p, strict_tobacco_marking: e.target.checked }))} className="rounded text-indigo-600" />
                    <span>🚬 {lang === "uz" ? "Kassada tamaki uchun DataMatrix skaneri majburiy" : "На кассе требовать скан DataMatrix для табака"}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-cyan-950 dark:text-cyan-200">
                    <input type="checkbox" checked={taxProfile.strict_beverage_marking} onChange={(e) => setTaxProfile(p => ({ ...p, strict_beverage_marking: e.target.checked }))} className="rounded text-cyan-600" />
                    <span>🥤 {lang === "uz" ? "Suv, ichimlik va pivo uchun DataMatrix skaneri majburiy (VMQ №631)" : "Требовать DataMatrix для воды, напитков и пива (ПКМ №631)"}</span>
                  </label>
                  <div className="text-[10px] text-indigo-700 dark:text-indigo-300 leading-snug bg-white/70 dark:bg-slate-900/60 p-2 rounded-xl border border-indigo-100 dark:border-indigo-900">
                    ⚠️ {lang === "uz" ? "VMQ №943 bo'yicha qonuniy fiskal chek uchun sertifikatlangan OFD/FM shlyuzi (E-POS, Multikassa, Arca) ulanishi shart." : "По ПКМ №943 для полной юридической фискализации подключите сертифицированный шлюз ОФД/ФМ (E-POS, Multikassa, Arca)."}
                  </div>
                  <button type="button" disabled={savingTax} onClick={saveTaxProfile} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs">
                    {savingTax ? "..." : (lang === "uz" ? "Soliq profilini saqlash" : "Сохранить налоговый профиль")}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Account Security, Family & QR Share */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            {user?.role === 'owner' && (
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">👥 {lang === "uz" ? "Kassirlar va akkauntlar boshqaruvi" : "Управление аккаунтами и ПИН-кодами"}</div>
                  <div className="text-[11px] text-slate-400">{lang === "uz" ? "Kassir qo'shish, o'chirish va PIN-kodni almashtirish" : "Добавить/удалить кассира, сменить 4-значный ПИН"}</div>
                </div>
                <button type="button" onClick={() => { onClose(); if (onOpenFamilyModal) onOpenFamilyModal(); }} className="px-3 py-1.5 atelier-btn-primary rounded-xl font-bold shrink-0">
                  {lang === "uz" ? "Boshqarish" : "Управлять"}
                </button>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-slate-800 dark:text-slate-200">🔑 {lang === "uz" ? "PIN-kodni almashtirish" : "Сменить ПИН-код"}</div>
                <div className="text-[11px] text-slate-400">{lang === "uz" ? "4 ta raqamli PIN-kod" : "4-значный цифровой ПИН"}</div>
              </div>
              <button type="button" onClick={() => { onClose(); onOpenPasswordModal(); }} className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 rounded-xl font-bold">
                {lang === "uz" ? "O'zgartirish" : "Сменить"}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div>
                <div className="font-bold text-slate-800 dark:text-slate-200">📲 {lang === "uz" ? "Boshqa telefonda ochish (QR)" : "Открыть на другом телефоне"}</div>
                <div className="text-[11px] text-slate-400">{lang === "uz" ? "Kassa havolasi va QR-kod" : "QR-код и ссылка для телефона"}</div>
              </div>
              <button type="button" onClick={() => { onClose(); onOpenPhoneModal(); }} className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 rounded-xl font-bold">
                QR
              </button>
            </div>
          </div>

          {/* Android App Server URL Config (only shown in Android APK) */}
          {typeof window !== 'undefined' && window.AndroidPOS && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-emerald-900 dark:text-emerald-200">🌐 {lang === "uz" ? "POS Server manzili" : "Адрес сервера POS"}</div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400">{lang === "uz" ? "Bulut yoki lokal Wi-Fi serverni almashtirish" : "Сменить URL сервера"}</div>
              </div>
              <button type="button" onClick={() => window.AndroidPOS.openServerSettings()} className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl font-bold">
                {lang === "uz" ? "Sozlash" : "Настроить"}
              </button>
            </div>
          )}

          {/* Database Backup (Owner Only) */}
          {user?.role === 'owner' && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-bold text-slate-800 dark:text-slate-200">☁️ {lang === "uz" ? "Baza zaxirasi (Backup)" : "Резервная копия базы"}</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={downloading} onClick={downloadBackup} className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold flex items-center gap-1.5 disabled:opacity-50">
                  <span>💾</span>
                  <span>{downloading ? (lang === "uz" ? "Yuklanmoqda..." : "Выгрузка...") : (lang === "uz" ? "Zaxira yuklash (.db)" : "Скачать бэкап (.db)")}</span>
                </button>
                <button type="button" onClick={() => setShowDangerZone(!showDangerZone)} className="px-3 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold">
                  ⚠️ {lang === "uz" ? "Xizmat amallari" : "Обслуживание"}
                </button>
              </div>

              {showDangerZone && (
                <div className="mt-2 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">{lang === "uz" ? "Faqat demo ma'lumotlarni tozalash:" : "Удалить только демо-данные:"}</span>
                    <button type="button" disabled={purgeLoading} onClick={purgeDemoOnly} className="px-2.5 py-1.5 bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 rounded-lg font-bold">
                      {purgeLoading ? "..." : (lang === "uz" ? "🧹 Tozalash" : "🧹 Очистить")}
                    </button>
                  </div>
                  <form onSubmit={clearCatalog} className="space-y-1.5 pt-2 border-t border-rose-200 dark:border-rose-800">
                    <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">🗑️ {lang === "uz" ? "Barcha savdo va tovarlarni o'chirish:" : "Полная очистка базы:"}</div>
                    <input type="text" placeholder="DELETE ALL STORE DATA" value={clearConfirmText} onChange={(e) => setClearConfirmText(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-rose-300 rounded-lg px-2.5 py-1.5 text-xs font-mono" />
                    <div className="flex gap-1.5">
                      <input type="password" placeholder={lang === "uz" ? "Joriy parolingiz" : "Ваш пароль"} value={clearPassword} onChange={(e) => setClearPassword(e.target.value)} className="flex-1 bg-white dark:bg-slate-900 border border-rose-300 rounded-lg px-2.5 py-1.5 text-xs" />
                      <button type="submit" disabled={clearLoading} className="px-3 py-1.5 bg-rose-600 text-white rounded-lg font-bold disabled:opacity-50">{clearLoading ? "..." : (lang === "uz" ? "Tozalash" : "Очистить")}</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with Logout */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 flex items-center justify-between shrink-0">
          <button type="button" onClick={onLogout} className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5">
            <span>🚪</span>
            <span>{lang === "uz" ? "Chiqish" : "Выйти"}</span>
          </button>
          <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition">
            {t.closeModal || (lang === "uz" ? "Yopish" : "Закрыть")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- BILINGUAL CATEGORY, VOICE & FAST EXPIRY HELPERS -------------------
function formatCategoryName(rawName, lang = 'uz') {
  if (!rawName) return lang === 'ru' ? 'Без категории' : 'Kategoriyasiz';
  const parts = String(rawName).split('/').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return lang === 'ru' ? parts[1] : parts[0];
  }
  return parts[0] || String(rawName);
}

const CATEGORY_HINT_RULES = [
  { catKeys: ['sous', 'соус', 'консерв'], words: ['майонез', 'кетчуп', 'соус', 'горчиц', 'томат', 'горош', 'кукуруз', 'тушен', 'шпрот', 'консерв', 'уксус', 'приправ', 'ziravor', 'ketchup', 'mayonez', 'sous'] },
  { catKeys: ['gazli', 'газиров', 'энергет'], words: ['кола', 'cola', 'fanta', 'pepsi', 'sprite', 'энергет', 'flash', 'red bull', 'лимонад', 'мохито', 'минерал', 'gazli', 'chortoq', 'hydrolife', 'вода'] },
  { catKeys: ['sharbat', 'соки'], words: ['сок', 'нектар', 'морс', 'компот', 'dena', 'пико', 'sharbat', 'bliss', 'rich'] },
  { catKeys: ['sut ', 'молоч'], words: ['молоко', 'сут', 'sut', 'кефир', 'qatiq', 'катык', 'ряжен', 'сметан', 'творог', 'йогурт', 'yogurt', 'сыр', 'pishloq', 'брынз', 'сливк', 'сгущ', 'курт'] },
  { catKeys: ['tuxum', 'яйц', 'масло'], words: ['яйц', 'tuxum', 'тухум', 'сливочн', 'маргарин', 'подсолн', 'масло', 'yog\'', 'писта ёг', 'оливков'] },
  { catKeys: ['non ', 'хлеб'], words: ['хлеб', 'нон', 'non', 'бухан', 'батон', 'булоч', 'лаваш', 'патыр', 'багет', 'корж', 'сухар'] },
  { catKeys: ['go\'sht', 'мяс', 'колбас'], words: ['колбас', 'сосис', 'сард', 'ветчин', 'мяс', 'курин', 'филе', 'фарш', 'паштет', 'сервел', 'go\'sht', 'gosht', 'qazi'] },
  { catKeys: ['makaron', 'макарон', 'лапш'], words: ['макарон', 'спагет', 'вермиш', 'рожки', 'лапш', 'доширак', 'роллтон', 'хлопь', 'мюсли', 'тез тайёр'] },
  { catKeys: ['baqoliya', 'бакалея', 'круп'], words: ['рис', 'guruch', 'греч', 'мука', 'un', 'сахар', 'shakar', 'соль', 'tuz', 'перлов', 'овсян', 'геркул', 'фасол', 'горох', 'маш', 'чечевиц'] },
  { catKeys: ['shirin', 'сладост', 'шоколад'], words: ['шоколад', 'конфет', 'печень', 'вафл', 'мармел', 'зефир', 'пряник', 'сникерс', 'mars', 'twix', 'bounty', 'альпен', 'батончик', 'торт', 'пирож', 'shokolad', 'konfet'] },
  { catKeys: ['snek', 'снек', 'чипс'], words: ['чипс', 'lays', 'cheetos', 'doritos', 'сухарик', 'кириеш', 'хруст', 'семечк', 'pista', 'попкорн', 'снэк', 'снек', 'qurt'] },
  { catKeys: ['yong\'oq', 'орех', 'мёд'], words: ['орех', 'миндал', 'фундук', 'арахис', 'фисташ', 'изюм', 'кураг', 'черносл', 'финик', 'мед', 'мёд', 'asal', 'bodom', 'mayiz'] },
  { catKeys: ['meva', 'овощ'], words: ['картош', 'kartosh', 'лук', 'piyoz', 'пиёз', 'морков', 'sabzi', 'сабзи', 'помидор', 'огур', 'яблок', 'банан', 'апельс', 'лимон', 'капуст', 'зелен'] },
  { catKeys: ['muzlat', 'замороз'], words: ['пельмен', 'чучвар', 'chuchvara', 'варен', 'котлет', 'блинчик', 'морожен', 'muzqaymoq', 'замороз'] },
  { catKeys: ['choy', 'чай'], words: ['чай', 'choy', 'кофе', 'kofe', 'nescafe', 'jacobs', 'какао', 'цикор', 'greenfield', 'ahmad'] },
  { catKeys: ['bolalar', 'детск', 'подгуз'], words: ['памперс', 'pampers', 'huggies', 'подгуз', 'таглик', 'детск', 'малыш', 'пюре', 'смесь', 'каша дет'] },
  { catKeys: ['gigiena', 'гигиен', 'космет'], words: ['шампун', 'паста зуб', 'зубная', 'щетк', 'дезодор', 'крем', 'бритв', 'станок', 'проклад', 'тампон', 'гель для', 'уход'] },
  { catKeys: ['kimyo', 'хими'], words: ['мыло', 'sovun', 'порошок', 'fairy', 'ariel', 'tide', 'persil', 'domestos', 'белизн', 'чистящ', 'моющее', 'средств', 'кондиционер'] },
  { catKeys: ['qog\'oz', 'бумаж', 'хозтов'], words: ['бумага туал', 'туалетн', 'салфетк', 'полотенц', 'пакет', 'фольг', 'пленк', 'губк', 'перчат', 'батарей', 'спичк', 'свеч'] },
  { catKeys: ['hayvon', 'корм'], words: ['корм', 'whiskas', 'felix', 'kitekat', 'pedigree', 'кошек', 'собак'] },
  { catKeys: ['tamaki', 'табач'], words: ['сигарет', 'стик', 'табак', 'tamaki', 'sigaret', 'parliament', 'kent', 'winston', 'marlboro', 'rothmans', 'iqos', 'glo', 'зажигал'] },
];

function guessCategoryId(productName, categories) {
  const low = String(productName || '').trim().toLowerCase();
  const list = safeArray(categories);
  if (!low || list.length === 0) return '';
  for (const rule of CATEGORY_HINT_RULES) {
    if (rule.words.some((w) => low.includes(w))) {
      const found = list.find((c) => {
        const cn = (c.name || '').toLowerCase();
        return rule.catKeys.some((k) => cn.includes(k));
      });
      if (found) return String(found.id);
    }
  }
  return '';
}

function parseSpokenProductPhrase(raw) {
  let text = String(raw || '').trim();
  if (!text) return null;
  let salePrice = '';
  let stock = '';

  // Normalize spoken "14 тысяч / 14 минг / 14.5 тыс" -> "14000"
  let work = text.replace(/(\d+(?:[.,]\d+)?)\s*(тысяч[и]?|тыс\.?|ming|минг)/gi, (_, numStr) => {
    const val = Math.round(parseFloat(numStr.replace(',', '.')) * 1000);
    return ` __PRICE_${val}__ `;
  });

  // Explicit quantity like "10 штук / 10 dona / 5 пачек"
  work = work.replace(/(\d+(?:[.,]\d+)?)\s*(штук[и]?|шт\.?|dona|дона|упак(?:овок|овки|овка)?|пач(?:ек|ки|ка)?|quti|кути|блок(?:ов|а)?)/gi, (_, qStr) => {
    stock = qStr.replace(',', '.');
    return ' ';
  });

  const explicitPriceMatch = work.match(/__PRICE_(\d+)__/);
  if (explicitPriceMatch) {
    salePrice = explicitPriceMatch[1];
    work = work.replace(/__PRICE_\d+__/g, ' ');
  }

  // Fallback price / trailing stock from standalone numbers >= 500 or trailing small count
  if (!salePrice) {
    const tokens = work.split(/\s+/).filter(Boolean);
    const keepTokens = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const nextTok = (tokens[i + 1] || '').toLowerCase();
      const isWeightOrVolume = /^(г|гр|кг|мл|л|литр|литров|g|gr|kg|ml|l)\.?$/i.test(nextTok);
      if (/^\d{3,8}$/.test(tok) && !isWeightOrVolume && Number(tok) >= 500 && !salePrice) {
        salePrice = tok;
        continue;
      }
      if (salePrice && !stock && /^\d{1,3}$/.test(tok) && !isWeightOrVolume && Number(tok) > 0) {
        stock = tok;
        continue;
      }
      keepTokens.push(tok);
    }
    work = keepTokens.join(' ');
  }

  const cleanName = work.replace(/(сумм?|сўм|so'?m)/gi, ' ').replace(/\s+/g, ' ').trim();
  return { name: cleanName || text, salePrice, stock };
}

function FastExpiryInput({ value, onChange, lang = 'uz' }) {
  const isUz = lang === 'uz';
  const formatDisplay = (iso) => {
    if (!iso || iso.length < 10) return '';
    return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
  };
  const [draft, setDraft] = useState(() => formatDisplay(value));
  const hiddenDateRef = useRef(null);

  useEffect(() => {
    setDraft(formatDisplay(value));
  }, [value]);

  const toValidIso = (yyyy, mm, dd) => {
    const y = Number(yyyy), m = Number(mm), d = Number(dd);
    if (y < 2024 || y > 2040 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== m || dt.getUTCDate() !== d) return null;
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };

  const handleText = (raw) => {
    setDraft(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      onChange('');
      return;
    }
    const sepMatch = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (sepMatch) {
      const y = sepMatch[3].length === 2 ? `20${sepMatch[3]}` : sepMatch[3];
      const iso = toValidIso(y, sepMatch[2], sepMatch[1]);
      if (iso) { onChange(iso); return; }
    }
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 8) {
      const iso = toValidIso(digits.slice(4, 8), digits.slice(2, 4), digits.slice(0, 2));
      if (iso) { onChange(iso); return; }
    } else if (digits.length === 6) {
      const iso = toValidIso(`20${digits.slice(4, 6)}`, digits.slice(2, 4), digits.slice(0, 2));
      if (iso) { onChange(iso); return; }
    } else if (digits.length === 4) {
      const m = Number(digits.slice(0, 2));
      const y = 2000 + Number(digits.slice(2, 4));
      if (m >= 1 && m <= 12 && y >= 2025 && y <= 2040) {
        const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
        onChange(`${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`);
      }
    }
  };

  const applyPreset = (days, months) => {
    const now = new Date();
    if (months) now.setMonth(now.getMonth() + months);
    if (days) now.setDate(now.getDate() + days);
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    onChange(iso);
  };

  const presets = [
    { label: isUz ? '+7k' : '+7д', days: 7 },
    { label: isUz ? '+14k' : '+14д', days: 14 },
    { label: isUz ? '+1oy' : '+1м', months: 1 },
    { label: isUz ? '+3oy' : '+3м', months: 3 },
    { label: isUz ? '+6oy' : '+6м', months: 6 },
    { label: isUz ? '+1y' : '+1г', months: 12 },
    { label: isUz ? '+2y' : '+2г', months: 24 },
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1">
        <input
          type="text"
          inputMode="numeric"
          maxLength={10}
          value={draft}
          onChange={(e) => handleText(e.target.value)}
          placeholder={isUz ? '150526 (KKOOYY) / 0527' : '150526 (ДДММГГ) / 0527'}
          className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono"
        />
        <button
          type="button"
          onClick={() => hiddenDateRef.current?.showPicker ? hiddenDateRef.current.showPicker() : hiddenDateRef.current?.click()}
          className="px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs"
          title={isUz ? 'Kalendar' : 'Календарь'}
        >
          📅
        </button>
        {value && (
          <button
            type="button"
            onClick={() => { setDraft(''); onChange(''); }}
            className="px-2 py-1.5 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-bold"
            title={isUz ? 'Tozalash' : 'Убрать'}
          >
            ✕
          </button>
        )}
        <input
          ref={hiddenDateRef}
          type="date"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="sr-only"
          tabIndex={-1}
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p.days, p.months)}
            className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-400/30 hover:bg-indigo-500/25"
          >
            {p.label}
          </button>
        ))}
        {value && (
          <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 self-center ml-auto">
            ✓ {formatDisplay(value)}
          </span>
        )}
      </div>
    </div>
  );
}

// ------------------- REUSABLE UZBEKISTAN TAX & TOBACCO PRODUCT FIELDS -------------------
function TaxProductFields({
  token, lang = 'uz', ikpuCode, setIkpuCode,
  packageCode, setPackageCode,
  vatRate, setVatRate,
  isTobacco, setIsTobacco,
  requiresMarking, setRequiresMarking,
  markingGroup = 'NONE', setMarkingGroup,
  productName = ''
}) {
  const [searching, setSearching] = useState(false);
  const [hints, setHints] = useState([]);
  const [showTax, setShowTax] = useState(Boolean(ikpuCode || packageCode || isTobacco || requiresMarking || (markingGroup && markingGroup !== 'NONE') || Number(vatRate) > 0));

  const runMxikSearch = async () => {
    setSearching(true);
    try {
      const q = ikpuCode?.trim() || productName?.trim() || (isTobacco ? 'сигареты' : '');
      const res = await fetch(`${API_BASE}/tax/mxik-search?q=${encodeURIComponent(q)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const d = await res.json();
        setHints(safeArray(d.items));
      }
    } catch (e) {} finally {
      setSearching(false);
    }
  };

  return (
    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={Boolean(isTobacco)}
            onChange={(e) => {
              const checked = e.target.checked;
              setIsTobacco(checked);
              if (checked) {
                setRequiresMarking(true);
                if (setMarkingGroup) setMarkingGroup('TOBACCO');
                setShowTax(true);
              } else if (markingGroup === 'TOBACCO' && setMarkingGroup) {
                setMarkingGroup('NONE');
              }
            }}
            className="w-4 h-4 rounded text-amber-600"
          />
          <span>🚬 {lang === 'uz' ? "Tamaki / 18+ (DataMatrix)" : "Табак / 18+ (DataMatrix)"}</span>
        </label>
        <button type="button" onClick={() => setShowTax(!showTax)} className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
          🏛️ {lang === 'uz' ? "IKPU / Qadoq / QQS" : "ИКПУ / Упак. / НДС"} {showTax ? '▲' : '▼'}
        </button>
      </div>

      {showTax && (
        <div className="space-y-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700">
          <div className="flex gap-1.5 items-center">
            <input
              type="text"
              placeholder={lang === 'uz' ? "17 xonali IKPU (MXIK)" : "17-значный ИКПУ (MXIK)"}
              value={ikpuCode || ''}
              onChange={(e) => setIkpuCode(e.target.value.replace(/\D/g, '').slice(0, 17))}
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono"
            />
            <button type="button" disabled={searching} onClick={runMxikSearch} className="px-2.5 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-[11px]">
              {searching ? '...' : '🔍 IKPU'}
            </button>
            <select value={String(vatRate ?? 0)} onChange={(e) => setVatRate(Number(e.target.value))} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-[11px] font-bold">
              <option value="0">0% QQS</option>
              <option value="12">12% НДС</option>
              <option value="-1">Без НДС</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              placeholder={lang === 'uz' ? "Qadoq kodi (PackageCode)" : "Код упаковки (PackageCode)"}
              value={packageCode || ''}
              onChange={(e) => setPackageCode && setPackageCode(e.target.value.trim().slice(0, 32))}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-[11px] font-mono"
            />
            <select
              value={markingGroup || (isTobacco ? 'TOBACCO' : 'NONE')}
              onChange={(e) => {
                const mg = e.target.value;
                if (setMarkingGroup) setMarkingGroup(mg);
                if (mg === 'TOBACCO') {
                  setIsTobacco(true);
                  setRequiresMarking(true);
                } else if (mg !== 'NONE') {
                  setIsTobacco(false);
                  setRequiresMarking(true);
                } else {
                  setIsTobacco(false);
                }
              }}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-[11px] font-bold"
            >
              <option value="NONE">{lang === 'uz' ? "Markirovkasiz" : "Без маркировки"}</option>
              <option value="TOBACCO">🚬 {lang === 'uz' ? "Tamaki (18+)" : "Табак / стики"}</option>
              <option value="BEVERAGES">🥤 {lang === 'uz' ? "Suv va ichimliklar" : "Вода и напитки"}</option>
              <option value="BEER_ALCOHOL">🍺 {lang === 'uz' ? "Pivo / Alkogol" : "Пиво / Алкоголь"}</option>
              <option value="OTHER">🏷️ {lang === 'uz' ? "Boshqa markirovka" : "Прочее Asl Belgisi"}</option>
            </select>
          </div>
          <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={Boolean(requiresMarking)} onChange={(e) => setRequiresMarking(e.target.checked)} className="rounded text-indigo-600" />
            <span>🏷️ {lang === 'uz' ? "Majburiy markirovka (Asl Belgisi DataMatrix)" : "Обязательная маркировка (Asl Belgisi DataMatrix)"}</span>
          </label>
          {hints.length > 0 && (
            <div className="max-h-28 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {hints.map((h, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setIkpuCode(h.mxik);
                    if (setPackageCode && h.package_code) setPackageCode(h.package_code);
                    if (h.marking_group && h.marking_group !== 'NONE') {
                      setRequiresMarking(true);
                      if (setMarkingGroup) setMarkingGroup(h.marking_group);
                      setIsTobacco(h.marking_group === 'TOBACCO');
                    }
                    setHints([]);
                  }}
                  className="w-full text-left px-2 py-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-[10px] flex justify-between gap-2"
                >
                  <span className="truncate">{h.name}{h.package_code ? ` [${h.package_code}]` : ''}</span>
                  <span className="font-mono font-bold text-indigo-600 shrink-0">{h.mxik}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------- EDIT PRODUCT MODAL -------------------
function EditProductModal({ token, product, categories: propCategories, onClose, onSuccess, notify, t, lang: propLang }) {
  const lang = propLang || (typeof window !== "undefined" && window.pos_lang) || "uz";
  const [name, setName] = useState(product.name || "");
  const [barcode, setBarcode] = useState(product.barcode || "");
  const [categoryId, setCategoryId] = useState(product.category_id ? String(product.category_id) : "");
  const [categories, setCategories] = useState(propCategories || []);
  const [unit, setUnit] = useState(product.unit || "dona");
  const [purchasePrice, setPurchasePrice] = useState(String(product.purchase_price ?? ""));
  const [salePrice, setSalePrice] = useState(String(product.sale_price || ""));
  const [stockQuantity, setStockQuantity] = useState(String(product.stock_quantity ?? "0"));
  const [expiryDate, setExpiryDate] = useState(product.expiry_date || "");
  const [ikpuCode, setIkpuCode] = useState(product.ikpu_code || "");
  const [packageCode, setPackageCode] = useState(product.package_code || "");
  const [vatRate, setVatRate] = useState(Number(product.vat_rate ?? 0));
  const [isTobacco, setIsTobacco] = useState(Boolean(product.is_tobacco));
  const [requiresMarking, setRequiresMarking] = useState(Boolean(product.requires_marking));
  const [markingGroup, setMarkingGroup] = useState(product.marking_group || (product.is_tobacco ? "TOBACCO" : "NONE"));
  const [isQuick, setIsQuick] = useState(Boolean(product.is_quick));
  const [loading, setLoading] = useState(false);

  const pNum = Number(purchasePrice) || 0;
  const sNum = Number(salePrice) || 0;
  const marginPct = pNum > 0 && sNum > 0 ? Math.round(((sNum - pNum) / pNum) * 100) : 0;
  const applyMarkup = (pct) => {
    if (pNum > 0) setSalePrice(String(Math.round((pNum * (1 + pct / 100)) / 100) * 100));
  };

  useEffect(() => {
    if (!categories || categories.length === 0) {
      fetch(`${API_BASE}/products/categories/all`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
        .then(r => r.json())
        .then(data => {
          const list = Array.isArray(data) ? data : (data?.categories || data?.items || []);
          setCategories(list);
          if (list.length > 0 && !categoryId) setCategoryId(String(list[0].id));
        })
        .catch(() => {});
    }
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !salePrice) {
      notify(lang === "uz" ? "Nom va sotish narxini to'ldiring" : "Заполните название и цену продажи", "error");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        barcode: barcode.trim() || undefined,
        category_id: categoryId ? Number(categoryId) : null,
        unit: unit || "dona",
        purchase_price: purchasePrice !== "" ? Number(purchasePrice) : undefined,
        sale_price: Number(salePrice),
        stock_quantity: Number(stockQuantity) || 0,
        expiry_date: expiryDate.trim() || null,
        ikpu_code: ikpuCode.trim() || null,
        package_code: packageCode.trim() || null,
        vat_rate: Number(vatRate) || 0,
        is_tobacco: Boolean(isTobacco),
        requires_marking: Boolean(requiresMarking || isTobacco || (markingGroup && markingGroup !== "NONE")),
        marking_group: isTobacco ? "TOBACCO" : (markingGroup || "NONE"),
        is_quick: Boolean(isQuick)
      };
      const res = await fetch(`${API_BASE}/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || (lang === "uz" ? "Mahsulotni yangilashda xatolik" : "Ошибка обновления товара"));
      notify(lang === "uz" ? `Tovar yangilandi: ${name}` : `Товар обновлен: ${name}`);
      onSuccess(data);
      onClose();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-3 backdrop-blur-sm">
      <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-4 sm:p-5 shadow-2xl text-slate-800 dark:text-slate-100 modal-mobile-safe">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <h3 className="font-bold text-base flex items-center gap-2"><span>✏️</span><span>{lang === "uz" ? "Tovarni tahrirlash" : "Редактировать товар"}</span></h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg p-1">✕</button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Mahsulot nomi *" : "Наименование товара *"}</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-medium" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Shtrixkod" : "Штрихкод"}</label>
              <input type="text" value={barcode} onChange={(e) => setBarcode(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Kategoriya" : "Категория"}</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 font-medium">
                {safeArray(categories).map(c => <option key={c.id} value={c.id}>{formatCategoryName(c.name, lang)}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Kirim narx" : "Закуп"}</label>
              <input type="number" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Sotish narx *" : "Продажа *"}</label>
              <input type="number" required value={salePrice} onChange={(e) => setSalePrice(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-emerald-500 rounded-xl px-2.5 py-2 font-mono font-bold text-emerald-600" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Qoldiq" : "Остаток"}</label>
              <input type="number" step="any" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 font-mono font-bold" />
            </div>
          </div>

          {pNum > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1.5 rounded-xl">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                💰 {lang === "uz" ? "Foyda:" : "Маржа:"} {formatMoney(sNum - pNum)} ({marginPct}%)
              </span>
              <div className="flex gap-1">
                {[15, 20, 25, 30].map(pct => (
                  <button key={pct} type="button" onClick={() => applyMarkup(pct)} className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 font-bold text-[11px]">+{pct}%</button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Birlik" : "Ед. изм."}</label>
              <select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
                <option value="dona">dona (шт)</option>
                <option value="kg">kg (кг)</option>
                <option value="l">l (литр)</option>
                <option value="quti">quti (пачка)</option>
                <option value="metr">metr (метр)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">{lang === "uz" ? "Yaroqlilik muddati (tezkor):" : "Срок годности (быстро):"}</label>
              <FastExpiryInput value={expiryDate} onChange={setExpiryDate} lang={lang} />
            </div>
          </div>

          <TaxProductFields
            token={token}
            lang={lang}
            ikpuCode={ikpuCode}
            setIkpuCode={setIkpuCode}
            packageCode={packageCode}
            setPackageCode={setPackageCode}
            vatRate={vatRate}
            setVatRate={setVatRate}
            isTobacco={isTobacco}
            setIsTobacco={setIsTobacco}
            requiresMarking={requiresMarking}
            setRequiresMarking={setRequiresMarking}
            markingGroup={markingGroup}
            setMarkingGroup={setMarkingGroup}
            productName={name}
          />

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input type="checkbox" checked={isQuick} onChange={(e) => setIsQuick(e.target.checked)} className="rounded text-emerald-600" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">⚡ {lang === "uz" ? "Tezkor tovarlar panelida ko'rsatish" : "Показывать в быстрых товарах"}</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300">
            {t.cancelBtn || "Bekor qilish"}
          </button>
          <button type="submit" disabled={loading} className="flex-1 sm:flex-none px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50">
            {loading ? "..." : (lang === "uz" ? "Saqlash" : "Сохранить")}
          </button>
        </div>
      </form>
    </div>
  );
}

// ------------------- SUPPLIER RECONCILIATION MODAL -------------------
function SupplierReconciliationModal({ token, supplierId, onClose, notify, lang: propLang, t }) {
  const lang = propLang || (typeof window !== "undefined" && window.pos_lang) || "uz";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/suppliers/${supplierId}/reconciliation`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(res => { setData(res); setLoading(false); })
      .catch(() => { notify(lang === "uz" ? "Sverka yuklashda xatolik" : "Ошибка загрузки акта сверки", "error"); setLoading(false); });
  }, [supplierId]);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl p-5 shadow-2xl text-slate-800 dark:text-slate-100 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧾</span>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                {lang === "uz" ? "Ta'minotchi bilan hisob-kitob (Акт сверки)" : "Акт сверки расчётов с поставщиком"}
              </h3>
              <p className="text-xs text-slate-400">
                {data?.supplier?.name} {data?.supplier?.phone ? `• 📞 ${data.supplier.phone}` : ""}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg">✕</button>
        </div>

        {loading || !data ? (
          <div className="py-12 text-center text-xs text-slate-400">Yuklanmoqda...</div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* Summary cards */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">{lang === "uz" ? "Jami yetkazilgan" : "Всего отгружено"}</span>
                <span className="text-sm font-black text-slate-800 dark:text-slate-200 font-mono">{formatMoney(data.summary.total_invoiced)}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">{lang === "uz" ? "To'langan summa" : "Оплачено"}</span>
                <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">{formatMoney(data.summary.total_paid)}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">{lang === "uz" ? "Qarz qoldig'i" : "Остаток долга"}</span>
                <span className={`text-sm font-black font-mono ${data.summary.current_debt > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600"}`}>
                  {formatMoney(data.summary.current_debt)}
                </span>
              </div>
            </div>

            {/* Invoices list */}
            <div>
              <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 mb-2">
                📦 {lang === "uz" ? "Yuk xatlari (Fakturalar)" : "Накладные и оплаты"} ({data.invoices.length})
              </h4>
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {data.invoices.map((inv) => (
                  <div key={inv.id} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <div>
                      <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                        № {inv.invoice_number}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {inv.date ? inv.date.slice(0, 10) : ""}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{formatMoney(inv.total_amount)}</div>
                      <div className="text-[11px] text-emerald-600">To'landi: {formatMoney(inv.paid_amount)}</div>
                      {inv.debt_to_supplier > 0 && (
                        <div className="text-[11px] text-amber-600 font-bold">Qarz: {formatMoney(inv.debt_to_supplier)}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition"
          >
            {t.closeModal || "Yopish"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- DAY DETAILS MODAL (ACCOUNTING) -------------------
function DayDetailsModal({ token, dateStr, onClose, notify, lang: propLang, t }) {
  const lang = propLang || (typeof window !== "undefined" && window.pos_lang) || "uz";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/analytics/day-details?date_str=${dateStr}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(res => { setData(res); setLoading(false); })
      .catch(() => { notify(lang === "uz" ? "Kunlik hisobotni yuklashda xatolik" : "Ошибка загрузки отчета за день", "error"); setLoading(false); });
  }, [dateStr]);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl p-5 shadow-2xl text-slate-800 dark:text-slate-100 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📅</span>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                {lang === "uz" ? `${data?.date_label || dateStr} hisoboti` : `Отчет за ${data?.date_label || dateStr}`}
              </h3>
              <p className="text-xs text-slate-400">
                {lang === "uz" ? "Cheklar, tushum, tannarx va foyda" : "Выручка, себестоимость, чеки и прибыль"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg">✕</button>
        </div>

        {loading || !data ? (
          <div className="py-12 text-center text-xs text-slate-400">Yuklanmoqda...</div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">{lang === "uz" ? "Tushum (Выручка)" : "Выручка"}</span>
                <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">{formatMoney(data.revenue)}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">{lang === "uz" ? "Cheklar soni" : "Чеков"}</span>
                <span className="text-base font-extrabold text-slate-800 dark:text-slate-200 font-mono">{data.sales_count}</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">O'rtacha: {formatMoney(data.average_receipt)}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">{lang === "uz" ? "Tannarx (COGS)" : "Себестоимость"}</span>
                <span className="text-base font-extrabold text-slate-700 dark:text-slate-300 font-mono">{formatMoney(data.cogs)}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">{lang === "uz" ? "Sof foyda" : "Чистая прибыль"}</span>
                <span className={`text-base font-extrabold font-mono ${data.net_profit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                  {formatMoney(data.net_profit)}
                </span>
              </div>
            </div>

            {/* Sales breakdown */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                  🧾 {lang === "uz" ? "Kunning barcha cheklari" : "Список чеков за день"} ({data.sales.length})
                </h4>
              </div>
              {data.sales.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  {lang === "uz" ? "Ushbu kunda savdo bo'lmagan" : "В этот день продаж не было"}
                </div>
              ) : (
                <div className="space-y-2">
                  {data.sales.map((sale) => (
                    <div key={sale.id} className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <span>🧾 Chek #{sale.receipt_number || sale.id}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                            {sale.payment_method}
                          </span>
                        </div>
                        <div className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {formatMoney(sale.total_amount)}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sale.time ? sale.time.slice(0, 5) : ""} • {sale.cashier_name || "Kassir"}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                        {sale.items_summary || safeArray(sale.items).map(i => `${i.product_name} ×${i.quantity}`).join(', ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition"
          >
            {t.closeModal || "Yopish"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- MAIN APPLICATION ROOT -------------------
function App() {
  const [token, setToken] = useState(localStorage.getItem('pos_token') || null);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pos_user') || 'null');
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState('pos');
  const [notification, setNotification] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('pos_theme') || 'dark');
  const [lang, setLang] = useState(() => localStorage.getItem('pos_lang') || 'uz');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('pos_sound') !== 'false');

  const [networkModalOpen, setNetworkModalOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [currentShift, setCurrentShift] = useState(null);
  const [cashierSwitchOpen, setCashierSwitchOpen] = useState(false);
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [passwordChangeOpen, setPasswordChangeOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [canInstall, setCanInstall] = useState(false);

  const toastTimerRef = useRef(null);
  const lastVerifiedTokenRef = useRef(null);

  const loadShiftBadge = () => {
    if (!token) return;
    fetch(`${API_BASE}/pos/shift/current`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setCurrentShift(d); })
      .catch(() => {});
  };

  useEffect(() => {
    loadShiftBadge();
  }, [token]);

  useEffect(() => {
    if (!token || lastVerifiedTokenRef.current === token) return;
    let cancelled = false;
    fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (cancelled || !r.ok) return;
        lastVerifiedTokenRef.current = token;
        const me = await r.json();
        if (!cancelled && me?.username) {
          const freshUser = { id: me.id, username: me.username, full_name: me.full_name, role: me.role };
          setUser(freshUser);
          localStorage.setItem('pos_user', JSON.stringify(freshUser));
        }
        const refRes = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!cancelled && refRes.ok) {
          const refData = await refRes.json();
          if (refData?.access_token) {
            lastVerifiedTokenRef.current = refData.access_token;
            if (refData.access_token !== token) {
              setToken(refData.access_token);
              localStorage.setItem('pos_token', refData.access_token);
            }
          }
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const pingSession = () => {
      if (document.visibilityState === 'hidden') return;
      fetch(`${API_BASE}/auth/heartbeat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    };
    pingSession();
    const intervalId = setInterval(pingSession, 90000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') pingSession();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [token]);

  useEffect(() => {
    const handlePrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstall(true);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setCanInstall(false);
      notify(lang === 'uz' ? "Ilova smartfonga o'rnatildi!" : "Приложение установлено!");
    }
    setDeferredPrompt(null);
  };

  const t = TRANSLATIONS[lang] || TRANSLATIONS.uz;

  useEffect(() => {
    const root = document.documentElement;
    const meta = document.getElementById('meta-theme-color');
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
      if (meta) meta.setAttribute('content', '#EEF2FF');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
      if (meta) meta.setAttribute('content', '#0A0F24');
    }
    localStorage.setItem('pos_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('pos_lang', lang);
    if (typeof window !== 'undefined') window.pos_lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('pos_sound', soundEnabled ? 'true' : 'false');
  }, [soundEnabled]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const toggleLang = () => setLang((prev) => (prev === 'uz' ? 'ru' : 'uz'));
  const toggleSound = () => setSoundEnabled((prev) => !prev);

  const notify = (message, type = 'success') => {
    setNotification({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setNotification(null), 4000);
  };

  const handleLogin = (newToken, newUser) => {
    lastVerifiedTokenRef.current = newToken;
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('pos_token', newToken);
    localStorage.setItem('pos_user', JSON.stringify(newUser));
    notify(`${t.welcome}, ${newUser.full_name}!`);
  };

  const handleLogout = () => {
    const activeToken = token || localStorage.getItem('pos_token');
    if (activeToken) {
      fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` },
        keepalive: true
      }).catch(() => {});
    }
    lastVerifiedTokenRef.current = null;
    setToken(null);
    setUser(null);
    setCurrentShift(null);
    localStorage.removeItem('pos_token');
    localStorage.removeItem('pos_user');
    try { localStorage.removeItem('pos_active_cart'); } catch (e) {}
  };

  useEffect(() => {
    const onUnauthorized = () => {
      if (!localStorage.getItem('pos_token')) return;
      handleLogout();
      notify(
        lang === 'uz'
          ? 'Sessiya tugadi — tizimga qayta kiring'
          : 'Сессия истекла — войдите снова',
        'error'
      );
    };
    window.addEventListener('pos-unauthorized', onUnauthorized);
    return () => window.removeEventListener('pos-unauthorized', onUnauthorized);
  }, [lang]);

  const toastBanner = notification ? (
    <div
      className={`fixed top-3 right-3 left-3 sm:left-auto sm:min-w-[280px] sm:max-w-sm z-[80] px-4 py-3 rounded-2xl flex items-center gap-2.5 text-xs font-semibold ${
        notification.type === 'error' ? 'atelier-toast-error' : 'atelier-toast-ok'
      }`}
    >
      <span style={{ color: notification.type === 'error' ? '#FFFFFF' : (notification.type === 'warn' ? 'var(--warm-fg)' : 'var(--cta)') }} className="shrink-0">
        <Icon name={notification.type === 'error' ? 'alert' : 'check'} size={16} />
      </span>
      <span className="flex-1 leading-snug break-words">{notification.message}</span>
      <button
        type="button"
        onClick={() => setNotification(null)}
        className="w-6 h-6 rounded-full flex items-center justify-center opacity-80 hover:opacity-100 shrink-0"
        aria-label="Close"
      >
        <Icon name="close" size={13} />
      </button>
    </div>
  ) : null;

  if (!token || !user) {
    return (
      <>
        {toastBanner}
        <LoginScreen
          onLogin={handleLogin}
          notify={notify}
          t={t}
          theme={theme}
          toggleTheme={toggleTheme}
          lang={lang}
          toggleLang={toggleLang}
        />
      </>
    );
  }

  const isOwner = user.role === 'owner';
  const navTabs = [
    { id: 'pos', icon: 'pos', label: lang === 'uz' ? 'Kassa' : 'Касса' },
    { id: 'debts', icon: 'debts', label: lang === 'uz' ? 'Qarzlar' : 'Долги' },
    { id: 'catalog', icon: 'box', label: lang === 'uz' ? 'Tovarlar' : 'Товары' },
    ...(isOwner ? [
      { id: 'suppliers', icon: 'truck', label: lang === 'uz' ? 'Kirim' : 'Приход' },
      { id: 'analytics', icon: 'chart', label: lang === 'uz' ? 'Hisobot' : 'Отчёты' },
    ] : []),
  ];

  return (
    <div className="app-viewport atelier-app transition-colors duration-200">
      {/* Floating Opaque Toast Notification */}
      {toastBanner}

      {networkModalOpen && <NetworkQrModal onClose={() => setNetworkModalOpen(false)} t={t} />}
      {shiftModalOpen && (
        <CashShiftModal
          token={token}
          onClose={() => setShiftModalOpen(false)}
          notify={notify}
          lang={lang}
          onShiftChange={loadShiftBadge}
        />
      )}
      {cashierSwitchOpen && (
        <CashierSwitchModal
          token={token}
          currentUserId={user?.id || user?.username}
          isOwner={isOwner}
          onOpenFamilyModal={() => { setCashierSwitchOpen(false); setFamilyModalOpen(true); }}
          onClose={() => setCashierSwitchOpen(false)}
          onSwitch={(newToken, newUser) => {
            lastVerifiedTokenRef.current = newToken;
            setToken(newToken);
            setUser(newUser);
            localStorage.setItem('pos_token', newToken);
            localStorage.setItem('pos_user', JSON.stringify(newUser));
          }}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}
      {familyModalOpen && isOwner && (
        <FamilyManagementModal
          token={token}
          currentUser={user}
          lang={lang}
          notify={notify}
          onAuthUpdated={(newToken, updatedOwner) => {
            if (newToken) {
              lastVerifiedTokenRef.current = newToken;
              setToken(newToken);
              localStorage.setItem('pos_token', newToken);
            }
            if (updatedOwner) {
              setUser(updatedOwner);
              localStorage.setItem('pos_user', JSON.stringify(updatedOwner));
            }
          }}
          onClose={() => setFamilyModalOpen(false)}
        />
      )}
      {passwordChangeOpen && (
        <PasswordChangeModal
          token={token}
          lang={lang}
          notify={notify}
          onClose={() => setPasswordChangeOpen(false)}
          onChanged={handleLogout}
        />
      )}
      {settingsModalOpen && (
        <SettingsModal
          token={token}
          user={user}
          lang={lang}
          onLangChange={(newLang) => setLang(newLang)}
          theme={theme}
          onToggleTheme={(newTheme) => setTheme(newTheme)}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onOpenPasswordModal={() => setPasswordChangeOpen(true)}
          onOpenFamilyModal={() => setFamilyModalOpen(true)}
          onOpenPhoneModal={() => setNetworkModalOpen(true)}
          onLogout={handleLogout}
          onClose={() => setSettingsModalOpen(false)}
          notify={notify}
          t={t}
        />
      )}

      {/* Minimalist Tactile Top Bar */}
      <header className="shrink-0 z-40 atelier-header px-3 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl atelier-btn-primary flex items-center justify-center shrink-0">
              <Icon name="bag" size={16} />
            </div>
            <button
              type="button"
              onClick={() => setCashierSwitchOpen(true)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-full atelier-btn-soft flex items-center gap-1 min-w-0 max-w-[115px] sm:max-w-none"
              title={lang === 'uz' ? "Kassirni almashtirish" : "Смена кассира"}
            >
              <Icon name="user" size={13} />
              <span className="truncate">{user ? user.full_name.split(' ')[0] : 'Kassir'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShiftModalOpen(true)}
              style={{
                backgroundColor: currentShift?.is_open ? 'var(--accent-soft)' : 'var(--warm-bg)',
                color: currentShift?.is_open ? 'var(--accent-soft-fg)' : 'var(--warm-fg)',
                borderColor: 'var(--border-hair)'
              }}
              className="text-[11px] font-semibold px-2.5 py-1.5 rounded-full border flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              title={lang === 'uz' ? "Kassa smenasi va Z-hisobot" : "Кассовая смена"}
            >
              <span
                style={{ backgroundColor: currentShift?.is_open ? 'var(--cta)' : 'var(--warm-fg)' }}
                className="w-2 h-2 rounded-full shrink-0"
              />
              <span className="font-nums">
                {currentShift?.is_open
                  ? formatMoney(currentShift.shift?.expected_cash || 0)
                  : (lang === 'uz' ? 'Smena' : 'Смена +')}
              </span>
            </button>
          </div>

          {/* Desktop Tab Switcher */}
          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-2xl atelier-subtle">
            {navTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'atelier-btn-primary shadow-sm'
                    : 'atelier-text-muted hover:opacity-100'
                }`}
              >
                <Icon name={tab.icon} size={15} />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            {canInstall && !(typeof window !== 'undefined' && window.AndroidPOS) && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="px-2.5 h-8 rounded-full text-xs font-semibold atelier-btn-cta flex items-center gap-1"
                title={t.installAppBtn}
              >
                <Icon name="download" size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center"
              title={theme === 'dark' ? (lang === 'uz' ? "Kunduzgi mavzu" : "Дневная тема") : (lang === 'uz' ? "Tungi mavzu" : "Ночная тема")}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={15} />
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center"
              title={lang === 'uz' ? "Tovush signallari" : "Звук"}
            >
              <Icon name={soundEnabled ? 'soundOn' : 'soundOff'} size={15} />
            </button>
            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              className="px-3 h-8 rounded-full text-xs font-semibold atelier-btn-soft flex items-center gap-1.5"
              title={lang === "uz" ? "Sozlamalar" : "Настройки"}
            >
              <Icon name="settings" size={15} />
              <span className="hidden sm:inline">{lang === "uz" ? "Sozlash" : "Настройки"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area: Viewport-Locked Flex Shell */}
      <main className="app-main-content flex-1 min-h-0 flex flex-col overflow-hidden max-w-7xl w-full mx-auto p-2 sm:p-3">
        {activeTab === 'pos' && (
          <PosScreen
            token={token}
            notify={notify}
            isOwner={isOwner}
            t={t}
            lang={lang}
            setLang={setLang}
            toggleLang={toggleLang}
            currentShift={currentShift}
            onShiftChange={loadShiftBadge}
            onOpenShift={() => setShiftModalOpen(true)}
          />
        )}
        {activeTab === 'debts' && <DebtsScreen token={token} notify={notify} t={t} lang={lang} />}
        {activeTab === 'catalog' && <CatalogScreen token={token} notify={notify} isOwner={isOwner} t={t} lang={lang} />}
        {activeTab === 'suppliers' && isOwner && <OperationsHubScreen token={token} notify={notify} t={t} lang={lang} />}
        {activeTab === 'expenses' && isOwner && <OperationsHubScreen token={token} notify={notify} t={t} lang={lang} initialSection="expenses" />}
        {activeTab === 'analytics' && isOwner && <AnalyticsScreen token={token} notify={notify} t={t} lang={lang} onOpenFamilyModal={() => setFamilyModalOpen(true)} />}
      </main>

      {/* Clean Minimalist Bottom Navigation Bar */}
      <nav className="lg:hidden shrink-0 z-40 atelier-nav px-2 py-1.5">
        <div className="flex items-stretch justify-around gap-1">
          {navTabs.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-0 py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition ${
                  active
                    ? 'atelier-pill-active font-semibold'
                    : 'atelier-text-muted'
                }`}
              >
                <Icon name={tab.icon} size={18} />
                <span className="text-[11px] leading-tight truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

// ------------------- FAMILY ACCOUNT DEFAULTS (ZERO HARDCODED PINS) -------------------
const FAMILY_ROSTER_DEFAULTS = [
  { key: 'owner', role: 'owner', username: 'nasim', fullName: 'Nasim', labelRu: 'Насим (Владелец)', labelUz: "Nasim (Do'kon egasi)" },
  { key: 'akram', role: 'cashier', username: 'akram', fullName: 'Akram', labelRu: 'Дядя Акрам (Отец)', labelUz: 'Akram amaki (Otasi)' },
  { key: 'umida', role: 'cashier', username: 'umida', fullName: 'Umida', labelRu: 'Тётя Умида (Мать)', labelUz: 'Umida xola (Onasi)' },
  { key: 'madina', role: 'cashier', username: 'madina', fullName: 'Madina', labelRu: 'Мадина (Сестра)', labelUz: 'Madina (Singlisi)' },
  { key: 'eldor', role: 'cashier', username: 'eldor', fullName: 'Eldor', labelRu: 'Элдор (Племянник)', labelUz: 'Eldor (Jiyani)' },
];

const sanitizePin = (val) => String(val || '').replace(/\D/g, '').slice(0, 4);

// ------------------- LOGIN SCREEN -------------------
function LoginScreen({ onLogin, notify, t, theme, toggleTheme, lang, toggleLang }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupRows, setSetupRows] = useState(() =>
    FAMILY_ROSTER_DEFAULTS.map((r) => ({ ...r, pin: '' }))
  );
  const isUz = lang === 'uz';

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/auth/setup-status`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && d.needs_setup === true) setNeedsSetup(true);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const submit = async (u, p) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: (u || username).trim(), password: p || password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Avtorizatsiya xatosi / Ошибка авторизации');
      onLogin(data.access_token, {
        username: data.username,
        full_name: data.full_name,
        role: data.role
      });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitBootstrap = async (e) => {
    e.preventDefault();
    const ownerRow = setupRows[0];
    if (!/^\d{4}$/.test(ownerRow.pin)) {
      notify(isUz ? "Nasim uchun 4 ta raqamli PIN kiriting" : "Введите 4 цифры ПИН-кода для Насима", 'error');
      return;
    }
    const membersPayload = [];
    for (const row of setupRows.slice(1)) {
      if (row.pin && !/^\d{4}$/.test(row.pin)) {
        notify(isUz ? `${row.fullName} uchun 4 ta raqamli PIN kiriting` : `ПИН-код для ${row.fullName} должен состоять из 4 цифр`, 'error');
        return;
      }
      if (/^\d{4}$/.test(row.pin)) {
        membersPayload.push({
          username: row.username.trim().toLowerCase(),
          full_name: row.fullName.trim(),
          pin: row.pin,
          role: 'cashier'
        });
      }
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/bootstrap-owner`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: ownerRow.username.trim().toLowerCase(),
          full_name: ownerRow.fullName.trim(),
          pin: ownerRow.pin,
          members: membersPayload
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      onLogin(data.access_token, {
        username: data.username,
        full_name: data.full_name,
        role: data.role
      });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen atelier-app flex items-center justify-center p-4 transition-colors duration-200">
      <div className={`w-full ${needsSetup ? 'max-w-lg' : 'max-w-md'} atelier-card rounded-[32px] p-6 sm:p-8 transition-colors duration-200 max-h-[94dvh] overflow-y-auto`}>
        {/* Top Pill Controls */}
        <div className="flex justify-between items-center mb-5">
          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 rounded-full text-xs font-semibold atelier-btn-soft"
          >
            {isUz ? "O'zbekcha" : 'Русский'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="px-3 py-1.5 rounded-full text-xs font-semibold atelier-btn-soft flex items-center gap-1.5"
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} />
            <span>{theme === 'dark' ? (isUz ? 'Kun' : 'День') : (isUz ? 'Tun' : 'Ночь')}</span>
          </button>
        </div>

        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl atelier-btn-primary mx-auto mb-3 flex items-center justify-center shadow-sm">
            <Icon name="bag" size={26} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{t.loginTitle}</h1>
          <p className="text-xs sm:text-sm atelier-text-muted mt-1">
            {needsSetup
              ? (isUz ? "Birinchi ishga tushirish: Nasim va oila uchun 4 raqamli PIN" : "Первый запуск: задайте 4-значные ПИНы для Насима и семьи")
              : t.loginSubtitle}
          </p>
        </div>

        {needsSetup ? (
          <form onSubmit={submitBootstrap} className="space-y-2.5 text-xs">
            {setupRows.map((row, idx) => (
              <div key={row.key} className={`p-3 rounded-2xl border ${idx === 0 ? 'atelier-subtle border-indigo-400/50' : 'atelier-subtle atelier-border'} space-y-1.5`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{idx === 0 ? '👑 ' : '👤 '}{isUz ? row.labelUz : row.labelRu}</span>
                  <span className="text-[10px] font-mono atelier-text-muted">@{row.username}</span>
                </div>
                <div className="grid grid-cols-12 gap-1.5">
                  <input
                    type="text"
                    value={row.fullName}
                    onChange={(e) => setSetupRows((prev) => prev.map((it, i) => i === idx ? { ...it, fullName: e.target.value } : it))}
                    placeholder={isUz ? 'Ism' : 'Имя'}
                    className="col-span-5 atelier-input rounded-xl px-2.5 py-2 text-xs font-medium"
                    required={idx === 0}
                  />
                  <input
                    type="text"
                    value={row.username}
                    onChange={(e) => setSetupRows((prev) => prev.map((it, i) => i === idx ? { ...it, username: e.target.value.replace(/[^a-zA-Z0-9_.-]/g, '') } : it))}
                    placeholder="login"
                    className="col-span-3 atelier-input rounded-xl px-2 py-2 text-xs font-mono"
                    required={idx === 0}
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    pattern="\d{4}"
                    value={row.pin}
                    onChange={(e) => {
                      const val = sanitizePin(e.target.value);
                      setSetupRows((prev) => prev.map((it, i) => i === idx ? { ...it, pin: val } : it));
                    }}
                    placeholder={idx === 0 ? (isUz ? 'PIN *' : 'ПИН *') : (isUz ? '4 raqam' : '4 цифры')}
                    className="col-span-4 atelier-input rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-center tracking-widest"
                    required={idx === 0}
                  />
                </div>
              </div>
            ))}
            <button
              type="submit"
              disabled={loading}
              className="w-full atelier-btn-cta font-bold py-3.5 rounded-2xl shadow-sm touch-target text-sm mt-2"
            >
              {loading ? t.loggingIn : (isUz ? "Saqlash va kassaga kirish" : "Создать семью и войти")}
            </button>
            <button
              type="button"
              onClick={() => setNeedsSetup(false)}
              className="w-full py-1.5 text-[11px] atelier-text-muted hover:underline"
            >
              {isUz ? "Menda akkaunt bor → Oddiy kirish" : "Уже есть аккаунт → Обычный вход"}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold atelier-text-muted mb-1.5">
                {t.usernameLabel}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="nasim / akram / umida / madina / eldor"
                className="w-full atelier-input rounded-2xl px-4 py-3 text-sm font-medium"
                required
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold atelier-text-muted">
                  {isUz ? "PIN-kod (4 raqam) / Parol" : "ПИН-код (4 цифры) / Пароль"}
                </label>
              </div>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isUz ? "•••• (4 ta raqam)" : "•••• (4 цифры)"}
                className="w-full atelier-input rounded-2xl px-4 py-3 text-sm font-medium tracking-wider"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full atelier-btn-cta font-bold py-3.5 rounded-2xl shadow-sm touch-target text-sm mt-2"
            >
              {loading ? t.loggingIn : t.loginBtn}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ------------------- NETWORK QR / MOBILE ACCESS MODAL -------------------
function NetworkQrModal({ onClose, t }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/network-info')
      .then((res) => res.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
          <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <span>📲</span>
            <span>{t.mobileModalTitle}</span>
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg">
            ✕
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
          {t.mobileModalDesc}
        </p>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">{t.processing}</div>
        ) : data ? (
          <div className="text-center space-y-4">
            {/* SVG QR Code display */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 inline-block shadow-inner mx-auto max-w-[240px]">
              {data.svg_qr ? (
                <div
                  dangerouslySetInnerHTML={{ __html: data.svg_qr }}
                  className="w-48 h-48 mx-auto flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                />
              ) : (
                <img src="/qr.svg" alt="QR Code" className="w-48 h-48 mx-auto" />
              )}
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {t.mobileModalUrlLabel}
              </div>
              <a
                href={data.mobile_url}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 underline break-all bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 inline-block"
              >
                {data.mobile_url}
              </a>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-left text-[11px] text-amber-900 dark:text-amber-200">
              <span className="font-bold">💡 PWA Maslahat: </span>
              {t.mobileModalPwaHelp}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-rose-500">IP manzilni aniqlab bo'lmadi</div>
        )}

        <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={onClose}
            className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 rounded-xl text-xs transition"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- TELEGRAM TEST / ZREPORT CLEANED OUT (integrated into Analytics -> Telegram) -------------------


function PasswordChangeModal({ token, onClose, onChanged, notify, lang }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const isUz = lang === 'uz';

  const submit = async (event) => {
    event.preventDefault();
    if (!/^\d{4}$/.test(newPassword)) {
      notify(isUz ? 'Yangi PIN-kod aynan 4 ta raqamdan iborat bo‘lsin' : 'Новый ПИН-код должен состоять ровно из 4 цифр', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify(isUz ? 'PIN-kodlar mos kelmadi' : 'ПИН-коды не совпадают', 'error');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || (isUz ? 'PIN-kodni almashtirib bo‘lmadi' : 'Не удалось сменить ПИН-код'));
      }
      notify(isUz ? 'PIN-kod yangilandi. Yangi PIN bilan kiring.' : 'ПИН-код обновлён. Войдите с новым ПИНом.');
      onChanged();
      onClose();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 backdrop-blur-md">
      <form onSubmit={submit} className="w-full max-w-md atelier-modal rounded-[28px] p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b atelier-border">
          <h2 className="font-bold text-base">🔑 {isUz ? 'PIN-kodni almashtirish (4 raqam)' : 'Смена ПИН-кода (4 цифры)'}</h2>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center" aria-label={isUz ? 'Yopish' : 'Закрыть'}><Icon name="close" size={15} /></button>
        </div>
        <input autoComplete="current-password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder={isUz ? 'Joriy PIN / parol' : 'Текущий ПИН / пароль'} className="w-full atelier-input rounded-2xl p-3 text-sm" />
        <input autoComplete="new-password" type="password" inputMode="numeric" maxLength={4} pattern="\d{4}" required value={newPassword} onChange={(e) => setNewPassword(sanitizePin(e.target.value))} placeholder={isUz ? 'Yangi PIN (4 ta raqam)' : 'Новый ПИН (4 цифры)'} className="w-full atelier-input rounded-2xl p-3 text-center font-mono text-lg tracking-[0.4em]" />
        <input autoComplete="new-password" type="password" inputMode="numeric" maxLength={4} pattern="\d{4}" required value={confirmPassword} onChange={(e) => setConfirmPassword(sanitizePin(e.target.value))} placeholder={isUz ? 'Yangi PINni takrorlang' : 'Повторите 4 цифры'} className="w-full atelier-input rounded-2xl p-3 text-center font-mono text-lg tracking-[0.4em]" />
        <button type="submit" disabled={loading} className="w-full rounded-2xl atelier-btn-cta p-3 font-bold disabled:opacity-50">{loading ? (isUz ? 'Saqlanmoqda…' : 'Сохранение…') : (isUz ? 'Saqlash' : 'Сохранить ПИН')}</button>
      </form>
    </div>
  );
}

// ------------------- FAMILY / CASHIER SWITCH MODAL (4-DIGIT PIN PAD) -------------------
function CashierSwitchModal({ token, currentUserId, isOwner, onOpenFamilyModal, onClose, onSwitch, notify, t, lang }) {
  const [cashiers, setCashiers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCashier, setSelectedCashier] = useState(null);
  const [pin, setPin] = useState('');
  const [legacyMode, setLegacyMode] = useState(false);
  const submittingRef = useRef(false);
  const isUz = lang === 'uz';

  useEffect(() => {
    fetchCashiers();
  }, []);

  const fetchCashiers = async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/cashiers?include_owner=true`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) {
        setCashiers([]);
        return;
      }
      const data = await res.json();
      const list = safeArray(data);
      setCashiers(list);
      const other = list.find((c) => c.id !== currentUserId && c.username !== currentUserId);
      if (other) setSelectedCashier(other);
      else if (list.length > 0) setSelectedCashier(list[0]);
    } catch (e) {
      console.error(e);
      setCashiers([]);
    }
  };

  const performSwitch = async (member, secret) => {
    if (!member || !secret || submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/switch-member`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ cashier_id: member.id, password: secret })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || (isUz ? 'PIN-kod noto‘g‘ri' : 'Неверный ПИН-код'));
      onSwitch(data.access_token, {
        id: member.id,
        username: data.username,
        full_name: data.full_name,
        role: data.role
      });
      notify(isUz ? `Kassir o'zgartirildi: ${data.full_name}` : `Смена передана: ${data.full_name}`);
      onClose();
    } catch (err) {
      notify(err.message, 'error');
      setPin('');
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const tapDigit = (d) => {
    if (!selectedCashier || loading) return;
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      const next = prev + d;
      if (next.length === 4) {
        setTimeout(() => performSwitch(selectedCashier, next), 60);
      }
      return next;
    });
  };

  useEffect(() => {
    if (legacyMode || !selectedCashier) return;
    const onKey = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        tapDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [legacyMode, selectedCashier, loading]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2.5 sm:p-4 backdrop-blur-md">
      <div className="atelier-modal rounded-[28px] w-full max-w-md p-4 sm:p-5 modal-mobile-safe">
        <div className="flex items-center justify-between pb-3 border-b atelier-border mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">👨‍👩‍👧‍👦</span>
            <h3 className="font-bold text-base">
              {isUz ? 'Kassir / Oila a’zosini tanlang' : 'Кто за кассой?'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
          {/* Family / Staff horizontal or grid selector */}
          <div className="grid grid-cols-2 gap-1.5">
            {safeArray(cashiers).map((c) => {
              const isCurrent = (c.id === currentUserId || c.username === currentUserId);
              const isSelected = selectedCashier?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => { setSelectedCashier(c); setPin(''); }}
                  disabled={loading}
                  className={`p-2.5 rounded-2xl flex items-center gap-2 border text-left transition ${
                    isSelected
                      ? 'atelier-pill-active shadow-sm'
                      : 'atelier-subtle atelier-border hover:opacity-90'
                  }`}
                >
                  <span className="text-lg shrink-0">{c.role === 'owner' ? '👑' : '👤'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{c.full_name}</div>
                    <div className="text-[10px] opacity-80 truncate">
                      {isCurrent ? (isUz ? 'Hozir kassada' : 'Сейчас в кассе') : `@${c.username}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedCashier && !legacyMode && (
            <div className="atelier-subtle rounded-2xl p-3.5 space-y-3">
              <div className="text-center">
                <div className="text-xs font-semibold atelier-text-muted">
                  {isUz ? `${selectedCashier.full_name} uchun 4 raqamli PIN:` : `Введите 4 цифры ПИНа (${selectedCashier.full_name}):`}
                </div>
                <div className="flex justify-center gap-3 mt-2.5">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <div
                      key={dotIdx}
                      className={`w-4 h-4 rounded-full transition-all border ${
                        dotIdx < pin.length
                          ? 'bg-indigo-500 border-indigo-400 scale-110 shadow-sm shadow-indigo-500/50'
                          : 'border-slate-400/50 bg-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={loading}
                    onClick={() => tapDigit(digit)}
                    className="py-3 rounded-2xl atelier-card text-lg font-bold font-mono hover:opacity-90 active:scale-95 transition"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setPin('')}
                  className="py-3 rounded-2xl atelier-btn-soft text-xs font-bold active:scale-95 transition"
                >
                  C
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => tapDigit('0')}
                  className="py-3 rounded-2xl atelier-card text-lg font-bold font-mono hover:opacity-90 active:scale-95 transition"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setPin((prev) => prev.slice(0, -1))}
                  className="py-3 rounded-2xl atelier-btn-soft text-base font-bold active:scale-95 transition"
                >
                  ⌫
                </button>
              </div>
            </div>
          )}

          {selectedCashier && legacyMode && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                performSwitch(selectedCashier, pin);
              }}
              className="flex gap-2"
            >
              <input
                autoFocus
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder={isUz ? `${selectedCashier.full_name} paroli` : `Пароль (${selectedCashier.full_name})`}
                className="min-w-0 flex-1 atelier-input rounded-xl p-2.5 text-sm"
                required
              />
              <button type="submit" disabled={loading} className="rounded-xl atelier-btn-cta px-4 text-xs font-bold">
                {loading ? '…' : (isUz ? 'Kirish' : 'Войти')}
              </button>
            </form>
          )}
        </div>

        <div className="pt-2.5 mt-2 border-t atelier-border flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => { setLegacyMode(!legacyMode); setPin(''); }}
            className="text-[11px] atelier-text-muted hover:underline"
          >
            {legacyMode ? (isUz ? '4 raqamli PIN klaviatura' : 'Цифровая панель (4 цифры)') : (isUz ? 'Eski parol kiritish' : 'Длинный пароль?')}
          </button>
          {isOwner && onOpenFamilyModal && (
            <button
              type="button"
              onClick={onOpenFamilyModal}
              className="px-3 py-1.5 rounded-xl atelier-btn-primary text-[11px] font-bold"
            >
              {isUz ? 'Akkauntlar / PIN' : 'Управление аккаунтами'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------- OWNER ACCOUNT & PIN MANAGEMENT MODAL -------------------
function toSuggestedLogin(nameStr) {
  const cyr = {
    а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',
    н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'x',ц:'s',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'i',
    ь:'',э:'e',ю:'yu',я:'ya',ў:'o',қ:'q',ғ:'g',ҳ:'h'
  };
  return String(nameStr || '')
    .toLowerCase()
    .split('')
    .map((ch) => (cyr[ch] !== undefined ? cyr[ch] : ch))
    .join('')
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 24);
}

function FamilyManagementModal({ token, currentUser, lang, notify, onAuthUpdated, onClose }) {
  const isUz = lang === 'uz';
  const [modalTab, setModalTab] = useState('accounts'); // 'accounts' | 'family'
  const [family, setFamily] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingBatch, setSavingBatch] = useState(false);
  const [rosterRows, setRosterRows] = useState(() =>
    FAMILY_ROSTER_DEFAULTS.map((r) => ({ ...r, pin: '' }))
  );
  const [pinEdits, setPinEdits] = useState({});
  const [nameEdits, setNameEdits] = useState({});
  const [newCashier, setNewCashier] = useState({ username: '', full_name: '', pin: '', loginTouched: false });

  const loadFamily = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/family`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Error loading accounts');
      const list = safeArray(await res.json());
      setFamily(list);
      setRosterRows((prev) =>
        prev.map((row) => {
          const match =
            row.role === 'owner'
              ? list.find((u) => u.role === 'owner')
              : list.find((u) => u.username.toLowerCase() === row.username.toLowerCase());
          if (!match) return { ...row, exists: false };
          return {
            ...row,
            exists: true,
            username: match.username,
            fullName: match.full_name,
            pin: ''
          };
        })
      );
      const nMap = {};
      list.forEach((u) => { nMap[u.id] = u.full_name; });
      setNameEdits(nMap);
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadFamily(); }, []);

  const saveFamilyBatch = async (e) => {
    e.preventDefault();
    const ownerRow = rosterRows[0];
    if (ownerRow.pin && !/^\d{4}$/.test(ownerRow.pin)) {
      notify(isUz ? 'Nasim PIN-kodi 4 ta raqam bo‘lishi kerak' : 'ПИН Насима должен состоять ровно из 4 цифр', 'error');
      return;
    }
    const membersPayload = [];
    for (const row of rosterRows.slice(1)) {
      if (row.pin && !/^\d{4}$/.test(row.pin)) {
        notify(isUz ? `${row.fullName} PIN-kodi 4 ta raqam bo‘lishi kerak` : `ПИН для ${row.fullName} должен состоять из 4 цифр`, 'error');
        return;
      }
      if (/^\d{4}$/.test(row.pin)) {
        membersPayload.push({
          username: row.username.trim().toLowerCase(),
          full_name: row.fullName.trim(),
          pin: row.pin,
          role: 'cashier'
        });
      }
    }
    setSavingBatch(true);
    try {
      const payload = {
        owner_username: ownerRow.username.trim().toLowerCase(),
        owner_full_name: ownerRow.fullName.trim(),
        members: membersPayload
      };
      if (ownerRow.pin) payload.owner_pin = ownerRow.pin;
      const res = await fetch(`${API_BASE}/auth/family/batch-upsert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      if (d.access_token && onAuthUpdated) {
        onAuthUpdated(d.access_token, d.owner);
      }
      notify(
        isUz
          ? `Saqlandi: +${d.created} yangi, ${d.updated} yangilandi`
          : `Сохранено: создано ${d.created}, обновлено ${d.updated}`
      );
      loadFamily();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingBatch(false);
    }
  };

  const updateSingleMember = async (u, overrideActive) => {
    const newPinVal = pinEdits[u.id] || '';
    if (newPinVal && !/^\d{4}$/.test(newPinVal)) {
      notify(isUz ? 'PIN aynan 4 raqam bo‘lsin' : 'ПИН должен быть 4 цифры', 'error');
      return;
    }
    try {
      const body = { full_name: (nameEdits[u.id] || u.full_name).trim() };
      if (newPinVal) body.new_pin = newPinVal;
      if (typeof overrideActive === 'boolean') body.is_active = overrideActive;
      const res = await fetch(`${API_BASE}/auth/users/${u.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body)
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      setPinEdits((p) => ({ ...p, [u.id]: '' }));
      if (d.access_token && onAuthUpdated) {
        onAuthUpdated(d.access_token, {
          id: d.id,
          username: d.username,
          full_name: d.full_name,
          role: d.role
        });
      }
      notify(isUz ? `${d.full_name} yangilandi` : `${d.full_name} сохранён${newPinVal ? ' (ПИН обновлён)' : ''}`);
      loadFamily();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteMember = async (u) => {
    const msg = isUz
      ? `Rostdan ham "${u.full_name}" (@${u.username}) kassirini o'chirmoqchimisiz?`
      : `Удалить кассира "${u.full_name}" (@${u.username})? Он больше не сможет входить в кассу.`;
    if (!window.confirm(msg)) return;
    try {
      const res = await fetch(`${API_BASE}/auth/users/${u.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      notify(d.message || (isUz ? "Kassir o'chirildi" : "Кассир удалён"));
      loadFamily();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const createExtraCashier = async (e) => {
    e.preventDefault();
    if (!newCashier.username.trim() || newCashier.username.trim().length < 2) {
      notify(isUz ? 'Login kamida 2 belgidan iborat bo‘lsin' : 'Логин должен быть не короче 2 латинских символов', 'error');
      return;
    }
    if (!/^\d{4}$/.test(newCashier.pin)) {
      notify(isUz ? '4 raqamli PIN kiriting' : 'Введите 4 цифры ПИНа', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/auth/cashiers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          username: newCashier.username.trim().toLowerCase(),
          full_name: newCashier.full_name.trim(),
          password: newCashier.pin
        })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      setNewCashier({ username: '', full_name: '', pin: '', loginTouched: false });
      notify(isUz ? `Kassir qo‘shildi: ${d.full_name}` : `Кассир добавлен: ${d.full_name}`);
      loadFamily();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2.5 sm:p-4 backdrop-blur-md">
      <div className="atelier-modal rounded-[28px] w-full max-w-2xl p-4 sm:p-5 modal-mobile-safe">
        <div className="flex items-center justify-between pb-3 border-b atelier-border mb-3 shrink-0">
          <div>
            <h3 className="font-bold text-base">
              🔑 {isUz ? 'Akkauntlar va PIN-kodlar boshqaruvi' : 'Управление аккаунтами и паролями (ПИН)'}
            </h3>
            <p className="text-[11px] atelier-text-muted">
              {isUz ? "Kassir qo'shing, o'chiring yoki istalgan akkaunt PINini almashtiring" : 'Добавляйте и удаляйте кассиров, меняйте 4-значный ПИН любого аккаунта'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="flex gap-1.5 mb-3 shrink-0 atelier-subtle p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setModalTab('accounts')}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition ${modalTab === 'accounts' ? 'atelier-pill-active shadow-sm' : 'atelier-text-muted'}`}
          >
            👥 {isUz ? `Akkauntlar (${family.length})` : `Все аккаунты (${family.length})`}
          </button>
          <button
            type="button"
            onClick={() => setModalTab('family')}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition ${modalTab === 'family' ? 'atelier-pill-active shadow-sm' : 'atelier-text-muted'}`}
          >
            👨‍👩‍👧‍👦 {isUz ? 'Oila shabloni (5 kishi)' : 'Шаблон семьи (5 чел.)'}
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1 text-xs">
          {modalTab === 'accounts' && (
            <>
              {/* Add New Cashier Right at Top */}
              <form onSubmit={createExtraCashier} className="atelier-card rounded-2xl p-3.5 space-y-2">
                <div className="font-bold flex items-center justify-between">
                  <span>➕ {isUz ? 'Yangi kassir qo‘shish' : 'Добавить нового кассира'}</span>
                  <span className="text-[10px] atelier-text-muted">{isUz ? '4 raqamli PIN' : 'ПИН: 4 цифры'}</span>
                </div>
                <div className="grid grid-cols-12 gap-1.5">
                  <input
                    type="text"
                    placeholder={isUz ? 'Ism (masalan: Aziz) *' : 'Имя (напр: Азиз) *'}
                    value={newCashier.full_name}
                    onChange={(e) => {
                      const fname = e.target.value;
                      setNewCashier((p) => ({
                        ...p,
                        full_name: fname,
                        username: p.loginTouched ? p.username : toSuggestedLogin(fname)
                      }));
                    }}
                    className="col-span-5 atelier-input rounded-xl px-2.5 py-2 text-xs font-medium"
                    required
                  />
                  <input
                    type="text"
                    placeholder="login *"
                    value={newCashier.username}
                    onChange={(e) => setNewCashier((p) => ({
                      ...p,
                      loginTouched: true,
                      username: e.target.value.replace(/[^a-zA-Z0-9_.-]/g, '')
                    }))}
                    className="col-span-4 atelier-input rounded-xl px-2.5 py-2 text-xs font-mono"
                    required
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    pattern="\d{4}"
                    placeholder="PIN *"
                    value={newCashier.pin}
                    onChange={(e) => setNewCashier((p) => ({ ...p, pin: sanitizePin(e.target.value) }))}
                    className="col-span-3 atelier-input rounded-xl px-2 py-2 text-xs font-mono font-bold text-center tracking-widest"
                    required
                  />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl atelier-btn-cta font-bold">
                  {isUz ? "+ Kassirni qo'shish" : '+ Добавить кассира'}
                </button>
              </form>

              {/* All Accounts: Edit Name, Change PIN, Disable/Enable, Delete */}
              <div className="atelier-card rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{isUz ? '📋 Mavjud akkauntlar' : '📋 Аккаунты магазина'}</span>
                  <span className="text-[10px] atelier-text-muted">{isUz ? 'Ism va yangi 4 raqamli PIN' : 'Имя, новый ПИН или удаление'}</span>
                </div>
                {loading ? (
                  <div className="py-4 text-center atelier-text-muted">...</div>
                ) : (
                  <div className="space-y-2">
                    {safeArray(family).map((u) => (
                      <div key={u.id} className="p-2.5 rounded-2xl atelier-subtle space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${u.is_online_now ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400/50'}`} />
                            <span className="text-sm shrink-0">{u.role === 'owner' ? '👑' : '👤'}</span>
                            <span className="font-bold truncate">{u.full_name}</span>
                            <span className="text-[10px] font-mono atelier-text-muted shrink-0">@{u.username}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {u.role === 'owner' ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full atelier-pill-active font-bold">
                                {isUz ? 'Egasi' : 'Владелец'}
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateSingleMember(u, !u.is_active)}
                                  className={`px-2 py-1 rounded-xl text-[10px] font-bold ${u.is_active ? 'atelier-btn-soft' : 'bg-amber-500/20 text-amber-400'}`}
                                  title={isUz ? 'Kirishni vaqtincha yopish / ochish' : 'Временно отключить / включить'}
                                >
                                  {u.is_active ? (isUz ? 'Faol' : 'Активен') : (isUz ? 'Nofaol' : 'Отключён')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteMember(u)}
                                  className="px-2 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 font-bold flex items-center gap-1"
                                  title={isUz ? "Kassirni o'chirish" : "Удалить кассира"}
                                >
                                  <Icon name="trash" size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={nameEdits[u.id] ?? u.full_name}
                            onChange={(e) => setNameEdits((p) => ({ ...p, [u.id]: e.target.value }))}
                            placeholder={isUz ? 'Ism' : 'Имя'}
                            className="min-w-0 flex-1 atelier-input rounded-xl px-2.5 py-1.5 text-xs font-medium"
                          />
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            value={pinEdits[u.id] || ''}
                            onChange={(e) => setPinEdits((p) => ({ ...p, [u.id]: sanitizePin(e.target.value) }))}
                            placeholder={isUz ? 'Yangi PIN' : 'Новый ПИН'}
                            className="w-24 atelier-input rounded-xl px-2 py-1.5 text-xs font-mono font-bold text-center tracking-widest"
                          />
                          <button
                            type="button"
                            onClick={() => updateSingleMember(u)}
                            className="px-3 py-1.5 rounded-xl atelier-btn-primary font-bold shrink-0"
                          >
                            {isUz ? 'Saqlash' : 'Сохранить'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {modalTab === 'family' && (
            <form onSubmit={saveFamilyBatch} className="atelier-card rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold">{isUz ? '⚡ Tezkor oila sozlash' : '⚡ Быстрая настройка семьи'}</div>
                <span className="text-[10px] atelier-text-muted">
                  {isUz ? "Bo'sh qoldirsangiz eski PIN saqlanadi" : 'Оставьте ПИН пустым, чтобы не менять'}
                </span>
              </div>
              <div className="space-y-1.5">
                {rosterRows.map((row, idx) => (
                  <div key={row.key} className="p-2.5 rounded-2xl atelier-subtle space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{row.role === 'owner' ? '👑 ' : '👤 '}{isUz ? row.labelUz : row.labelRu}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full atelier-card font-semibold">
                        {row.exists ? (isUz ? '✅ Mavjud' : '✅ Создан') : (isUz ? '➕ Yangi' : '➕ Новый')}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-1.5">
                      <input
                        type="text"
                        value={row.fullName}
                        onChange={(e) => setRosterRows((prev) => prev.map((it, i) => i === idx ? { ...it, fullName: e.target.value } : it))}
                        placeholder={isUz ? 'Ism' : 'Имя'}
                        className="col-span-5 atelier-input rounded-xl px-2.5 py-1.5 text-xs font-medium"
                        required
                      />
                      <input
                        type="text"
                        value={row.username}
                        onChange={(e) => setRosterRows((prev) => prev.map((it, i) => i === idx ? { ...it, username: e.target.value.replace(/[^a-zA-Z0-9_.-]/g, '') } : it))}
                        placeholder="login"
                        disabled={row.exists && row.role !== 'owner'}
                        className="col-span-3 atelier-input rounded-xl px-2 py-1.5 text-xs font-mono disabled:opacity-60"
                        required
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={row.pin}
                        onChange={(e) => {
                          const val = sanitizePin(e.target.value);
                          setRosterRows((prev) => prev.map((it, i) => i === idx ? { ...it, pin: val } : it));
                        }}
                        placeholder={row.exists ? (isUz ? 'Yangi PIN' : 'Новый ПИН') : (isUz ? '4 raqam' : '4 цифры')}
                        className="col-span-4 atelier-input rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-center tracking-widest"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <button type="submit" disabled={savingBatch} className="w-full py-2.5 rounded-2xl atelier-btn-cta font-bold">
                {savingBatch ? '...' : (isUz ? 'Oila akkauntlari va PINlarni saqlash' : 'Сохранить семью и ПИН-коды')}
              </button>
            </form>
          )}
        </div>

        <div className="pt-3 mt-2 border-t atelier-border flex justify-end shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl atelier-btn-soft text-xs font-bold">
            {isUz ? 'Yopish' : 'Закрыть'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- CAMERA BARCODE SCANNER MODAL (MULTI-TIER SCANNER) ------------
function CameraScannerModal({ onScan, onClose, notify, t, lang }) {
  const [torchOn, setTorchOn] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [canZoom, setCanZoom] = useState(false);
  const [canTorch, setCanTorch] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const [engineType, setEngineType] = useState('initializing'); // 'hardware' | 'html5' | 'camera_error'
  const [manualBarcode, setManualBarcode] = useState('');
  const [showNumpad, setShowNumpad] = useState(false);
  const [photoProcessing, setPhotoProcessing] = useState(false);

  const videoRef = useRef(null);
  const html5QrRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const activeTrackRef = useRef(null);
  const animFrameRef = useRef(null);
  const isScannedRef = useRef(false);
  const fileInputRef = useRef(null);

  const triggerSuccess = (code) => {
    if (!code || isScannedRef.current) return;
    isScannedRef.current = true;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.value = 880;
      gain.gain.value = 0.3;
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch (e) {}
    if (navigator.vibrate) {
      try { navigator.vibrate([100, 50, 100]); } catch (e) {}
    }
    onScan(code.trim());
  };

  const inspectTrack = (track) => {
    activeTrackRef.current = track;
    if (track && track.getCapabilities) {
      try {
        const caps = track.getCapabilities();
        if (caps.torch) setCanTorch(true);
        if (caps.zoom) setCanZoom(true);
      } catch (e) {}
    }
  };

  useEffect(() => {
    isScannedRef.current = false;
    let isMounted = true;
    let nativeDetector = null;
    let html5Instance = null;

    const stopAllStreams = () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(tr => {
          try { tr.stop(); } catch (e) {}
        });
        mediaStreamRef.current = null;
      }
      if (html5Instance && html5Instance.isScanning) {
        try {
          html5Instance.stop().then(() => html5Instance.clear()).catch(() => {});
        } catch (e) {}
      }
    };

    const startScanner = async () => {
      // LEVEL 1: Check Native window.BarcodeDetector
      const hasBarcodeDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window;

      if (hasBarcodeDetector) {
        try {
          const desiredFormats = ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code', 'data_matrix'];
          let supported = desiredFormats;
          if (window.BarcodeDetector.getSupportedFormats) {
            try {
              const avail = await window.BarcodeDetector.getSupportedFormats();
              supported = desiredFormats.filter(f => avail.includes(f));
            } catch (e) {}
          }
          nativeDetector = new window.BarcodeDetector({ formats: supported.length ? supported : ['qr_code'] });

          let stream = null;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: {
                facingMode: { ideal: facingMode },
                width: { ideal: 1920, min: 1280 },
                height: { ideal: 1080, min: 720 },
                advanced: [{ focusMode: 'continuous' }]
              },
              audio: false
            });
          } catch (resErr) {
            try {
              stream = await navigator.mediaDevices.getUserMedia({
                video: {
                  facingMode: facingMode,
                  advanced: [{ focusMode: 'continuous' }]
                },
                audio: false
              });
            } catch (e2) {
              stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: facingMode },
                audio: false
              });
            }
          }

          if (!isMounted) {
            stream.getTracks().forEach(t => t.stop());
            return;
          }

          mediaStreamRef.current = stream;
          const track = stream.getVideoTracks()[0];
          inspectTrack(track);

          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
          }

          setEngineType('hardware');

          const detectLoop = async () => {
            if (!isMounted || isScannedRef.current) return;
            if (videoRef.current && videoRef.current.readyState >= 2) {
              try {
                const barcodes = await nativeDetector.detect(videoRef.current);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                  triggerSuccess(barcodes[0].rawValue);
                  return;
                }
              } catch (e) {}
            }
            animFrameRef.current = requestAnimationFrame(detectLoop);
          };
          detectLoop();
          return;
        } catch (err) {
          console.warn('Native BarcodeDetector init failed, falling back to Html5Qrcode:', err);
          stopAllStreams();
        }
      }

      // LEVEL 2: Html5Qrcode fallback
      try {
        if (window.Html5Qrcode) {
          const formats = window.Html5QrcodeSupportedFormats ? [
            window.Html5QrcodeSupportedFormats.EAN_13,
            window.Html5QrcodeSupportedFormats.EAN_8,
            window.Html5QrcodeSupportedFormats.CODE_128,
            window.Html5QrcodeSupportedFormats.CODE_39,
            window.Html5QrcodeSupportedFormats.UPC_A,
            window.Html5QrcodeSupportedFormats.UPC_E,
            window.Html5QrcodeSupportedFormats.QR_CODE,
            window.Html5QrcodeSupportedFormats.DATA_MATRIX
          ] : undefined;

          html5Instance = new window.Html5Qrcode('qr-reader', {
            formatsToSupport: formats,
            experimentalFeatures: {
              useBarCodeDetectorIfSupported: true
            },
            verbose: false
          });
          html5QrRef.current = html5Instance;

          const config = {
            fps: 15,
            qrbox: { width: 300, height: 140 },
            aspectRatio: 1.333333
          };

          try {
            await html5Instance.start(
              {
                facingMode: facingMode,
                width: { min: 1280, ideal: 1920 },
                height: { min: 720, ideal: 1080 },
                advanced: [{ focusMode: 'continuous' }]
              },
              config,
              (decodedText) => triggerSuccess(decodedText),
              () => {}
            );
          } catch (strictErr) {
            await html5Instance.start(
              { facingMode: facingMode },
              config,
              (decodedText) => triggerSuccess(decodedText),
              () => {}
            );
          }

          if (isMounted) {
            setEngineType('html5');
            const el = document.querySelector('#qr-reader video');
            if (el && el.srcObject) {
              const tr = el.srcObject.getVideoTracks()[0];
              inspectTrack(tr);
            }
          }
        }
      } catch (err) {
        console.error('Html5Qrcode start error:', err);
        if (isMounted) {
          setEngineType('camera_error');
          notify(lang === 'uz' ? "Kameraga ulanib bo'lmadi: " + err.message : 'Ошибка камеры: ' + err.message, 'error');
        }
      }
    };

    startScanner();

    return () => {
      isMounted = false;
      stopAllStreams();
    };
  }, [facingMode]);

  const toggleTorch = async () => {
    try {
      const next = !torchOn;
      if (activeTrackRef.current && activeTrackRef.current.applyConstraints) {
        await activeTrackRef.current.applyConstraints({ advanced: [{ torch: next }] });
        setTorchOn(next);
      } else if (html5QrRef.current && html5QrRef.current.applyVideoConstraints) {
        await html5QrRef.current.applyVideoConstraints({ advanced: [{ torch: next }] });
        setTorchOn(next);
      }
    } catch (e) {
      console.warn('Torch toggle error:', e);
    }
  };

  const toggleZoom = async () => {
    try {
      if (!activeTrackRef.current) return;
      const caps = activeTrackRef.current.getCapabilities ? activeTrackRef.current.getCapabilities() : {};
      if (!caps.zoom) return;
      const maxZ = Math.min(caps.zoom.max || 3, 3);
      const nextZ = zoomLevel >= maxZ ? 1 : Math.min(zoomLevel + 1, maxZ);
      await activeTrackRef.current.applyConstraints({ advanced: [{ zoom: nextZ }] });
      setZoomLevel(nextZ);
    } catch (e) {
      console.warn('Zoom error:', e);
    }
  };

  const flipCamera = () => {
    setTorchOn(false);
    setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setPhotoProcessing(true);

    try {
      // Step A: Native BarcodeDetector on image
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          const detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code', 'data_matrix']
          });
          const bitmap = await createImageBitmap(file);
          const results = await detector.detect(bitmap);
          if (results && results.length > 0 && results[0].rawValue) {
            triggerSuccess(results[0].rawValue);
            setPhotoProcessing(false);
            return;
          }
        } catch (e) {}
      }

      // Step B: Html5Qrcode.scanFile
      if (window.Html5Qrcode) {
        try {
          const tempScanner = html5QrRef.current || new window.Html5Qrcode('qr-reader-temp', { verbose: false });
          const text = await tempScanner.scanFile(file, false);
          if (text) {
            triggerSuccess(text);
            setPhotoProcessing(false);
            return;
          }
        } catch (e) {}
      }

      // Step C: Server-side zxing-cpp API (/api/v1/pos/scan-image)
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE}/pos/scan-image`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success && data.barcode) {
        triggerSuccess(data.barcode);
        setPhotoProcessing(false);
        return;
      }

      notify(
        lang === 'uz'
          ? "Shtrixkod rasmda aniqlanmadi. Iltimos yaqinroq va yorug'roq rasm oling yoki qo'lda kiriting."
          : "Штрихкод на фото не распознан. Сделайте фото ближе и четче или введите вручную.",
        'warn'
      );
    } catch (err) {
      console.error('Photo scan error:', err);
      notify(lang === 'uz' ? "Rasm skanerida xatolik" : "Ошибка обработки фото", 'error');
    } finally {
      setPhotoProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 backdrop-blur-md">
      <div className="bg-slate-900 border border-emerald-500/50 rounded-3xl w-full max-w-md p-4 text-white shadow-2xl relative overflow-hidden flex flex-col items-center max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">📷</span>
            <div>
              <div className="font-bold text-sm text-emerald-400">
                {lang === 'uz' ? 'Shtrixkod / DataMatrix (EAN-13 / QR)' : 'Сканер (EAN-13 / DataMatrix / QR)'}
              </div>
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${engineType === 'hardware' ? 'bg-emerald-400 animate-pulse' : engineType === 'html5' ? 'bg-blue-400' : 'bg-amber-400'}`}></span>
                {engineType === 'hardware'
                  ? (lang === 'uz' ? '⚡ Apparat tezlashuvi (Hardware AI)' : '⚡ Аппаратный AI сканер (60 FPS)')
                  : engineType === 'html5'
                  ? (lang === 'uz' ? '🎥 HD Video skaner' : '🎥 HD Видео сканер')
                  : (lang === 'uz' ? "Rasm yoki qo'lda kiritish" : 'Фото или ручной ввод')}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-white text-lg">✕</button>
        </div>

        {/* Viewfinder Camera Box */}
        <div className="relative w-full rounded-2xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center border border-slate-800">
          {/* Native BarcodeDetector Video Element */}
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover ${engineType === 'hardware' ? 'block' : 'hidden'}`}
          />
          {/* Html5Qrcode Reader Container */}
          <div
            id="qr-reader"
            className={`w-full h-full ${engineType !== 'hardware' ? 'block' : 'hidden'}`}
          />

          {/* Hidden helper for Html5Qrcode scanFile fallback */}
          <div id="qr-reader-temp" style={{ display: 'none' }} />

          {/* Target Reticle (Horizontal Barcode Viewfinder) */}
          <div className="absolute inset-x-8 inset-y-12 border-2 border-emerald-400/90 rounded-2xl pointer-events-none flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
            <div className="laser-line"></div>
            <div className="text-[10px] text-emerald-300 font-mono absolute bottom-2 bg-black/70 px-2 py-0.5 rounded backdrop-blur-sm">
              {lang === 'uz' ? "Shtrixkodni ramkaga to'g'rilang" : "Наведите штрихкод в рамку"}
            </div>
          </div>

          {/* Photo processing overlay */}
          {photoProcessing && (
            <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-2 backdrop-blur-sm z-20">
              <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs font-bold text-emerald-300">
                {lang === 'uz' ? "Rasm tahlil qilinmoqda..." : "Распознавание штрихкода с фото..."}
              </span>
            </div>
          )}
        </div>

        {/* Quick Camera Controls: Torch, Zoom, Flip */}
        <div className="w-full flex items-center justify-between gap-1.5 mt-2.5">
          <button
            type="button"
            onClick={toggleTorch}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold transition ${
              torchOn
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <span>🔦</span>
            <span>{torchOn ? (lang === 'uz' ? "O'chirish" : 'Выкл свет') : (lang === 'uz' ? 'Fonar' : 'Вспышка')}</span>
          </button>

          {canZoom && (
            <button
              type="button"
              onClick={toggleZoom}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
            >
              <span>🔍</span>
              <span>{zoomLevel}x Zoom</span>
            </button>
          )}

          <button
            type="button"
            onClick={flipCamera}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
          >
            <span>🔄</span>
            <span>{lang === 'uz' ? 'Kamera' : 'Камера'}</span>
          </button>
        </div>

        {/* LEVEL 3: 📸 High-Definition Photo Snapshot Button */}
        <div className="w-full mt-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handlePhotoUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            disabled={photoProcessing}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-2 px-3 rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 touch-target active:scale-[0.98]"
          >
            <span className="text-base">📸</span>
            <span>{lang === 'uz' ? "Shtrixkodni rasmga olish (100% aniqlik)" : "📸 Сделать фото штрихкода (100% четкость)"}</span>
          </button>
        </div>

        {/* LEVEL 4: Manual Barcode Input & Touch Numpad */}
        <div className="w-full mt-2.5 pt-2 border-t border-slate-800">
          <div className="flex gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualBarcode.trim()) {
                  e.preventDefault();
                  triggerSuccess(manualBarcode.trim());
                }
              }}
              placeholder={lang === 'uz' ? "Shtrixkod (raqamlarni yozing)..." : "Штрихкод вручную (цифры)..."}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={() => {
                if (manualBarcode.trim()) triggerSuccess(manualBarcode.trim());
              }}
              disabled={!manualBarcode.trim()}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold px-3 py-2 rounded-xl text-xs transition"
            >
              {lang === 'uz' ? "Kiritish" : "ОК"}
            </button>
            <button
              type="button"
              onClick={() => setShowNumpad(prev => !prev)}
              className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
                showNumpad
                  ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
              title="Numpad"
            >
              🔢
            </button>
          </div>

          {/* Quick Touch Numpad */}
          {showNumpad && (
            <div className="grid grid-cols-3 gap-1.5 mt-2 p-2 bg-slate-950/80 rounded-xl border border-slate-800 animate-fadeIn">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '00', '⌫'].map(btn => (
                <button
                  key={btn}
                  type="button"
                  onClick={() => {
                    if (btn === '⌫') setManualBarcode(prev => prev.slice(0, -1));
                    else setManualBarcode(prev => prev + btn);
                  }}
                  className="bg-slate-800 hover:bg-slate-700 active:bg-emerald-600 text-white font-bold font-mono py-2 rounded-lg text-sm transition touch-target"
                >
                  {btn}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------- CREATE / EDIT PRODUCT MODAL -------------------
function CreateProductModal({ token, initialBarcode = '', autoScanOnMount = false, onClose, onSuccess, notify, t, lang }) {
  const isUz = lang === 'uz';
  const [barcode, setBarcode] = useState(initialBarcode);
  const [noBarcode, setNoBarcode] = useState(false);

  const toggleNoBarcode = (enabled) => {
    setNoBarcode(enabled);
    if (enabled) {
      if (!barcode || barcode.startsWith('INT-')) {
        const randomCode = 'INT-' + Math.floor(100000 + Math.random() * 900000);
        setBarcode(randomCode);
      }
      setExistingProduct(null);
      setIsQuick(true);
    } else {
      if (barcode.startsWith('INT-')) setBarcode('');
    }
  };
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(() => {
    try { return localStorage.getItem('pos_last_category') || ''; } catch (e) { return ''; }
  });
  const [categories, setCategories] = useState([]);
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [unit, setUnit] = useState(() => {
    try { return localStorage.getItem('pos_last_unit') || 'dona'; } catch (e) { return 'dona'; }
  });
  const [purchasePrice, setPurchasePrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('1');
  const [expiryDate, setExpiryDate] = useState('');
  const [pinCatAndExpiry, setPinCatAndExpiry] = useState(false);
  const [existingProduct, setExistingProduct] = useState(null);
  const [quickStockLoading, setQuickStockLoading] = useState(false);
  const [ikpuCode, setIkpuCode] = useState('');
  const [packageCode, setPackageCode] = useState('');
  const [vatRate, setVatRate] = useState(0);
  const [isTobacco, setIsTobacco] = useState(false);
  const [requiresMarking, setRequiresMarking] = useState(false);
  const [markingGroup, setMarkingGroup] = useState('NONE');
  const [isQuick, setIsQuick] = useState(false);
  const [cameraActive, setCameraActive] = useState(Boolean(autoScanOnMount && !initialBarcode));
  const [voiceActive, setVoiceActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [addedCount, setAddedCount] = useState(0);

  const catManualRef = useRef(false);
  const nameInputRef = useRef(null);

  const pNum = Number(purchasePrice) || 0;
  const sNum = Number(salePrice) || 0;
  const marginPct = pNum > 0 && sNum > 0 ? Math.round(((sNum - pNum) / pNum) * 100) : 0;
  const applyMarkup = (pct) => {
    if (pNum > 0) setSalePrice(String(Math.round((pNum * (1 + pct / 100)) / 100) * 100));
  };

  useEffect(() => {
    fetchCategories();
    if (initialBarcode && !initialBarcode.startsWith('INT-')) {
      checkExistingBarcode(initialBarcode);
    }
  }, []);

  const fetchCategories = async () => {
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_BASE}/products/categories/all`, { headers });
      if (!res.ok) {
        setCategories([]);
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data?.categories || data?.items || []);
      setCategories(list);
      if (list.length > 0) {
        const savedCat = (() => { try { return localStorage.getItem('pos_last_category'); } catch (e) { return ''; } })();
        if (savedCat && list.some(c => String(c.id) === String(savedCat))) {
          setCategoryId(String(savedCat));
        } else if (!categoryId) {
          setCategoryId(list[0].id.toString());
        }
      }
    } catch (e) {
      console.error('Error fetching categories:', e);
      setCategories([]);
    }
  };

  const applyCategorySelection = (val) => {
    setCategoryId(val);
    const catObj = safeArray(categories).find((c) => String(c.id) === String(val));
    const catName = (catObj?.name || '').toLowerCase();
    if (catName.includes('tamaki') || catName.includes('табак')) {
      setIsTobacco(true);
      setRequiresMarking(true);
    }
  };

  const checkExistingBarcode = async (rawCode) => {
    const clean = String(rawCode || '').trim();
    if (!clean || clean.startsWith('INT-')) {
      setExistingProduct(null);
      return false;
    }
    try {
      const res = await fetch(`${API_BASE}/products/barcode/${encodeURIComponent(clean)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const prod = await res.json();
        setExistingProduct(prod);
        playAudioCue('add');
        return true;
      }
      setExistingProduct(null);
      return false;
    } catch (e) {
      setExistingProduct(null);
      return false;
    }
  };

  const adjustExistingStock = async (delta) => {
    if (!existingProduct || quickStockLoading) return;
    setQuickStockLoading(true);
    try {
      const res = await fetch(`${API_BASE}/products/${existingProduct.id}/quick-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ delta })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      setExistingProduct((p) => (p ? { ...p, stock_quantity: data.stock_quantity } : null));
      playAudioCue('success');
      notify(isUz ? `${data.name}: qoldiq ${data.stock_quantity} ${data.unit}` : `${data.name}: остаток ${data.stock_quantity} ${data.unit}`);
      onSuccess(data, { keepOpen: true });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setQuickStockLoading(false);
    }
  };

  const createQuickCategory = async () => {
    const clean = newCatName.trim();
    if (!clean) return;
    try {
      const res = await fetch(`${API_BASE}/products/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: clean })
      });
      const created = await res.json();
      if (!res.ok) throw new Error(created.detail || 'Xatolik');
      setCategories((prev) => (prev.some((c) => c.id === created.id) ? prev : [...prev, created]));
      catManualRef.current = true;
      setCategoryId(String(created.id));
      setNewCatName('');
      setAddingCat(false);
      notify(isUz ? `Kategoriya qo'shildi: ${clean}` : `Категория добавлена: ${clean}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleNameChange = (val) => {
    setName(val);
    if (!catManualRef.current && !pinCatAndExpiry) {
      const guessed = guessCategoryId(val, categories);
      if (guessed) applyCategorySelection(guessed);
    }
  };

  const startVoiceName = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      notify(isUz ? "Ovozli kiritish qo'llab-quvvatlanmaydi" : "Голосовой ввод не поддерживается", 'error');
      return;
    }
    try {
      const rec = new SpeechRecognition();
      rec.lang = isUz ? 'uz-UZ' : 'ru-RU';
      setVoiceActive(true);
      notify(isUz ? "Ayting: masalan «Koka Kola 1.5 14000 10 dona»" : "Диктуйте: напр. «Кока Кола 1.5 14000 10 шт»", 'info');
      rec.onresult = (e) => {
        setVoiceActive(false);
        const spoken = e.results[0][0].transcript;
        const parsed = parseSpokenProductPhrase(spoken);
        if (parsed) {
          setName(parsed.name);
          if (parsed.salePrice) setSalePrice(parsed.salePrice);
          if (parsed.stock) setStockQuantity(parsed.stock);
          if (!catManualRef.current && !pinCatAndExpiry) {
            const guessed = guessCategoryId(parsed.name, categories);
            if (guessed) applyCategorySelection(guessed);
          }
        }
      };
      rec.onerror = () => setVoiceActive(false);
      rec.onend = () => setVoiceActive(false);
      rec.start();
    } catch (e) {
      setVoiceActive(false);
    }
  };

  const saveProduct = async (scanNext = false) => {
    if (!barcode.trim() || !name.trim() || !salePrice) {
      notify(isUz ? "Shtrixkod, nom va sotish narxini to'ldiring" : "Заполните штрихкод, название и цену", 'error');
      return;
    }
    setLoading(true);
    try {
      try {
        if (categoryId) localStorage.setItem('pos_last_category', String(categoryId));
        if (unit) localStorage.setItem('pos_last_unit', unit);
      } catch (errStore) {}
      const pPrice = Number(purchasePrice) || 0;
      const res = await fetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          barcode: barcode.trim(),
          name: name.trim(),
          category_id: categoryId ? Number(categoryId) : null,
          unit: unit || 'dona',
          purchase_price: pPrice,
          sale_price: Number(salePrice),
          stock_quantity: Number(stockQuantity) || 0,
          expiry_date: expiryDate.trim() || null,
          ikpu_code: ikpuCode.trim() || null,
          package_code: packageCode.trim() || null,
          vat_rate: Number(vatRate) || 0,
          is_tobacco: Boolean(isTobacco),
          requires_marking: Boolean(requiresMarking || isTobacco || (markingGroup && markingGroup !== 'NONE')),
          marking_group: isTobacco ? 'TOBACCO' : (markingGroup || 'NONE'),
          is_quick: Boolean(isQuick)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Mahsulot yaratishda xatolik');
      playAudioCue('success');
      notify(isUz ? `Qo'shildi: ${name}` : `Добавлено: ${name}`);
      onSuccess(data, { keepOpen: scanNext });
      if (scanNext) {
        setAddedCount(prev => prev + 1);
        setBarcode('');
        setNoBarcode(false);
        setExistingProduct(null);
        setName('');
        setPurchasePrice('');
        setSalePrice('');
        setStockQuantity('1');
        if (!pinCatAndExpiry) {
          setExpiryDate('');
          catManualRef.current = false;
        }
        setIkpuCode('');
        setPackageCode('');
        setIsTobacco(false);
        setRequiresMarking(false);
        setMarkingGroup('NONE');
        setIsQuick(false);
        setCameraActive(true);
      } else {
        onClose();
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    saveProduct(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-3 backdrop-blur-sm">
      <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-4 sm:p-5 shadow-2xl text-slate-800 dark:text-slate-100 modal-mobile-safe">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">➕</span>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 leading-tight">
                {t.addProductTitle || "Yangi tovar qo'shish"}
              </h3>
              {addedCount > 0 && (
                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  ✅ +{addedCount} {isUz ? "ta qo'shildi" : "добавлено в этой серии"}
                </div>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg p-1">✕</button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1">
          {/* Barcode with Duplicate Guard & Camera Scan button */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                {t.colBarcode}
              </label>
              <button
                type="button"
                onClick={() => toggleNoBarcode(!noBarcode)}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border transition ${
                  noBarcode
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                📦 {isUz ? "Shtrixkodsiz (Ichki kod)" : "Без штрихкода"}
              </button>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="4607000000001"
                value={barcode}
                onChange={(e) => { setBarcode(e.target.value); if (existingProduct) setExistingProduct(null); }}
                onBlur={() => checkExistingBarcode(barcode)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && barcode.trim()) {
                    e.preventDefault();
                    checkExistingBarcode(barcode).then((found) => {
                      if (!found) nameInputRef.current?.focus();
                    });
                  }
                }}
                className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                required
              />
              <VoiceInputBtn onResult={(txt) => { const c = txt.replace(/\D/g, ''); setBarcode(c); checkExistingBarcode(c); }} lang={lang} title="Shtrixkod" />
              <button
                type="button"
                onClick={() => setCameraActive(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm"
              >
                <span>📷</span>
              </button>
            </div>
          </div>

          {/* Instant Duplicate Banner when another phone already scanned this item */}
          {existingProduct && (
            <div className="p-3 rounded-2xl bg-indigo-500/15 border border-indigo-400/50 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    ✅ {isUz ? 'Bu tovar bazada bor!' : 'Товар уже есть в базе!'}
                  </div>
                  <div className="font-bold text-sm mt-0.5">{existingProduct.name}</div>
                  <div className="text-[11px] font-mono opacity-80">
                    {formatMoney(existingProduct.sale_price)} • {isUz ? 'Qoldiq:' : 'Остаток:'} <strong>{existingProduct.stock_quantity} {existingProduct.unit}</strong>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[1, 5, 10].map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={quickStockLoading}
                    onClick={() => adjustExistingStock(d)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs disabled:opacity-50"
                  >
                    +{d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { setBarcode(''); setExistingProduct(null); setCameraActive(true); }}
                  className="ml-auto px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs"
                >
                  📷 {isUz ? 'Keyingisini skan' : 'След. скан'}
                </button>
              </div>
            </div>
          )}

          {/* Product Name with Smart Voice Search ("Name Price Qty") */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {t.productNameLabel || "Mahsulot nomi *"}
            </label>
            <div className="flex gap-2">
              <input
                ref={nameInputRef}
                type="text"
                placeholder={isUz ? "Koka Kola 1.5L (yoki mikrofon: nom narx soni)" : "Майонез Оливьез 350г (или 🎙️: название цена шт)"}
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                required
              />
              <button
                type="button"
                onClick={startVoiceName}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                  voiceActive ? 'bg-rose-600 text-white animate-pulse' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                }`}
                title={isUz ? 'Ovoz bilan nom, narx va sonini aytish' : 'Надиктовать: название, цену и количество'}
              >
                <span>🎙️</span>
              </button>
            </div>
          </div>

          {/* Sale Price (+ x000 button) & Optional Purchase Price */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{t.salePriceLabel || "Sotish narxi *"}</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="18000"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="min-w-0 flex-1 bg-slate-50 dark:bg-slate-800 border border-emerald-400 dark:border-emerald-600 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400"
                  required
                />
                <button
                  type="button"
                  onClick={() => {
                    const n = Number(salePrice);
                    if (n > 0 && n < 1000) setSalePrice(String(Math.round(n * 1000)));
                  }}
                  className="px-2 py-2 rounded-xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-mono font-bold text-[11px] shrink-0"
                  title="×1000"
                >
                  000
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isUz ? "Kirim narx (ixtiyoriy)" : "Закуп (необяз.)"}
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="0"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          {pNum > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1.5 rounded-xl text-xs">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">💰 {isUz ? "Foyda:" : "Маржа:"} {formatMoney(sNum - pNum)} ({marginPct}%)</span>
              <div className="flex gap-1">
                {[15, 20, 25, 30].map(pct => (
                  <button key={pct} type="button" onClick={() => applyMarkup(pct)} className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 font-bold text-[11px]">+{pct}%</button>
                ))}
              </div>
            </div>
          )}

          {/* Stock & Unit */}
          <div className="grid grid-cols-12 gap-2 items-start">
            <div className="col-span-7">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{t.stockQtyLabel || "Boshlang'ich qoldiq"}</label>
              <input type="number" step="any" inputMode="decimal" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold" />
              <div className="flex flex-wrap gap-1 mt-1">
                {[1, 5, 10, 20, 50].map(q => (
                  <button key={q} type="button" onClick={() => setStockQuantity(String(q))} className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border ${Number(stockQuantity) === q ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{q}</button>
                ))}
              </div>
            </div>
            <div className="col-span-5">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{t.unitLabel || "Birlik"}</label>
              <select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-medium">
                <option value="dona">dona (шт)</option>
                <option value="kg">kg (кг)</option>
                <option value="l">l (литр)</option>
                <option value="quti">quti (пачка)</option>
                <option value="metr">metr (метр)</option>
              </select>
            </div>
          </div>

          {/* Bilingual Category + Inline Add (+) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">{t.categoryLabel || "Kategoriya"}</label>
              <label className="flex items-center gap-1 cursor-pointer text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                <input type="checkbox" checked={pinCatAndExpiry} onChange={(e) => setPinCatAndExpiry(e.target.checked)} className="rounded text-indigo-600" />
                <span>📌 {isUz ? 'Kategoriya/muddatni saqlab qolish' : 'Закрепить категорию и срок'}</span>
              </label>
            </div>
            <div className="flex gap-1.5">
              <select
                value={categoryId}
                onChange={(e) => {
                  catManualRef.current = true;
                  applyCategorySelection(e.target.value);
                }}
                className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-medium"
              >
                {safeArray(categories).length === 0 ? (
                  <option value="">{isUz ? "Kategoriya yo'q" : "Без категории"}</option>
                ) : (
                  safeArray(categories).map((c) => (
                    <option key={c.id} value={c.id}>{formatCategoryName(c.name, lang)}</option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={() => setAddingCat(!addingCat)}
                className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold shrink-0"
                title={isUz ? "Yangi kategoriya qo'shish" : "Создать категорию"}
              >
                {addingCat ? '✕' : '+'}
              </button>
            </div>
            {addingCat && (
              <div className="flex gap-1.5 mt-1.5">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder={isUz ? "Yangi kategoriya nomi..." : "Название новой категории..."}
                  className="flex-1 bg-slate-50 dark:bg-slate-800 border border-indigo-400 rounded-xl px-2.5 py-1.5 text-xs"
                />
                <button type="button" onClick={createQuickCategory} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                  {isUz ? "Qo'shish" : "Создать"}
                </button>
              </div>
            )}
          </div>

          {/* Ultra-Fast Expiry Date (Preset chips + numeric DDMMYY / MMYY) */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {isUz ? "Yaroqlilik muddati (tezkor):" : "Срок годности (быстро без календаря):"}
            </label>
            <FastExpiryInput value={expiryDate} onChange={setExpiryDate} lang={lang} />
          </div>

          <TaxProductFields
            token={token}
            lang={lang}
            ikpuCode={ikpuCode}
            setIkpuCode={setIkpuCode}
            packageCode={packageCode}
            setPackageCode={setPackageCode}
            vatRate={vatRate}
            setVatRate={setVatRate}
            isTobacco={isTobacco}
            setIsTobacco={setIsTobacco}
            requiresMarking={requiresMarking}
            setRequiresMarking={setRequiresMarking}
            markingGroup={markingGroup}
            setMarkingGroup={setMarkingGroup}
            productName={name}
          />

          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200 pt-1">
            <input type="checkbox" checked={isQuick} onChange={(e) => setIsQuick(e.target.checked)} className="w-4 h-4 rounded text-emerald-600" />
            <span>⚡ {isUz ? "Tezkor tovar (Kassada 1-bosish)" : "Быстрый товар на кассе"}</span>
          </label>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex gap-1.5 shrink-0">
          <button type="button" onClick={onClose} className="px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {t.cancelBtn}
          </button>
          <button type="button" disabled={loading} onClick={() => saveProduct(true)} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 shadow transition">
            🔄 {isUz ? "Saqlash + Skan" : "Сохр. + Скан"}
          </button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 shadow transition">
            {loading ? t.saving : t.saveBtn}
          </button>
        </div>
      </form>

      {cameraActive && (
        <CameraScannerModal
          onScan={async (scanned) => {
            setBarcode(scanned);
            setCameraActive(false);
            const found = await checkExistingBarcode(scanned);
            if (found) {
              notify(isUz ? `Bazada bor: ${scanned}` : `Уже в базе: ${scanned}`, 'info');
            } else {
              notify((isUz ? "Shtrixkod o'qildi: " : "Штрихкод считан: ") + scanned);
              setTimeout(() => nameInputRef.current?.focus(), 80);
            }
          }}
          onClose={() => setCameraActive(false)}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}
    </div>
  );
}

// ------------------- VOICE DEBT RECORDING MODAL (HAQQIM.UZ) ----------------
function VoiceDebtModal({ token, onClose, onSuccess, notify, t, lang: initialLang }) {
  const [voiceLang, setVoiceLang] = useState(initialLang || 'ru');
  const [speechText, setSpeechText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [parsedData, setParsedData] = useState(null);
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef(null);

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      notify(voiceLang === 'uz' ? 'Brauzer mikrofon orqali tanishni qo‘llamaydi. Matn maydonidagi klaviatura mikrofonidan foydalaning.' : 'В этом браузере нет поддержки SpeechRecognition. Используйте микрофон на клавиатуре телефона.', 'info');
      return;
    }
    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
      playAudioCue('listen');
      const rec = new SpeechRecognition();
      rec.lang = voiceLang === 'uz' ? 'uz-UZ' : 'ru-RU';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 3;
      setIsListening(true);

      rec.onresult = (event) => {
        let interimText = '';
        let finalText = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            finalText += res[0].transcript;
          } else {
            interimText += res[0].transcript;
          }
        }
        const fullText = (finalText || interimText).trim();
        if (fullText) {
          setSpeechText(fullText);
        }
        if (finalText.trim()) {
          rec.stop();
          parseVoice(finalText.trim());
        }
      };

      rec.onerror = (event) => {
        setIsListening(false);
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          playAudioCue('error');
          notify(voiceLang === 'uz' ? 'Mikrofonni tekshiring yoki matnni klaviatura mikrofonida ayting.' : 'Проверьте микрофон или надиктуйте через микрофон клавиатуры.', 'warn');
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (e) {
      setIsListening(false);
    }
  };

  useEffect(() => {
    startListening();
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    };
  }, [voiceLang]);

  const parseVoice = async (textToParse) => {
    const text = textToParse || speechText;
    if (!text || !text.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/ai/parse-debt-voice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ speech_text: text, language: voiceLang })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || (voiceLang === 'uz' ? 'Matn tahlil qilinmadi' : 'Не удалось разобрать фразу'));
      setParsedData(data);
      if (data.amount > 0) {
        playAudioCue('success');
      }
    } catch (e) {
      notify(e.message || (voiceLang === 'uz' ? 'Matn tahlilida xatolik' : 'Ошибка разбора фразы'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!parsedData || !parsedData.debtor_name?.trim() || !(Number(parsedData.amount) > 0)) {
      notify(voiceLang === 'uz' ? 'Mijoz ismi va summani tekshiring' : 'Проверьте имя должника и сумму', 'error');
      return;
    }
    setLoading(true);
    try {
      let debtorId = parsedData.debtor_id;
      const isPayment = parsedData.transaction_type === 'DEBT_PAYMENT';
      if (isPayment && !debtorId) {
        throw new Error(voiceLang === 'uz' ? "To'lov uchun mavjud qarzdor topilmadi. Mijoz nomini aniqlashtiring." : 'Для оплаты не найден существующий должник. Уточните имя.');
      }

      if (!debtorId) {
        const createRes = await fetch(`${API_BASE}/debts/debtors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            full_name: parsedData.debtor_name,
            phone: parsedData.phone || null,
            due_date: parsedData.due_date || null,
            note: parsedData.note || 'Ovozli yozuv',
            initial_debt: Number(parsedData.amount)
          })
        });
        const created = await createRes.json();
        if (!createRes.ok) throw new Error(created.detail || (voiceLang === 'uz' ? 'Qarzni saqlab bo‘lmadi' : 'Не удалось сохранить долг'));
        debtorId = created.id;
      } else if (isPayment) {
        const payRes = await fetch(`${API_BASE}/debts/debtors/${debtorId}/pay`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amount: Number(parsedData.amount),
            due_date: parsedData.due_date || null,
            note: parsedData.note || 'Ovozli qarz to\'lovi'
          })
        });
        const paid = await payRes.json();
        if (!payRes.ok) throw new Error(paid.detail || (voiceLang === 'uz' ? 'To\'lovni saqlab bo‘lmadi' : 'Не удалось сохранить оплату'));
      } else {
        const addRes = await fetch(`${API_BASE}/debts/debtors/${debtorId}/add-debt`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amount: Number(parsedData.amount),
            due_date: parsedData.due_date || null,
            note: parsedData.note || 'Ovozli yozuv'
          })
        });
        const added = await addRes.json();
        if (!addRes.ok) throw new Error(added.detail || (voiceLang === 'uz' ? 'Qarzni saqlab bo‘lmadi' : 'Не удалось сохранить долг'));
      }
      playAudioCue('success');
      const successMsg = isPayment
        ? (voiceLang === 'uz' ? `Qarz to'landi: ${parsedData.debtor_name} (${formatMoney(parsedData.amount)})` : `Оплата принята: ${parsedData.debtor_name} (${formatMoney(parsedData.amount)})`)
        : (voiceLang === 'uz' ? `Qarz saqlandi: ${parsedData.debtor_name} (${formatMoney(parsedData.amount)})` : `Долг сохранен: ${parsedData.debtor_name} (${formatMoney(parsedData.amount)})`);
      notify(successMsg);
      speakAloud(successMsg, voiceLang);
      onSuccess();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-4 sm:p-6 shadow-2xl text-slate-800 dark:text-slate-100 max-h-[calc(100dvh-1.5rem)] flex flex-col">
        {/* Header with Language selector */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🎙️</span>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                {voiceLang === 'uz' ? 'Ovozli qarz yozish (Haqqim.uz)' : 'Голосовая запись в тетрадь долгов'}
              </h3>
              <p className="text-[10px] text-slate-500">
                {voiceLang === 'uz' ? 'Ism, summa, sabab va qaytarish muddati' : 'Имя, сумма, товар и срок возврата'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => setVoiceLang('ru')}
                className={`px-2 py-0.5 rounded-lg font-bold transition ${voiceLang === 'ru' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => setVoiceLang('uz')}
                className={`px-2 py-0.5 rounded-lg font-bold transition ${voiceLang === 'uz' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
              >
                UZ
              </button>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg p-1">✕</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {/* Pulsing Mic Control Card */}
          <div className="text-center p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div className="relative inline-block mb-2">
              {isListening && (
                <div className="absolute -inset-3 bg-emerald-500/30 rounded-full animate-ping pointer-events-none"></div>
              )}
              <button
                type="button"
                onClick={startListening}
                className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl transition mx-auto shadow-lg touch-target ${
                  isListening
                    ? 'bg-gradient-to-tr from-emerald-600 to-teal-400 text-white scale-105 shadow-emerald-500/40 animate-pulse'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                }`}
              >
                🎙️
              </button>
            </div>
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {isListening
                ? (voiceLang === 'uz' ? 'Eshitilmoqda... gapiring' : 'Слушаю... говорите фразу')
                : (voiceLang === 'uz' ? 'Mikrofonni bosib gapiring' : 'Нажмите на микрофон и говорите')}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {voiceLang === 'uz'
                ? '«Alisher 50 ming nonga, dushanbagacha» yoki «Baxodir 120 000»'
                : '«Алишер 50 тысяч на хлеб, до пятницы» или «Запиши на Баходира 120 000»'}
            </div>
          </div>

          {/* Speech Textarea with manual edit */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {voiceLang === 'uz' ? 'Tanishilgan matn (tekshirish va tahrirlash):' : 'Распознанный текст (можно редактировать):'}
            </label>
            <div className="relative">
              <textarea
                rows={2}
                value={speechText}
                onChange={(e) => { setSpeechText(e.target.value); }}
                placeholder={voiceLang === 'uz' ? 'Masalan: Alisher 50 ming nonga, juma beradi' : 'Например: Алишер 50 тысяч на хлеб, вернет в пятницу'}
                className="w-full resize-none bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => parseVoice(speechText)}
                disabled={!speechText.trim() || loading}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 disabled:opacity-40 transition"
              >
                {loading ? '...' : (voiceLang === 'uz' ? '⚡ Matnni tahlil qilish' : '⚡ Разобрать фразу')}
              </button>
            </div>
          </div>

          {/* Parsed Result Card */}
          {parsedData && (
            <div className={`p-3.5 border rounded-2xl space-y-2.5 ${
              parsedData.transaction_type === 'DEBT_PAYMENT'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
            }`}>
              <div className="text-xs font-bold flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setParsedData(prev => ({ ...prev, transaction_type: 'DEBT_INCREASE' }))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      parsedData.transaction_type !== 'DEBT_PAYMENT'
                        ? 'bg-amber-500 text-white shadow'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    ➕ {voiceLang === 'uz' ? 'Qarz oldi (+)' : 'Взял в долг (+)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setParsedData(prev => ({ ...prev, transaction_type: 'DEBT_PAYMENT' }))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      parsedData.transaction_type === 'DEBT_PAYMENT'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    ✅ {voiceLang === 'uz' ? "To'ladi (-)" : 'Вернул (-)'}
                  </button>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  parsedData.is_new_debtor
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                    : 'bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:text-emerald-200'
                }`}>
                  {parsedData.is_new_debtor
                    ? (voiceLang === 'uz' ? 'Yangi mijoz' : 'Новый клиент')
                    : (voiceLang === 'uz' ? 'Mavjud mijoz' : 'В базе')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-0.5">
                    {voiceLang === 'uz' ? 'Mijoz F.I.Sh. *' : 'Имя должника *'}
                  </label>
                  <input
                    type="text"
                    value={parsedData.debtor_name || ''}
                    onChange={(e) => setParsedData(prev => ({ ...prev, debtor_name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-0.5">
                    {voiceLang === 'uz' ? 'Summa (so‘m) *' : 'Сумма (сум) *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={parsedData.amount || ''}
                    onChange={(e) => setParsedData(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-black font-mono text-emerald-600 dark:text-emerald-400 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-0.5">
                    {voiceLang === 'uz' ? 'Telefon:' : 'Телефон:'}
                  </label>
                  <input
                    type="text"
                    value={parsedData.phone || ''}
                    onChange={(e) => setParsedData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+998 90 ..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-700 dark:text-slate-300 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-0.5">
                    {voiceLang === 'uz' ? 'Qaytarish muddati:' : 'Срок возврата:'}
                  </label>
                  <input
                    type="text"
                    value={parsedData.due_date_label || parsedData.due_date || ''}
                    onChange={(e) => setParsedData(prev => ({ ...prev, due_date_label: e.target.value, due_date: e.target.value }))}
                    placeholder={voiceLang === 'uz' ? 'Ko‘rsatilmagan' : 'Не указан'}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-0.5">
                    {voiceLang === 'uz' ? 'Izoh:' : 'Примечание:'}
                  </label>
                  <input
                    type="text"
                    value={parsedData.note || ''}
                    onChange={(e) => setParsedData(prev => ({ ...prev, note: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-700 dark:text-slate-300 text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition touch-target"
          >
            {t.cancelBtn || 'Bekor qilish'}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!parsedData || !(Number(parsedData.amount) > 0) || loading}
            className="flex-1 py-3 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 disabled:opacity-40 transition touch-target flex items-center justify-center gap-1.5"
          >
            <span>💾</span>
            <span>{loading ? t.saving : (voiceLang === 'uz' ? 'Qarzni saqlash' : 'Сохранить долг')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- PAPER DEBT NOTEBOOK OCR MODAL ------------------------
async function enhanceOcrPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(2, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = 0.299 * pixels.data[i] + 0.587 * pixels.data[i + 1] + 0.114 * pixels.data[i + 2];
    const contrasted = Math.max(0, Math.min(255, (gray - 128) * 1.35 + 128));
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = contrasted;
  }
  context.putImageData(pixels, 0, 0);
  const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Image conversion failed')), 'image/jpeg', 0.92));
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '-enhanced.jpg', { type: 'image/jpeg' });
}

async function recognizeOcrPhoto(file) {
  if (!window.Tesseract) throw new Error('OCR library is not available');
  const worker = await window.Tesseract.createWorker('eng+rus');
  try {
    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    const original = await worker.recognize(file);
    const enhancedFile = await enhanceOcrPhoto(file);
    const enhanced = await worker.recognize(enhancedFile);
    const best = (enhanced.data.confidence || 0) >= (original.data.confidence || 0) ? enhanced : original;
    return { text: best.data.text || '', confidence: Math.round(best.data.confidence || 0) };
  } finally {
    await worker.terminate();
  }
}

function OcrDebtNotebookModal({ token, onClose, onSuccess, notify, t, lang }) {
  const [ocrText, setOcrText] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    try {
      const result = await recognizeOcrPhoto(file);
      setOcrText(result.text);
      await parseText(result.text);
    } catch (err) {
      console.error(err);
      notify("Rasm matnini o'qishda xatolik", 'error');
    } finally {
      setLoading(false);
    }
  };

  const parseText = async (text) => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/ai/parse-debt-ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ raw_text: text })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || (lang === 'uz' ? 'Matnni ajratib bo‘lmadi' : 'Не удалось разобрать текст'));
      setParsedRows(data.items || []);
      if (!data.items?.length) notify(lang === 'uz' ? 'Qatorlar topilmadi. Matnni qo‘lda tuzatib, qayta tahlil qiling.' : 'Строки не найдены. Исправьте распознанный текст и разберите его снова.', 'warn');
    } catch (err) {
      notify(err.message || (lang === 'uz' ? 'Matnni tahlil qilishda xatolik' : 'Ошибка анализа текста'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateRow = (idx, field, val) => {
    setParsedRows(prev => {
      const copy = [...prev];
      copy[idx][field] = field === 'amount' ? Number(val) : val;
      if (field === 'debtor_name') copy[idx].matched_debtor_id = null;
      return copy;
    });
  };

  const removeRow = (idx) => {
    setParsedRows(prev => prev.filter((_, i) => i !== idx));
  };

  const handleImportAll = async () => {
    if (parsedRows.length === 0) return;
    setLoading(true);
    try {
      if (parsedRows.some(row => !row.debtor_name?.trim() || !(Number(row.amount) > 0))) {
        throw new Error(lang === 'uz' ? 'Har bir qatorda mijoz va musbat summa bo‘lishi kerak' : 'В каждой строке укажите должника и сумму больше нуля');
      }
      const res = await fetch(`${API_BASE}/debts/import-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ items: parsedRows.map(row => ({ debtor_id: row.matched_debtor_id || null, debtor_name: row.debtor_name.trim(), amount: Number(row.amount), note: row.note || null, due_date: row.due_date || null })) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || (lang === 'uz' ? 'Import xatosi' : 'Ошибка импорта'));
      notify(lang === 'uz' ? `${data.imported_rows} qator saqlandi` : `Сохранено строк: ${data.imported_rows}`);
      onSuccess();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl p-5 shadow-2xl text-slate-800 dark:text-slate-100 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📸</span>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              {lang === 'uz' ? "Qog'oz daftardan rasm olish (OCR)" : 'Фото-сканер тетради долгов'}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg">✕</button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-3">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            ref={fileInputRef}
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow transition"
          >
            <span>📷</span>
            <span>{lang === 'uz' ? 'Kameradan rasmga olish / Yuklash' : 'Сделать фото / Загрузить'}</span>
          </button>
          {loading && <span className="text-xs text-emerald-600 font-semibold animate-pulse">{t.processing}</span>}
        </div>

        {ocrText && (
          <div className="mb-3 space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {lang === 'uz' ? 'Tanilgan matn — tekshiring va xohlasangiz tuzating:' : 'Распознанный текст — проверьте и при необходимости исправьте:'}
            </label>
            <textarea rows={3} value={ocrText} onChange={(e) => setOcrText(e.target.value)} className="w-full resize-y bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2 text-xs leading-relaxed" />
            <button type="button" onClick={() => parseText(ocrText)} disabled={loading} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold disabled:opacity-50">
              {lang === 'uz' ? 'Matnni qayta ajratish' : 'Повторно разобрать текст'}
            </button>
            <p className="text-[11px] text-amber-700 dark:text-amber-300">{lang === 'uz' ? 'Daftardagi yozuvni OCR xato o‘qishi mumkin. Saqlashdan oldin har bir ism va summani tekshiring.' : 'Распознавание рукописного текста может ошибаться. Перед сохранением проверьте каждое имя и сумму.'}</p>
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2 mb-3 pr-1 min-h-0">
          {parsedRows.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6">
              {lang === 'uz' ? "Daftar sahifasini yorug‘ joyda, to‘g‘ri burchakdan suratga oling. OCR matnni ajratadi, saqlashdan oldin natijalarni tekshiring." : 'Сфотографируйте страницу при хорошем освещении и прямо сверху. OCR разберёт строки, а перед сохранением вы сможете проверить результат.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                  <th className="py-2">{lang === 'uz' ? 'Mijoz ismi' : 'Имя покупателя'}</th>
                  <th className="py-2">{lang === 'uz' ? "Summa (so'm)" : 'Сумма (сум)'}</th>
                  <th className="py-2">{lang === 'uz' ? 'Izoh' : 'Примечание'}</th>
                  <th className="py-2 text-right">{lang === 'uz' ? "O'chirish" : 'Удалить'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {safeArray(parsedRows).map((r, i) => (
                  <tr key={i}>
                    <td className="py-1.5 pr-2">
                      <input
                        type="text"
                        value={r.debtor_name}
                        onChange={(e) => updateRow(i, 'debtor_name', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        value={r.amount}
                        onChange={(e) => updateRow(i, 'amount', e.target.value)}
                        className="w-28 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-emerald-600"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="text"
                        value={r.note || ''}
                        onChange={(e) => updateRow(i, 'note', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-1.5 text-right">
                      <button
                        onClick={() => removeRow(i)}
                        className="text-rose-500 hover:text-rose-700 font-bold px-2 py-1"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500">{t.cancelBtn}</button>
          <button
            onClick={handleImportAll}
            disabled={parsedRows.length === 0 || loading}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 shadow transition"
          >
            {loading ? t.saving : (lang === 'uz' ? `Tekshirilgan qarzlarni saqlash (${parsedRows.length})` : `Сохранить проверенные долги (${parsedRows.length})`)}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- INVOICE PHOTO SCANNER MODAL (KIRIM) -------------------
function OcrInvoiceModal({ token, suppliers, catalogSample, onClose, onSuccess, notify, t, lang }) {
  const [supplierId, setSupplierId] = useState(suppliers.length > 0 ? suppliers[0].id : '');
  const [parsedItems, setParsedItems] = useState([]);
  const [ocrText, setOcrText] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    try {
      const result = await recognizeOcrPhoto(file);
      setOcrText(result.text);
      await parseInvoiceText(result.text);
    } catch (err) {
      notify(err.message || (lang === 'uz' ? "Fakturani o'qishda xatolik" : 'Не удалось распознать накладную'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const parseInvoiceText = async (text) => {
    try {
      const res = await fetch(`${API_BASE}/ai/parse-invoice-ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ raw_text: text })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || (lang === 'uz' ? 'Qatorlarni ajratib bo‘lmadi' : 'Не удалось разобрать строки'));
      setParsedItems(data.items || []);
      if (!data.items?.length) notify(lang === 'uz' ? 'Qatorlar topilmadi. Matnni tuzatib, qayta ajrating.' : 'Строки не найдены. Исправьте текст и разберите его снова.', 'warn');
    } catch (err) {
      notify(err.message || (lang === 'uz' ? "Faktura qatorlarini ajratib bo'lmadi" : 'Не удалось разобрать накладную'), 'error');
    }
  };

  const updateItem = (idx, field, val) => {
    setParsedItems(prev => {
      const copy = [...prev];
      if (field === 'matched_product_id') {
        const selected = catalogSample.find(product => product.id === Number(val));
        copy[idx].matched_product_id = selected?.id || null;
        if (selected) copy[idx].product_name = selected.name;
      } else if (field === 'product_name') {
        copy[idx].product_name = val;
      } else {
        copy[idx][field] = Number(val);
      }
      copy[idx].total_price = Math.round(Number(copy[idx].quantity || 0) * Number(copy[idx].purchase_price || 0));
      return copy;
    });
  };

  const handleSaveInvoice = async () => {
    if (parsedItems.length === 0 || !supplierId) return;
    const invalidItem = parsedItems.find(it => !(Number(it.quantity) > 0) || !(Number(it.purchase_price) >= 0) || (!it.matched_product_id && !it.product_name));
    if (invalidItem) {
      notify(lang === 'uz' ? "Barcha tovarlar miqdori va kirim narxini to'g'ri ko'rsating" : 'Проверьте название, количество и закупочную цену каждой строки', 'warn');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        supplier_id: Number(supplierId),
        items: parsedItems.map(it => ({
          product_id: it.matched_product_id || undefined,
          product_name: it.product_name,
          quantity: Number(it.quantity),
          purchase_price: Number(it.purchase_price)
        })),
        paid_amount: 0
      };
      const res = await fetch(`${API_BASE}/suppliers/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || (lang === 'uz' ? 'Kirim saqlanmadi' : 'Не удалось сохранить накладную'));
      notify(lang === 'uz' ? 'Faktura omborga muvaffaqiyatli qabul qilindi!' : 'Накладная успешно принята на склад!');
      onSuccess();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl p-5 shadow-2xl text-slate-800 dark:text-slate-100 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📸</span>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                {lang === 'uz' ? 'Faktura / Yuk xatini skanerlash' : 'Фото-сканер накладных (Kirim)'}
              </h3>
              <p className="text-xs text-slate-400">
                {lang === 'uz' ? "Kirim qog'ozini rasmga oling va tovarlarni omborga qabul qiling" : "Сфотографируйте накладную для автоматической приемки на склад"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg">✕</button>
        </div>

        <div className="flex flex-wrap items-end gap-3 mb-3">
          <div className="flex-1">
            <label className="text-[11px] font-semibold text-slate-500">{lang === 'uz' ? "Ta'minotchi:" : 'Поставщик:'}</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <option value="">{lang === 'uz' ? "Ta'minotchini tanlang" : 'Выберите поставщика'}</option>
              {safeArray(suppliers).map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow touch-target flex items-center gap-1.5"
          >
            <span>📷</span>
            <span>{lang === 'uz' ? 'Rasmga olish' : 'Сделать фото'}</span>
          </button>
        </div>

        {ocrText && (
          <div className="mb-3 space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">{lang === 'uz' ? 'Tanilgan matn — tekshiring va tuzating:' : 'Распознанный текст — проверьте и исправьте:'}</label>
            <textarea rows={3} value={ocrText} onChange={(e) => setOcrText(e.target.value)} className="w-full resize-y bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2 text-xs leading-relaxed font-mono" />
            <button type="button" onClick={() => parseInvoiceText(ocrText)} disabled={loading} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold disabled:opacity-50">{lang === 'uz' ? 'Matnni qayta ajratish' : 'Повторно разобрать текст'}</button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2 mb-3 pr-1">
          {parsedItems.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6">
              {lang === 'uz' ? "Qog'oz faktura / yuk xatini rasmga oling. Tovar nomlari, soni va kirim narxlari avtomatik jadvalga olinadi." : 'Сфотографируйте бумажную накладную. Товары, количество и цены будут извлечены.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
                  <th className="py-2">{lang === 'uz' ? 'Tovar' : 'Товар'}</th>
                  <th className="py-2 text-right">{lang === 'uz' ? 'Miqdor' : 'Количество'}</th>
                  <th className="py-2 text-right">{lang === 'uz' ? 'Kirim narxi' : 'Цена закупки'}</th>
                  <th className="py-2 text-right">{lang === 'uz' ? 'Jami' : 'Итого'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {safeArray(parsedItems).map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 pr-2">
                      <select value={it.matched_product_id || ''} onChange={(e) => updateItem(idx, 'matched_product_id', e.target.value)} className={`w-full min-w-48 bg-slate-50 dark:bg-slate-800 border rounded-lg px-2 py-1.5 text-xs ${it.matched_product_id ? 'border-emerald-300 dark:border-emerald-700' : 'border-amber-400 dark:border-amber-600'}`}>
                        <option value="">{lang === 'uz' ? `Katalogdan tanlang (${it.product_name})` : `Выберите из каталога (${it.product_name})`}</option>
                        {safeArray(catalogSample).map(product => <option key={product.id} value={product.id}>{product.name} · {product.barcode}</option>)}
                      </select>
                      {!it.matched_product_id && (
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                          ✨ {lang === 'uz' ? `Yangi tovar sifatida qo'shiladi: "${it.product_name}"` : `Будет создан новый товар: "${it.product_name}"`}
                        </div>
                      )}
                    </td>
                    <td className="py-1.5 pr-2 text-right">
                      <input
                        type="number"
                        value={it.quantity}
                        onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                        className="w-16 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs text-right font-mono"
                      />
                    </td>
                    <td className="py-1.5 pr-2 text-right">
                      <input
                        type="number"
                        value={it.purchase_price}
                        onChange={(e) => updateItem(idx, 'purchase_price', e.target.value)}
                        className="w-24 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-right"
                      />
                    </td>
                    <td className="py-1.5 font-bold font-mono text-emerald-600 text-right">{formatMoney(it.total_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500">{t.cancelBtn}</button>
          <button
            onClick={handleSaveInvoice}
            disabled={parsedItems.length === 0 || loading || !supplierId}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 shadow transition flex items-center gap-1.5 touch-target"
          >
            <span>📥</span>
            <span>{loading ? t.saving : (lang === 'uz' ? 'Omborga qabul qilish' : 'Принять на склад')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------- VOICE ASSISTANT MODAL (POS & CASHIER) -------------------
function VoiceAssistantModal({ token, onClose, onAddToCart, onOpenScanner, onOpenCheckout, onClearCart, onOpenDebt, notify, t, lang: initialLang }) {
  const [voiceLang, setVoiceLang] = useState(initialLang || 'ru');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMsg, setStatusMsg] = useState(voiceLang === 'uz' ? "Gapiring (masalan: «non 2 ta», «kola», «skaner»)..." : "Говорите (например: «хлеб 2 штуки», «кола», «чек»)...");
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef(null);

  const startListening = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      notify(voiceLang === 'uz' ? "Brauzeringizda mikrofon orqali ovozni tanish qo'llab-quvvatlanmaydi" : "Голосовой ввод не поддерживается вашим браузером/WebView", "warn");
      return;
    }
    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
      playAudioCue('listen');
      const rec = new SpeechRec();
      rec.lang = voiceLang === 'uz' ? 'uz-UZ' : 'ru-RU';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 3;

      setIsListening(true);
      setStatusMsg(voiceLang === 'uz' ? "Eshitilmoqda... gapiring" : "Слушаю... говорите");

      rec.onresult = (ev) => {
        let interimText = '';
        let finalText = '';
        for (let i = 0; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) {
            finalText += res[0].transcript;
          } else {
            interimText += res[0].transcript;
          }
        }
        const currentText = (finalText || interimText).trim();
        setTranscript(currentText);

        if (finalText.trim()) {
          rec.stop();
          dispatchVoiceCommand(finalText.trim());
        }
      };

      rec.onerror = (e) => {
        setIsListening(false);
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          setStatusMsg(voiceLang === 'uz' ? "Ovoz aniqlanmadi, qaytadan bosing" : "Голос не распознан, нажмите микрофон");
          playAudioCue('error');
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err) {
      setIsListening(false);
    }
  };

  useEffect(() => {
    startListening();
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    };
  }, [voiceLang]);

  const dispatchVoiceCommand = async (phrase) => {
    if (!phrase) return;
    setLoading(true);
    setStatusMsg(voiceLang === 'uz' ? "Buyruq bajarilmoqda..." : "Обработка команды...");
    try {
      const res = await fetch(`${API_BASE}/ai/voice-command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ speech_text: phrase, language: voiceLang, context: 'pos' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");

      if (data.action === 'add_to_cart' && data.data && data.data.product) {
        playAudioCue('add');
        onAddToCart(data.data.product, data.data.quantity || 1.0);
        speakAloud(data.voice_text, voiceLang);
        notify(data.voice_text);
        onClose();
      } else if (data.action === 'open_scanner') {
        playAudioCue('success');
        speakAloud(data.voice_text, voiceLang);
        onOpenScanner();
        onClose();
      } else if (data.action === 'checkout') {
        playAudioCue('success');
        speakAloud(data.voice_text, voiceLang);
        onOpenCheckout();
        onClose();
      } else if (data.action === 'clear_cart') {
        playAudioCue('success');
        speakAloud(data.voice_text, voiceLang);
        onClearCart();
        onClose();
      } else if (data.action === 'open_debt' && data.data) {
        playAudioCue('success');
        speakAloud(data.voice_text, voiceLang);
        onOpenDebt(data.data);
        onClose();
      } else if (data.action === 'product_not_found') {
        playAudioCue('error');
        speakAloud(data.voice_text, voiceLang);
        setStatusMsg(data.answer);
      } else {
        speakAloud(data.voice_text, voiceLang);
        setStatusMsg(data.answer);
      }
    } catch (e) {
      playAudioCue('error');
      setStatusMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-sm p-5 text-slate-800 dark:text-slate-100 shadow-2xl flex flex-col items-center text-center">
        {/* Header & Lang Selector */}
        <div className="w-full flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setVoiceLang('ru')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${voiceLang === 'ru' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              🇷🇺 RU
            </button>
            <button
              type="button"
              onClick={() => setVoiceLang('uz')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${voiceLang === 'uz' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              🇺🇿 UZ
            </button>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white text-lg">✕</button>
        </div>

        {/* Pulsing Animated Mic Button */}
        <div className="relative my-3">
          {isListening && (
            <div className="absolute -inset-4 bg-emerald-500/30 rounded-full animate-ping pointer-events-none"></div>
          )}
          <button
            type="button"
            onClick={startListening}
            className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl shadow-xl transition-all duration-200 ${
              isListening
                ? 'bg-gradient-to-tr from-emerald-600 to-teal-400 text-white scale-105 shadow-emerald-500/50'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:scale-105'
            }`}
          >
            🎙️
          </button>
        </div>

        {/* Status text */}
        <div className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-2 mb-1">
          {isListening ? (voiceLang === 'uz' ? 'Eshitilmoqda... gapiring' : 'Слушаю... говорите') : (voiceLang === 'uz' ? 'Mikrofonni bosing' : 'Нажмите на микрофон')}
        </div>

        {/* Real-time transcribed text */}
        <div className="w-full min-h-[56px] max-h-24 overflow-y-auto bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 my-2 text-xs text-slate-700 dark:text-slate-200 font-medium">
          {transcript || statusMsg}
        </div>

        {/* Quick Voice Hints */}
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
          {voiceLang === 'uz'
            ? "Aytishingiz mumkin: «non 2 ta qo'sh», «kola 1», «to'lov», «skaner»"
            : 'Можно сказать: «добавь хлеб 2 штуки», «кола 1», «чек», «сканер»'}
        </div>

        <button
          type="button"
          onClick={() => {
            if (transcript.trim()) {
              dispatchVoiceCommand(transcript.trim());
            } else {
              onClose();
            }
          }}
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition touch-target"
        >
          {transcript.trim() ? (voiceLang === 'uz' ? 'Bajarish' : 'Выполнить') : (voiceLang === 'uz' ? 'Yopish' : 'Закрыть')}
        </button>
      </div>
    </div>
  );
}

// ------------------- MISSING & PRODUCTION MODALS -------------------

const OcrDebtModal = (props) => {
  const fallbackLang = props.lang || (typeof window !== 'undefined' && window.pos_lang) || (typeof localStorage !== 'undefined' && localStorage.getItem('pos_lang')) || 'uz';
  return <OcrDebtNotebookModal {...props} lang={fallbackLang} />;
};

function CheckoutModal({ token, total, cart, initialMethod = 'CASH', initialDiscount = 0, onClose, onSuccess, notify, t, lang: propLang }) {
  const lang = propLang || 'uz';
  const [method, setMethod] = useState(initialMethod || 'CASH');
  const [discountAmount, setDiscountAmount] = useState(String(initialDiscount || 0));
  const discNum = Math.max(0, Math.min(Number(discountAmount) || 0, total));
  const finalTotal = Math.max(0, Math.round((total - discNum) * 100) / 100);

  const [cashReceived, setCashReceived] = useState(initialMethod === 'CASH' ? String(finalTotal) : '0');
  const [cardAmount, setCardAmount] = useState(initialMethod === 'CARD' ? String(finalTotal) : '0');
  const [debtAmount, setDebtAmount] = useState(initialMethod === 'DEBT' ? String(finalTotal) : '0');
  const [debtors, setDebtors] = useState([]);
  const [debtorSearch, setDebtorSearch] = useState('');
  const [selectedDebtorId, setSelectedDebtorId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [quickNewName, setQuickNewName] = useState('');
  const [quickNewPhone, setQuickNewPhone] = useState('');
  const [creatingDebtor, setCreatingDebtor] = useState(false);
  const [showNewDebtorForm, setShowNewDebtorForm] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDebtorsList();
  }, [debtorSearch]);

  const syncMethodTotals = (m, netTotal) => {
    if (m === 'CASH') {
      setCashReceived(String(netTotal));
      setCardAmount('0');
      setDebtAmount('0');
    } else if (m === 'CARD') {
      setCashReceived('0');
      setCardAmount(String(netTotal));
      setDebtAmount('0');
    } else if (m === 'DEBT') {
      setCashReceived('0');
      setCardAmount('0');
      setDebtAmount(String(netTotal));
    } else if (m === 'MIXED') {
      setCashReceived(String(netTotal));
      setCardAmount('0');
      setDebtAmount('0');
    }
  };

  const applyDiscountVal = (newDisc) => {
    const clamped = Math.max(0, Math.min(Math.round(newDisc), total));
    setDiscountAmount(String(clamped));
    syncMethodTotals(method, Math.max(0, total - clamped));
  };

  const roundDownThousand = () => {
    const remainder = total % 1000;
    applyDiscountVal(remainder > 0 ? remainder : 0);
  };

  const fetchDebtorsList = async () => {
    try {
      const q = debtorSearch ? `?search=${encodeURIComponent(debtorSearch)}&limit=50` : '?limit=50';
      const res = await fetch(`${API_BASE}/debts/debtors${q}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDebtors(safeArray(data));
      }
    } catch (e) {}
  };

  const handleMethodSwitch = (m) => {
    setMethod(m);
    syncMethodTotals(m, finalTotal);
  };

  const handleCreateQuickDebtor = async () => {
    if (!quickNewName.trim()) {
      notify(lang === 'uz' ? 'Mijoz ismini kiriting' : 'Введите имя клиента', 'error');
      return;
    }
    setCreatingDebtor(true);
    try {
      const res = await fetch(`${API_BASE}/debts/debtors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          full_name: quickNewName.trim(),
          phone: quickNewPhone.trim() || null,
          initial_debt: 0.0
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      setDebtors(prev => [data, ...prev]);
      setSelectedDebtorId(String(data.id));
      setShowNewDebtorForm(false);
      setQuickNewName('');
      setQuickNewPhone('');
      notify(lang === 'uz' ? `Mijoz qo'shildi: ${data.full_name}` : `Клиент добавлен: ${data.full_name}`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setCreatingDebtor(false);
    }
  };

  const setQuickDue = (days) => {
    const d = new Date(Date.now() + days * 86400000);
    setDueDate(d.toISOString().split('T')[0]);
  };

  const cashNum = Number(cashReceived) || 0;
  const cardNum = Number(cardAmount) || 0;
  const debtNum = Number(debtAmount) || 0;
  const cashDue = method === 'CASH' ? finalTotal : method === 'MIXED' ? Math.max(0, finalTotal - cardNum - debtNum) : 0;
  const changeAmount = (method === 'CASH' || method === 'MIXED') ? Math.max(0, cashNum - cashDue) : 0;

  const submitLockRef = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    if ((method === 'DEBT' || (method === 'MIXED' && debtNum > 0)) && !selectedDebtorId) {
      notify(lang === 'uz' ? "Qarzga berish uchun mijozni tanlang!" : "Выберите клиента для записи в долг!", 'error');
      return;
    }
    submitLockRef.current = true;
    setLoading(true);
    try {
      const activeStoreId = (() => { try { return localStorage.getItem('pos_store_id') || ''; } catch (e) { return ''; } })();
      const payload = {
        items: safeArray(cart).map((i) => ({
          product_id: typeof i.product.id === 'number' ? i.product.id : null,
          barcode: i.product.barcode,
          name: i.product.name,
          marking_code: i.marking_code || null,
          price: i.product.sale_price,
          quantity: i.quantity
        })),
        store_id: activeStoreId ? Number(activeStoreId) : null,
        payment_method: method,
        discount_amount: discNum,
        cash_received: method === 'CASH' ? cashNum : (method === 'MIXED' ? cashNum : 0),
        card_amount: method === 'CARD' ? finalTotal : (method === 'MIXED' ? cardNum : 0),
        debt_amount: method === 'DEBT' ? finalTotal : (method === 'MIXED' ? debtNum : 0),
        debtor_id: selectedDebtorId ? Number(selectedDebtorId) : null,
        due_date: dueDate || null
      };
      const res = await fetch(`${API_BASE}/pos/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "To'lovda xatolik");
      playAudioCue('success');
      onSuccess(data);
    } catch (err) {
      playAudioCue('error');
      notify(err.message, 'error');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4 backdrop-blur-md">
      <form onSubmit={handleSubmit} className="atelier-modal rounded-[28px] w-full max-w-lg p-4 sm:p-5 modal-mobile-safe">
        <div className="flex items-center justify-between pb-3 border-b atelier-border mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl atelier-subtle flex items-center justify-center">
              <Icon name="card" size={18} />
            </div>
            <div>
              <h3 className="font-bold text-base">
                {lang === 'uz' ? "To'lov qabul qilish" : "Приём оплаты"}
              </h3>
              <p className="text-xs atelier-text-muted font-nums font-semibold">
                {discNum > 0 && <span className="line-through mr-1.5 opacity-60">{formatMoney(total)}</span>}
                <span style={{ color: 'var(--accent)' }} className="text-sm font-bold">{formatMoney(finalTotal)}</span>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="close" size={16} /></button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
          {/* Quick Discount / Rounding Bar */}
          <div className="atelier-subtle p-3 rounded-2xl space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold flex items-center gap-1.5">
                <Icon name="tag" size={14} />
                <span>{lang === 'uz' ? "Chegirma / Yaxlitlash" : "Скидка / Округлить"}</span>
              </span>
              <input
                type="number"
                min="0"
                max={total}
                value={discountAmount}
                onChange={(e) => applyDiscountVal(Number(e.target.value) || 0)}
                style={{ color: 'var(--danger-fg)' }}
                className="w-28 atelier-input rounded-xl px-2.5 py-1 text-right font-nums font-bold text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => applyDiscountVal(0)} className="px-2.5 py-1 rounded-full atelier-card text-[11px] font-semibold">0</button>
              <button type="button" onClick={roundDownThousand} className="px-2.5 py-1 rounded-full atelier-pill-active text-[11px] font-semibold">
                {lang === 'uz' ? 'Yaxlitlash (1000)' : 'Округлить до 1000'}
              </button>
              <button type="button" onClick={() => applyDiscountVal(total * 0.05)} className="px-2.5 py-1 rounded-full atelier-card text-[11px] font-semibold">-5%</button>
              <button type="button" onClick={() => applyDiscountVal(total * 0.10)} className="px-2.5 py-1 rounded-full atelier-card text-[11px] font-semibold">-10%</button>
            </div>
          </div>

          {/* Payment method tabs */}
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: 'CASH', icon: 'cash', label: lang === 'uz' ? 'Naqd' : 'Наличные' },
              { id: 'CARD', icon: 'card', label: lang === 'uz' ? 'Karta' : 'Картой' },
              { id: 'DEBT', icon: 'debts', label: lang === 'uz' ? 'Qarzga' : 'В долг' },
              { id: 'MIXED', icon: 'split', label: lang === 'uz' ? 'Aralash' : 'Сплит' }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleMethodSwitch(m.id)}
                className={`py-2.5 px-1.5 rounded-2xl text-xs font-semibold transition flex flex-col items-center gap-1 ${
                  method === m.id
                    ? 'atelier-btn-primary shadow-sm'
                    : 'atelier-btn-soft'
                }`}
              >
                <Icon name={m.icon} size={17} />
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {(method === 'CASH' || method === 'MIXED') && (
            <div className="atelier-subtle p-3 rounded-2xl space-y-2">
              <label className="block text-xs font-semibold atelier-text-muted">
                {lang === 'uz' ? "Olingan naqd pul (so'm):" : "Получено наличными (сум):"}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                className="w-full atelier-input rounded-2xl px-3.5 py-2.5 font-nums font-bold text-lg"
              />
              <div className="flex flex-wrap gap-1.5">
                {[finalTotal, 10000, 20000, 50000, 100000, 200000].map((v, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCashReceived(String(v))}
                    className="px-2.5 py-1 rounded-full atelier-card text-xs font-nums font-semibold"
                  >
                    {idx === 0 ? (lang === 'uz' ? 'Aniq' : 'Ровно') : formatMoney(v)}
                  </button>
                ))}
              </div>
              {changeAmount > 0 && (
                <div style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-fg)' }} className="rounded-xl px-3 py-2 flex justify-between items-center">
                  <span className="text-xs font-semibold">{lang === 'uz' ? "Qaytim:" : "Сдача покупателю:"}</span>
                  <span className="text-base font-bold font-nums">{formatMoney(changeAmount)}</span>
                </div>
              )}
            </div>
          )}

          {method === 'MIXED' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold atelier-text-muted mb-1">{lang === 'uz' ? "Karta:" : "Картой:"}</label>
                <input type="number" min="0" value={cardAmount} onChange={(e) => setCardAmount(e.target.value)} className="w-full atelier-input rounded-2xl px-3 py-2 font-nums font-bold text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold atelier-text-muted mb-1">{lang === 'uz' ? "Qarzga:" : "В долг:"}</label>
                <input type="number" min="0" value={debtAmount} onChange={(e) => setDebtAmount(e.target.value)} style={{ color: 'var(--warm-fg)' }} className="w-full atelier-input rounded-2xl px-3 py-2 font-nums font-bold text-sm" />
              </div>
            </div>
          )}

          {(method === 'DEBT' || (method === 'MIXED' && debtNum > 0)) && (
            <div style={{ backgroundColor: 'var(--warm-bg)' }} className="rounded-2xl p-3 space-y-2 border atelier-border">
              <div className="flex items-center justify-between">
                <label style={{ color: 'var(--warm-fg)' }} className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="user" size={14} />
                  <span>{lang === 'uz' ? "Qarzdor mijoz *" : "Кому записываем долг *"}</span>
                </label>
                <button type="button" onClick={() => setShowNewDebtorForm(!showNewDebtorForm)} className="text-xs font-bold underline">
                  {showNewDebtorForm ? (lang === 'uz' ? 'Yopish' : 'Скрыть') : (lang === 'uz' ? '+ Yangi mijoz' : '+ Новый клиент')}
                </button>
              </div>

              {showNewDebtorForm ? (
                <div className="atelier-card p-2.5 rounded-xl space-y-2">
                  <input type="text" placeholder={lang === 'uz' ? "Mijoz ismi" : "Имя клиента"} value={quickNewName} onChange={(e) => setQuickNewName(e.target.value)} className="w-full atelier-input rounded-xl px-3 py-2 text-xs font-semibold" />
                  <div className="flex gap-1.5">
                    <input type="text" placeholder="+998 90 ..." value={quickNewPhone} onChange={(e) => setQuickNewPhone(e.target.value)} className="flex-1 atelier-input rounded-xl px-3 py-2 text-xs font-nums" />
                    <button type="button" onClick={handleCreateQuickDebtor} disabled={creatingDebtor} className="atelier-btn-primary px-3 py-2 rounded-xl text-xs font-semibold">{creatingDebtor ? '...' : 'OK'}</button>
                  </div>
                </div>
              ) : (
                <>
                  <input type="text" placeholder={lang === 'uz' ? "Mijozni qidirish..." : "Поиск клиента..."} value={debtorSearch} onChange={(e) => setDebtorSearch(e.target.value)} className="w-full atelier-input rounded-xl px-3 py-2 text-xs" />
                  <select value={selectedDebtorId} onChange={(e) => setSelectedDebtorId(e.target.value)} className="w-full atelier-input rounded-xl px-3 py-2 text-xs font-semibold" required>
                    <option value="">{lang === 'uz' ? "-- Mijozni tanlang --" : "-- Выберите клиента --"}</option>
                    {safeArray(debtors).map((d) => (
                      <option key={d.id} value={d.id}>{d.full_name} {d.phone ? `(${d.phone})` : ''} — {formatMoney(d.balance)}</option>
                    ))}
                  </select>
                </>
              )}

              <div>
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  <button type="button" onClick={() => setQuickDue(1)} className="px-2.5 py-1 rounded-full atelier-card text-[11px] font-semibold">Ertaga</button>
                  <button type="button" onClick={() => setQuickDue(3)} className="px-2.5 py-1 rounded-full atelier-card text-[11px] font-semibold">3 kun</button>
                  <button type="button" onClick={() => setQuickDue(7)} className="px-2.5 py-1 rounded-full atelier-card text-[11px] font-semibold">1 hafta</button>
                  <button type="button" onClick={() => setQuickDue(30)} className="px-2.5 py-1 rounded-full atelier-card text-[11px] font-semibold">1 oy</button>
                </div>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full atelier-input rounded-xl px-3 py-1.5 text-xs" />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-3 border-t atelier-border mt-3 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 py-3 rounded-2xl text-xs font-semibold atelier-btn-soft">
            {t.cancelBtn || 'Bekor qilish'}
          </button>
          <button type="submit" disabled={loading} className="flex-1 py-3 rounded-2xl text-sm font-bold atelier-btn-cta shadow-sm disabled:opacity-40 flex items-center justify-center gap-1.5">
            <Icon name="check" size={16} />
            <span>{loading ? (t.saving || '...') : (lang === 'uz' ? 'Tasdiqlash' : 'Подтвердить')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

function ReceiptModal({ receipt, onClose, t }) {
  if (!receipt) return null;
  const lang = (typeof window !== 'undefined' && window.pos_lang) || (typeof localStorage !== 'undefined' && localStorage.getItem('pos_lang')) || 'uz';
  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-3 backdrop-blur-md">
      <div className="atelier-modal rounded-[28px] w-full max-w-sm p-4 sm:p-5 modal-mobile-safe">
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <div id="printable-receipt" className="bg-[#FDFCF9] text-[#181C19] p-4 rounded-2xl border border-dashed border-stone-300 font-mono text-xs space-y-2">
            <div className="text-center border-b border-dashed border-stone-300 pb-2">
              <div className="font-bold text-sm tracking-tight">
                {receipt.tax_profile?.legal_name || "GroceryStore POS"}
              </div>
              {receipt.tax_profile?.inn_stir && (
                <div className="text-[10px] text-stone-600">STIR/ИНН: {receipt.tax_profile.inn_stir}</div>
              )}
              {receipt.tax_profile?.kkm_serial && (
                <div className="text-[10px] text-stone-500">KKM/FM: {receipt.tax_profile.kkm_serial}</div>
              )}
              {receipt.tax_profile?.address && (
                <div className="text-[10px] text-stone-500">{receipt.tax_profile.address}</div>
              )}
              <div className="text-[11px] text-stone-700 font-semibold mt-1">
                {receipt.receipt_number}{receipt.shift_id ? ` • Smena #${receipt.shift_id}` : ''}
              </div>
              <div className="text-[10px] text-stone-500">{new Date(receipt.created_at || Date.now()).toLocaleString()}</div>
              <div className="text-[10px] text-stone-500">Kassir: {receipt.cashier_name || 'Kassir'}</div>
            </div>

            <div className="divide-y divide-dashed divide-stone-200">
              {safeArray(receipt.items).map((it, idx) => (
                <div key={idx} className="py-1.5 flex justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-bold truncate">
                      {it.product_name}
                    </div>
                    <div className="text-[10px] text-stone-600">
                      {it.quantity} {it.unit || 'dona'} x {formatMoney(it.unit_price)}
                      {Number(it.vat_rate) > 0 ? ` • QQS ${it.vat_rate}% (${formatMoney(it.vat_amount)})` : ''}
                    </div>
                    {(it.ikpu_code || it.package_code || it.barcode) && (
                      <div className="text-[9px] text-stone-400">
                        {it.ikpu_code ? `IKPU:${it.ikpu_code} ` : ''}
                        {it.package_code ? `Qadoq:${it.package_code} ` : ''}
                        {it.barcode ? `GTIN:${it.barcode}` : ''}
                      </div>
                    )}
                    {(it.masked_marking_code || it.marking_code) && (
                      <div className="text-[9px] text-emerald-700 font-bold">DM: {it.masked_marking_code || it.marking_code}</div>
                    )}
                  </div>
                  <div className="font-bold whitespace-nowrap">{formatMoney(it.total_price)}</div>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-stone-300 pt-2 space-y-1">
              {Number(receipt.discount_amount) > 0 && (
                <div className="flex justify-between text-[11px] text-rose-600 font-bold">
                  <span>{lang === 'uz' ? 'Chegirma:' : 'Скидка:'}</span>
                  <span>-{formatMoney(receipt.discount_amount)}</span>
                </div>
              )}
              {Number(receipt.vat_amount) > 0 && (
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>{lang === 'uz' ? 'QQS (NDS):' : 'В т.ч. НДС:'}</span>
                  <span>{formatMoney(receipt.vat_amount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm">
                <span>{lang === 'uz' ? 'JAMI:' : 'ИТОГО:'}</span>
                <span>{formatMoney(receipt.total_amount)}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>{lang === 'uz' ? "To'lov:" : 'Оплата:'}</span>
                <span className="font-bold">{receipt.payment_method}</span>
              </div>
              {receipt.cash_received > 0 && (
                <div className="flex justify-between text-[11px]">
                  <span>{lang === 'uz' ? 'Naqd:' : 'Нал:'}</span>
                  <span>{formatMoney(receipt.cash_received)}</span>
                </div>
              )}
              {receipt.change_given > 0 && (
                <div className="flex justify-between text-[11px] font-bold">
                  <span>{lang === 'uz' ? 'Qaytim:' : 'Сдача:'}</span>
                  <span>{formatMoney(receipt.change_given)}</span>
                </div>
              )}
              {receipt.debt_amount > 0 && (
                <div className="flex justify-between text-[11px] font-bold text-amber-700">
                  <span>{lang === 'uz' ? 'Qarzga:' : 'В долг:'}</span>
                  <span>{formatMoney(receipt.debt_amount)} ({receipt.debtor_name})</span>
                </div>
              )}
              {receipt.payment_method === 'DEBT' && (
                <div className="text-[9px] text-amber-800 bg-amber-50 p-1.5 rounded-lg leading-tight">
                  {lang === 'uz' ? "Nasiya cheki (to'lov vaqtida qarz so'ndirish cheki uriladi)" : "Чек отгрузки в долг / рассрочку (при оплате пробивается чек погашения)"}
                </div>
              )}
            </div>
            <div className="text-center text-[10px] text-stone-500 pt-2 border-t border-dashed border-stone-300 space-y-1">
              {receipt.fiscal_qr_svg && (
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(receipt.fiscal_qr_svg)}`}
                  alt="Soliq QR"
                  className="w-24 h-24 mx-auto border border-stone-200 rounded-lg p-1 bg-white"
                />
              )}
              {receipt.fiscal_sign && (
                <div className="text-[9px] text-stone-600 font-bold">FM belgi: {receipt.fiscal_sign}</div>
              )}
              <div>{lang === 'uz' ? "Xaridingiz uchun rahmat!" : "Спасибо за покупку!"}</div>
              <div className="text-[9px] text-stone-400">
                {receipt.fiscal_status === 'FISCALIZED'
                  ? 'OFD / Soliq fiskal cheki'
                  : (lang === 'uz' ? 'Ichki hisob cheki (Fiskal modul / OFD ulanmagan)' : 'Внутренний учётный чек (Без ФМ / ОФД)')}
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-3 pt-3 border-t atelier-border shrink-0">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-2xl text-xs font-semibold atelier-btn-soft">
            {lang === 'uz' ? 'Yopish' : 'Закрыть'}
          </button>
          <button type="button" onClick={() => window.print()} className="flex-1 py-2.5 rounded-2xl text-xs font-bold atelier-btn-primary shadow-sm flex items-center justify-center gap-1.5">
            <Icon name="printer" size={15} />
            <span>{lang === 'uz' ? 'Chop etish' : 'Печать'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function PayDebtModal({ token, lang = 'uz', debtor, onClose, onSuccess, notify, t }) {
  const [amount, setAmount] = useState(debtor.balance > 0 ? String(debtor.balance) : '');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const submitLockRef = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    const num = Number(amount);
    if (!(num > 0)) {
      notify(lang === 'uz' ? "To'lov summasini kiriting" : "Введите сумму оплаты", 'error');
      return;
    }
    submitLockRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/debts/debtors/${debtor.id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: num, note: note.trim() || (lang === 'uz' ? "Qarz to'lovi" : "Погашение долга") })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      playAudioCue('success');
      speakAloud(lang === 'uz' ? `${debtor.full_name} ${formatMoney(num)} qarz to'ladi` : `Оплата принята: ${formatMoney(num)}`, lang);
      onSuccess();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-3 text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-base">✅ {lang === 'uz' ? "Qarzni so'ndirish" : "Принять оплату долга"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl flex justify-between items-center">
          <div>
            <div className="font-bold text-sm">{debtor.full_name}</div>
            <div className="text-xs text-slate-500">{debtor.phone || ''}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400">{lang === 'uz' ? 'Hozirgi qarz:' : 'Текущий долг:'}</div>
            <div className="font-mono font-black text-rose-600">{formatMoney(debtor.balance)}</div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "To'lov summasi (so'm) *" : "Сумма оплаты (сум) *"}</label>
          <input
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-emerald-400 rounded-xl px-3 py-2.5 font-mono font-black text-lg text-emerald-600 dark:text-emerald-400"
            required
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {debtor.balance > 0 && (
              <button type="button" onClick={() => setAmount(String(debtor.balance))} className="px-2.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs">
                {lang === 'uz' ? "To'liq to'lash" : "Погасить всё"}
              </button>
            )}
            {[10000, 20000, 50000, 100000].map(v => (
              <button key={v} type="button" onClick={() => setAmount(String(v))} className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-xs">
                {formatMoney(v)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? 'Izoh:' : 'Примечание:'}</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={lang === 'uz' ? "Naqd pulda to'ladi..." : "Оплата наличными..."}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {t.cancelBtn || 'Bekor qilish'}
          </button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow">
            {loading ? '...' : (lang === 'uz' ? 'To\'lovni qabul qilish' : 'Принять оплату')}
          </button>
        </div>
      </form>
    </div>
  );
}

function AddDebtModal({ token, lang = 'uz', debtor, onClose, onSuccess, notify, t }) {
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(debtor.due_date || '');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const submitLockRef = useRef(false);

  const setQuickDue = (days) => {
    const d = new Date(Date.now() + days * 86400000);
    setDueDate(d.toISOString().split('T')[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    const num = Number(amount);
    if (!(num > 0)) {
      notify(lang === 'uz' ? "Qarz summasini kiriting" : "Введите сумму долга", 'error');
      return;
    }
    submitLockRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/debts/debtors/${debtor.id}/add-debt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amount: num,
          due_date: dueDate || null,
          note: note.trim() || (lang === 'uz' ? "Qo'shimcha qarz" : "Запись долга")
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      playAudioCue('success');
      onSuccess();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-3 text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-base">➕ {lang === 'uz' ? "Qarz qo'shish" : "Добавить долг"} — {debtor.full_name}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "Qarz summasi (so'm) *" : "Сумма долга (сум) *"}</label>
          <input
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-amber-400 rounded-xl px-3 py-2.5 font-mono font-black text-lg text-amber-600"
            required
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {[5000, 10000, 20000, 50000, 100000].map(v => (
              <button key={v} type="button" onClick={() => setAmount(String(v))} className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-xs">
                {formatMoney(v)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Nima oldi (izoh):" : "Что взял (примечание):"}</label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={lang === 'uz' ? "Masalan: 2 ta non, 1L yog'" : "Например: хлеб, масло"}
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
            />
            <VoiceInputBtn onResult={(txt) => setNote(txt)} lang={lang} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Qaytarish muddati:" : "Срок возврата:"}</label>
          <div className="flex flex-wrap gap-1.5 mb-1.5">
            <button type="button" onClick={() => setQuickDue(1)} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">Ertaga</button>
            <button type="button" onClick={() => setQuickDue(7)} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">1 hafta</button>
            <button type="button" onClick={() => setQuickDue(30)} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">1 oy</button>
          </div>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {t.cancelBtn || 'Bekor qilish'}
          </button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow">
            {loading ? '...' : (lang === 'uz' ? 'Qarzni saqlash' : 'Записать долг')}
          </button>
        </div>
      </form>
    </div>
  );
}

function DebtorHistoryModal({ token, debtor, onClose, notify, t }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const lang = (typeof window !== 'undefined' && window.pos_lang) || (typeof localStorage !== 'undefined' && localStorage.getItem('pos_lang')) || 'uz';

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await fetch(`${API_BASE}/debts/debtors/${debtor.id}/history`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Tarixni yuklab bo\'lmadi');
        const data = await res.json();
        setHistory(safeArray(data));
      } catch (e) {
        notify(e.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, [debtor.id]);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-5 shadow-2xl max-h-[85vh] flex flex-col text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <div>
            <h3 className="font-bold text-base">📜 {debtor.full_name} — {lang === 'uz' ? 'Tarix' : 'История'}</h3>
            <p className="text-xs text-slate-500 font-mono">{lang === 'uz' ? 'Balans:' : 'Баланс:'} <span className="font-bold text-rose-500">{formatMoney(debtor.balance)}</span></p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {loading ? (
            <div className="text-center py-8 text-xs text-slate-400">Yuklanmoqda...</div>
          ) : history.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">{lang === 'uz' ? 'Operatsiyalar topilmadi' : 'Операций нет'}</div>
          ) : (
            history.map((tx) => {
              const isPay = tx.transaction_type === 'DEBT_PAYMENT';
              return (
                <div key={tx.id} className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <span>{isPay ? '✅' : '➕'}</span>
                      <span>{tx.note || (isPay ? "Qarz to'lovi" : "Qarz yozildi")}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(tx.created_at).toLocaleString()} • {tx.created_by_name}
                    </div>
                  </div>
                  <div className={`font-mono font-black text-sm whitespace-nowrap ${isPay ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {isPay ? '-' : '+'}{formatMoney(tx.amount)}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button type="button" onClick={onClose} className="w-full mt-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
          {lang === 'uz' ? 'Yopish' : 'Закрыть'}
        </button>
      </div>
    </div>
  );
}

function CreateDebtorModal({ token, lang = 'uz', onClose, onSuccess, notify, t }) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [initialDebt, setInitialDebt] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      notify(lang === 'uz' ? 'Mijoz ismini kiriting' : 'Введите имя клиента', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/debts/debtors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          initial_debt: Number(initialDebt) || 0.0,
          due_date: dueDate || null,
          note: note.trim() || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      playAudioCue('success');
      onSuccess();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-3 text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-base">👤 {lang === 'uz' ? "Yangi qarzdor mijoz" : "Новый клиент (должник)"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "Mijoz F.I.Sh. *" : "Имя клиента *"}</label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alisher aka / Dilnoza opa"
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
              required
            />
            <VoiceInputBtn onResult={(txt) => setFullName(txt)} lang={lang} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Telefon raqami:" : "Телефон:"}</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+998 90 123 45 67"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Boshlang'ich qarz (so'm):" : "Начальный долг:"}</label>
            <input
              type="number"
              min="0"
              value={initialDebt}
              onChange={(e) => setInitialDebt(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-rose-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Qaytarish muddati:" : "Срок возврата:"}</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Izoh:" : "Примечание:"}</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {t.cancelBtn || 'Bekor qilish'}
          </button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow">
            {loading ? '...' : (t.saveBtn || 'Saqlash')}
          </button>
        </div>
      </form>
    </div>
  );
}

function CreateSupplierModal({ token, lang = 'uz', onClose, onSuccess, notify, t }) {
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/suppliers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: name.trim(),
          contact_person: contactPerson.trim() || null,
          phone: phone.trim() || null,
          address: address.trim() || null,
          note: note.trim() || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      onSuccess();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-3 text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-base">🚚 {lang === 'uz' ? "Yangi yetkazib beruvchi" : "Новый поставщик"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "Firma / Ta'minotchi nomi *" : "Название компании *"}</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Aloqa shaxsi:" : "Контактное лицо:"}</label>
            <input type="text" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Telefon:" : "Телефон:"}</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{lang === 'uz' ? "Manzil / Izoh:" : "Адрес / Примечание:"}</label>
          <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs" />
        </div>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800">{t.cancelBtn || 'Bekor qilish'}</button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow">{loading ? '...' : (t.saveBtn || 'Saqlash')}</button>
        </div>
      </form>
    </div>
  );
}

function CreateInvoiceModal({ token, lang = 'uz', suppliers, catalogSample, onClose, onSuccess, notify, t }) {
  const [supplierId, setSupplierId] = useState(suppliers?.[0]?.id ? String(suppliers[0].id) : '');
  const [paidAmount, setPaidAmount] = useState('0');
  const [note, setNote] = useState('');
  const [skuFilter, setSkuFilter] = useState('');
  const [items, setItems] = useState([{ product_id: '', product_name: '', quantity: '1', purchase_price: '' }]);
  const [loading, setLoading] = useState(false);
  const submitLockRef = useRef(false);

  const filteredCatalog = useMemo(() => {
    const all = safeArray(catalogSample);
    const q = skuFilter.trim().toLowerCase();
    if (!q) return all;
    return all.filter(p => (p.name || '').toLowerCase().includes(q) || (p.barcode || '').includes(q));
  }, [catalogSample, skuFilter]);

  const addRow = () => setItems(prev => [...prev, { product_id: '', product_name: '', quantity: '1', purchase_price: '' }]);
  const removeRow = (idx) => setItems(prev => prev.filter((_, i) => i !== idx));
  const updateRow = (idx, field, val) => {
    setItems(prev => prev.map((r, i) => {
      if (i !== idx) return r;
      const updated = { ...r, [field]: val };
      if (field === 'product_id' && val) {
        const found = safeArray(catalogSample).find(p => String(p.id) === String(val));
        if (found) {
          updated.product_name = found.name;
          if (!updated.purchase_price) updated.purchase_price = String(found.purchase_price || 0);
        }
      }
      return updated;
    }));
  };

  const totalAmount = items.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.purchase_price) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    if (!supplierId) {
      notify(lang === 'uz' ? "Ta'minotchini tanlang" : "Выберите поставщика", 'error');
      return;
    }
    const validItems = items
      .filter(r => (r.product_id || r.product_name?.trim()) && Number(r.quantity) > 0)
      .map(r => ({
        product_id: r.product_id ? Number(r.product_id) : null,
        product_name: r.product_name?.trim() || null,
        quantity: Number(r.quantity),
        purchase_price: Number(r.purchase_price) || 0
      }));
    if (validItems.length === 0) {
      notify(lang === 'uz' ? "Kamida 1 ta tovar kiriting" : "Добавьте хотя бы 1 товар", 'error');
      return;
    }
    submitLockRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/suppliers/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          supplier_id: Number(supplierId),
          items: validItems,
          paid_amount: Number(paidAmount) || 0,
          note: note.trim() || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      onSuccess();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl p-4 sm:p-5 shadow-2xl max-h-[calc(100dvh-1.5rem)] flex flex-col text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <h3 className="font-bold text-base">📦 {lang === 'uz' ? "Yangi yuk xati (Priyom tovara)" : "Новая накладная (Приход товара)"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "Ta'minotchi *" : "Поставщик *"}</label>
              <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold">
                <option value="">-- Tanlang --</option>
                {safeArray(suppliers).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "To'langan summa (so'm):" : "Оплачено сразу (сум):"}</label>
              <input type="number" min="0" step="any" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold shrink-0">{lang === 'uz' ? "Tovarlar ro'yxati:" : "Список товаров:"}</span>
              {safeArray(catalogSample).length > 8 && (
                <input
                  type="text"
                  value={skuFilter}
                  onChange={(e) => setSkuFilter(e.target.value)}
                  placeholder={lang === 'uz' ? "Ro'yxatdan izlash..." : "Фильтр товаров..."}
                  className="flex-1 max-w-[180px] bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px]"
                />
              )}
              <button type="button" onClick={addRow} className="text-xs font-bold text-emerald-600 hover:underline shrink-0">+ {lang === 'uz' ? "Qator qo'shish" : "Добавить строку"}</button>
            </div>
            {items.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5 items-center bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="col-span-5">
                  <select value={row.product_id} onChange={(e) => updateRow(idx, 'product_id', e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] mb-1">
                    <option value="">{lang === 'uz' ? '-- Yoki yangi nom --' : '-- Новый товар --'}</option>
                    {filteredCatalog.slice(0, 200).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  {!row.product_id && (
                    <input type="text" placeholder={lang === 'uz' ? "Yangi tovar nomi" : "Название товара"} value={row.product_name} onChange={(e) => updateRow(idx, 'product_name', e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px]" />
                  )}
                </div>
                <div className="col-span-3">
                  <input type="number" step="any" min="0.01" placeholder="Soni" value={row.quantity} onChange={(e) => updateRow(idx, 'quantity', e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-center" />
                </div>
                <div className="col-span-3">
                  <input type="number" min="0" step="any" placeholder="Kirim narx" value={row.purchase_price} onChange={(e) => updateRow(idx, 'purchase_price', e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono" />
                </div>
                <div className="col-span-1 text-center">
                  {items.length > 1 && <button type="button" onClick={() => removeRow(idx)} className="text-rose-500 font-bold">✕</button>}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-xl flex justify-between items-center font-mono text-xs font-bold">
            <span>{lang === 'uz' ? "Yuk xati jami:" : "Итого по накладной:"}</span>
            <span className="text-emerald-600 text-base">{formatMoney(totalAmount)}</span>
          </div>
        </div>

        <div className="flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800">{t.cancelBtn || 'Bekor qilish'}</button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow">{loading ? '...' : (lang === 'uz' ? 'Omborga qabul qilish' : 'Принять на склад')}</button>
        </div>
      </form>
    </div>
  );
}

function PayInvoiceModal({ token, lang = 'uz', invoice, onClose, onSuccess, notify, t }) {
  const [amount, setAmount] = useState(String(invoice.debt_to_supplier || 0));
  const [loading, setLoading] = useState(false);
  const submitLockRef = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    const num = Number(amount);
    if (!(num > 0)) return;
    submitLockRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/suppliers/invoices/${invoice.id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: num })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      onSuccess();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-sm p-5 shadow-2xl space-y-3 text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-base">💸 {invoice.invoice_number} — {lang === 'uz' ? "To'lov" : "Оплата"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>
        <div className="text-xs text-slate-500">
          {invoice.supplier_name} • {lang === 'uz' ? 'Qolgan qarz:' : 'Остаток долга:'} <span className="font-mono font-bold text-rose-600">{formatMoney(invoice.debt_to_supplier)}</span>
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "To'lov summasi (so'm):" : "Сумма оплаты:"}</label>
          <input type="number" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} required className="w-full bg-slate-50 dark:bg-slate-800 border border-emerald-400 rounded-xl px-3 py-2.5 font-mono font-black text-base text-emerald-600" />
        </div>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800">{t.cancelBtn || 'Bekor qilish'}</button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow">{loading ? '...' : (lang === 'uz' ? "To'lash" : 'Оплатить')}</button>
        </div>
      </form>
    </div>
  );
}

function CashShiftModal({ token, onClose, notify, lang = 'uz', onShiftChange }) {
  const [shiftInfo, setShiftInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialCash, setInitialCash] = useState('0');
  const [actualCash, setActualCash] = useState('');
  const [actionAmount, setActionAmount] = useState('');
  const [actionReason, setActionReason] = useState('');
  const [actionType, setActionType] = useState('CASH_OUT');
  const [zReport, setZReport] = useState(null);

  const loadShift = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/pos/shift/current`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setShiftInfo(data);
        if (data?.shift) setActualCash(String(data.shift.expected_cash));
      } else {
        let msg = lang === 'uz' ? 'Smena holatini yuklab bo‘lmadi' : 'Не удалось загрузить смену';
        try {
          const err = await res.json();
          if (err?.detail) msg = err.detail;
        } catch (e) {}
        notify(msg, 'error');
      }
    } catch (e) {
      notify(lang === 'uz' ? 'Server bilan aloqa yo‘q' : 'Нет связи с сервером', 'error');
    }
    setLoading(false);
  };

  useEffect(() => { loadShift(); }, []);

  const handleOpenShift = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/pos/shift/open`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ initial_cash: Number(initialCash) || 0 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      playAudioCue('success');
      notify(lang === 'uz' ? 'Kassa smenasi ochildi!' : 'Смена открыта!');
      await loadShift();
      if (onShiftChange) onShiftChange();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCashAction = async (e) => {
    e.preventDefault();
    const num = Number(actionAmount);
    if (!(num > 0) || !actionReason.trim()) {
      notify(lang === 'uz' ? "Summa va sababni kiriting" : "Введите сумму и причину", 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/pos/shift/cash-action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action_type: actionType, amount: num, reason: actionReason.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      notify(data.message);
      setActionAmount('');
      setActionReason('');
      await loadShift();
      if (onShiftChange) onShiftChange();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseShift = async () => {
    const confirmMsg = lang === 'uz' ? "Haqiqatan ham smenani yopib Z-hisobot tuzmoqchimisiz?" : "Действительно закрыть смену и снять Z-отчет?";
    if (!confirm(confirmMsg)) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/pos/shift/close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ actual_cash: Number(actualCash) || 0 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      playAudioCue('success');
      setZReport(data);
      await loadShift();
      if (onShiftChange) onShiftChange();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-5 shadow-2xl max-h-[calc(100dvh-1.5rem)] flex flex-col text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <h3 className="font-black text-base flex items-center gap-2">
            <span>🧾</span>
            <span>{lang === 'uz' ? 'Kassa Smenasi & Z-Hisobot' : 'Кассовая смена и Z-Отчет'}</span>
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {zReport ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-4 space-y-2 text-xs font-mono">
              <div className="text-center font-black text-sm text-emerald-700 dark:text-emerald-300">✅ {lang === 'uz' ? 'Z-HISOBOT (SMENA YOPILDI)' : 'Z-ОТЧЕТ (СМЕНА ЗАКРЫТА)'}</div>
              <div className="flex justify-between"><span>Smena:</span><span className="font-bold">{zReport.shift_number}</span></div>
              <div className="flex justify-between"><span>Kassir:</span><span className="font-bold">{zReport.cashier_name}</span></div>
              <div className="flex justify-between"><span>Cheklar soni:</span><span className="font-bold">{zReport.sales_count}</span></div>
              <div className="flex justify-between"><span>Naqd savdo:</span><span className="font-bold">{formatMoney(zReport.cash_sales)}</span></div>
              <div className="flex justify-between"><span>Karta savdo:</span><span className="font-bold">{formatMoney(zReport.card_sales)}</span></div>
              <div className="flex justify-between"><span>Qarzga berildi:</span><span className="font-bold">{formatMoney(zReport.debt_sales)}</span></div>
              <div className="flex justify-between border-t pt-1"><span>Kutilgan naqd:</span><span className="font-bold">{formatMoney(zReport.expected_cash)}</span></div>
              <div className="flex justify-between"><span>Haqiqiy naqd:</span><span className="font-bold">{formatMoney(zReport.actual_cash)}</span></div>
              <div className="flex justify-between font-black">
                <span>Farq (Kamomad/Ortiqcha):</span>
                <span className={zReport.difference < 0 ? 'text-rose-600' : 'text-emerald-600'}>{formatMoney(zReport.difference)}</span>
              </div>
            </div>
          ) : loading ? (
            <div className="text-center py-8 text-xs text-slate-400">Yuklanmoqda...</div>
          ) : !shiftInfo?.is_open ? (
            <form onSubmit={handleOpenShift} className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="text-center">
                <span className="text-3xl">🔓</span>
                <h4 className="font-bold text-sm mt-1">{lang === 'uz' ? "Hozirda smena yopiq" : "Смена сейчас закрыта"}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{lang === 'uz' ? "Savdoni boshlash uchun kassadagi qaytim pulini kiriting" : "Введите начальный остаток наличных в кассе"}</p>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{lang === 'uz' ? "Kassadagi boshlang'ich naqd pul (so'm):" : "Начальный остаток (сум):"}</label>
                <input type="number" min="0" value={initialCash} onChange={(e) => setInitialCash(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-emerald-400 rounded-xl px-3 py-2.5 font-mono font-black text-base" />
              </div>
              <button type="submit" className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-lg touch-target">
                🟢 {lang === 'uz' ? "Smenani ochish" : "Открыть смену"}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-2xl border border-emerald-200 dark:border-emerald-800">
                  <div className="text-slate-500 text-[11px]">{lang === 'uz' ? "Kassada kutilayotgan naqd:" : "Наличных в кассе:"}</div>
                  <div className="text-lg font-black font-mono text-emerald-600">{formatMoney(shiftInfo.shift.expected_cash)}</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="text-slate-500 text-[11px]">{lang === 'uz' ? "Jami savdo:" : "Общая выручка:"}</div>
                  <div className="text-lg font-black font-mono">{formatMoney(shiftInfo.shift.total_sales)}</div>
                  <div className="text-[10px] text-slate-400">{shiftInfo.shift.sales_count} chek • Karta: {formatMoney(shiftInfo.shift.card_sales)}</div>
                </div>
              </div>

              {/* Cash In / Cash Out */}
              <form onSubmit={handleCashAction} className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-xs font-bold">{lang === 'uz' ? "Kassaga pul kiritish / Inkassatsiya:" : "Внесение / Инкассация:"}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => setActionType('CASH_IN')} className={`py-1.5 rounded-xl text-xs font-bold border ${actionType === 'CASH_IN' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900'}`}>➕ Kirim (Qaytim)</button>
                  <button type="button" onClick={() => setActionType('CASH_OUT')} className={`py-1.5 rounded-xl text-xs font-bold border ${actionType === 'CASH_OUT' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-slate-900'}`}>➖ Chiqim (Olish)</button>
                </div>
                <div className="flex gap-1.5">
                  <input type="number" min="1" placeholder="Summa" value={actionAmount} onChange={(e) => setActionAmount(e.target.value)} className="w-1/3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-mono font-bold" />
                  <input type="text" placeholder={lang === 'uz' ? "Sababi (masalan: mayda pul)" : "Причина"} value={actionReason} onChange={(e) => setActionReason(e.target.value)} className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs" />
                  <button type="submit" className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-2 rounded-xl text-xs font-bold">OK</button>
                </div>
              </form>

              {/* Close Shift */}
              <div className="bg-rose-50 dark:bg-rose-950/30 p-3 rounded-2xl border border-rose-200 dark:border-rose-800 space-y-2">
                <label className="block text-xs font-bold text-rose-800 dark:text-rose-300">
                  {lang === 'uz' ? "Kassada sanab chiqilgan haqiqiy naqd pul (so'm):" : "Фактическая сумма в кассе при закрытии:"}
                </label>
                <input type="number" min="0" value={actualCash} onChange={(e) => setActualCash(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-rose-300 rounded-xl px-3 py-2 text-sm font-mono font-black" />
                <button type="button" onClick={handleCloseShift} className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow touch-target">
                  🔴 {lang === 'uz' ? "Smenani yopish va Z-hisobot olish" : "Закрыть смену (Z-отчет)"}
                </button>
              </div>
            </div>
          )}
        </div>

        <button type="button" onClick={onClose} className="w-full mt-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
          {lang === 'uz' ? 'Yopish' : 'Закрыть'}
        </button>
      </div>
    </div>
  );
}

function RefundModal({ token, onClose, onPrintReceipt, notify, lang = 'uz', onRefunded }) {
  const [receiptNum, setReceiptNum] = useState('');
  const [recentReceipts, setRecentReceipts] = useState([]);
  const [receiptData, setReceiptData] = useState(null);
  const [returnQtys, setReturnQtys] = useState({});
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const loadRecent = async (q = '') => {
    try {
      const url = q.trim()
        ? `${API_BASE}/pos/receipts?limit=25&search=${encodeURIComponent(q.trim())}`
        : `${API_BASE}/pos/receipts?limit=25`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setRecentReceipts(safeArray(await res.json()));
    } catch (e) {}
  };

  useEffect(() => {
    loadRecent('');
  }, []);

  const selectReceiptByNumber = async (num) => {
    if (!num) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/pos/receipt/${encodeURIComponent(num.trim())}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Chek topilmadi");
      setReceiptData(data);
      const initQ = {};
      safeArray(data.items).forEach(it => { initQ[it.product_id] = 0; });
      setReturnQtys(initQ);
    } catch (err) {
      notify(err.message, 'error');
      setReceiptData(null);
    } finally {
      setLoading(false);
    }
  };

  const searchReceipt = async (e) => {
    if (e) e.preventDefault();
    if (!receiptNum.trim()) {
      loadRecent('');
      return;
    }
    await selectReceiptByNumber(receiptNum);
  };

  const refundSubmitLockRef = useRef(false);

  const groupedRefundItems = useMemo(() => {
    const map = {};
    safeArray(receiptData?.items).forEach((it) => {
      if (!map[it.product_id]) {
        map[it.product_id] = {
          product_id: it.product_id,
          product_name: it.product_name,
          quantity: 0,
          unit_price: it.unit_price,
          refundable_quantity: 0,
        };
      }
      map[it.product_id].quantity = Math.round((map[it.product_id].quantity + Number(it.quantity || 0)) * 1000) / 1000;
      map[it.product_id].refundable_quantity = Math.round((map[it.product_id].refundable_quantity + Number(it.refundable_quantity || 0)) * 1000) / 1000;
    });
    return Object.values(map);
  }, [receiptData]);

  const handleRefund = async () => {
    if (refundSubmitLockRef.current) return;
    const itemsToReturn = Object.entries(returnQtys)
      .filter(([_, q]) => Number(q) > 0)
      .map(([pid, q]) => ({ product_id: Number(pid), quantity: Number(q), reason: reason || 'Mijoz qaytardi' }));
    if (itemsToReturn.length === 0) {
      notify(lang === 'uz' ? "Qaytariladigan tovar miqdorini kiriting" : "Укажите количество для возврата", 'error');
      return;
    }
    refundSubmitLockRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/pos/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          receipt_number: receiptData.receipt_number,
          items: itemsToReturn,
          reason: reason.trim() || "Mijoz qaytardi"
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Xatolik");
      playAudioCue('success');
      notify(data.message);
      if (onRefunded) onRefunded();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      refundSubmitLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-4 sm:p-5 shadow-2xl modal-mobile-safe text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <div className="flex items-center gap-2">
            {receiptData && (
              <button type="button" onClick={() => setReceiptData(null)} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold">←</button>
            )}
            <h3 className="font-black text-base">🧾 {lang === 'uz' ? "Cheklar tarixi va Vozvrat" : "Чеки и Возврат"}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg p-1">✕</button>
        </div>

        <form onSubmit={searchReceipt} className="flex gap-1.5 mb-2.5 shrink-0">
          <input
            type="text"
            placeholder={lang === 'uz' ? "Chek raqami (REC-...) yoki bo'sh" : "Номер чека (REC-...)"}
            value={receiptNum}
            onChange={(e) => { setReceiptNum(e.target.value); if (!receiptData) loadRecent(e.target.value); }}
            className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase"
          />
          <button type="submit" disabled={loading} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold">
            {loading ? '...' : (lang === 'uz' ? 'Topish' : 'Найти')}
          </button>
        </form>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
          {!receiptData ? (
            safeArray(recentReceipts).length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">{lang === 'uz' ? "Hozircha cheklar yo'q" : "Чеков пока нет"}</div>
            ) : (
              safeArray(recentReceipts).map(r => (
                <div key={r.id} className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold font-mono flex items-center gap-1.5">
                      <span>{r.receipt_number}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">{r.payment_method}</span>
                      {r.has_refund && <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">Vozvrat</span>}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {r.items_count} poz • {formatMoney(r.total_amount)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onPrintReceipt && (
                      <button type="button" onClick={() => onPrintReceipt(r)} className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold" title="Print">🖨️</button>
                    )}
                    <button type="button" onClick={() => selectReceiptByNumber(r.receipt_number)} className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">
                      🔄 {lang === 'uz' ? 'Qaytarish' : 'Возврат'}
                    </button>
                  </div>
                </div>
              ))
            )
          ) : (
            <>
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl text-xs flex justify-between">
                <div>
                  <div className="font-bold font-mono">{receiptData.receipt_number}</div>
                  <div className="text-slate-500">{new Date(receiptData.created_at).toLocaleString()}</div>
                </div>
                <div className="text-right font-mono font-bold">
                  <div>{formatMoney(receiptData.total_amount)}</div>
                  <div className="text-[10px] text-slate-400">{receiptData.payment_method}</div>
                </div>
              </div>

              {groupedRefundItems.map(it => (
                <div key={it.product_id} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold truncate">{it.product_name}</div>
                    <div className="text-[11px] text-slate-500">{it.quantity} x {formatMoney(it.unit_price)} ({lang === 'uz' ? 'Mumkin:' : 'Дост:'} {it.refundable_quantity})</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => setReturnQtys(prev => ({ ...prev, [it.product_id]: it.refundable_quantity }))} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">{lang === 'uz' ? 'Hammasi' : 'Все'}</button>
                    <input
                      type="number"
                      min="0"
                      max={it.refundable_quantity}
                      step="any"
                      value={returnQtys[it.product_id] ?? 0}
                      onChange={(e) => setReturnQtys(prev => ({ ...prev, [it.product_id]: e.target.value }))}
                      className="w-16 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-center font-mono font-bold"
                    />
                  </div>
                </div>
              ))}

              <input
                type="text"
                placeholder={lang === 'uz' ? "Qaytarish sababi..." : "Причина возврата..."}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs mt-2"
              />
            </>
          )}
        </div>

        <div className="flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800">{lang === 'uz' ? 'Yopish' : 'Закрыть'}</button>
          {receiptData && !receiptData.is_fully_refunded && (
            <button type="button" onClick={handleRefund} disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow">
              🔄 {lang === 'uz' ? "Qaytarishni tasdiqlash" : "Оформить возврат"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------- PRICE CHECKER MODAL -------------------
function PriceCheckModal({ token, onClose, onAddToCart, notify, t, lang = 'uz' }) {
  const [query, setQuery] = useState('');
  const [product, setProduct] = useState(null);
  const [results, setResults] = useState([]);
  const [scannerOpen, setScannerOpen] = useState(false);

  const checkBarcodeOrName = async (code) => {
    const clean = (code || '').trim();
    if (!clean) return;
    try {
      const res = await fetch(`${API_BASE}/products/barcode/${encodeURIComponent(clean)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const prod = await res.json();
        setProduct(prod);
        playAudioCue('add');
        return;
      }
      const listRes = await fetch(`${API_BASE}/products?search=${encodeURIComponent(clean)}&limit=10`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (listRes.ok) {
        const list = safeArray(await listRes.json());
        setResults(list);
        if (list.length === 1) setProduct(list[0]);
      }
    } catch (e) {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-4 sm:p-5 shadow-2xl modal-mobile-safe text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <h3 className="font-black text-base">🏷️ {lang === 'uz' ? "Narx tekshirish (Prays-cheker)" : "Проверка цены"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg p-1">✕</button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); checkBarcodeOrName(query); }} className="flex gap-1.5 mb-3 shrink-0">
          <input
            autoFocus
            type="text"
            placeholder={lang === 'uz' ? "Shtrixkod yoki tovar nomi..." : "Штрихкод или название..."}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
          />
          <button type="button" onClick={() => setScannerOpen(true)} className="px-3 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold">📷</button>
          <button type="submit" className="px-3 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-xs font-bold">🔍</button>
        </form>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
          {product ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-4 text-center space-y-2">
              <div className="text-xs font-mono text-slate-500">{product.barcode}</div>
              <div className="text-lg font-black text-slate-900 dark:text-slate-100">{product.name}</div>
              <div className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">{formatMoney(product.sale_price)}</div>
              <div className="text-xs text-slate-500">
                {lang === 'uz' ? 'Qoldiq:' : 'Остаток:'} <span className="font-bold font-mono">{product.stock_quantity} {product.unit}</span>
                {product.expiry_date && ` • ⏰ ${product.expiry_date}`}
              </div>
              <button
                type="button"
                onClick={() => { onAddToCart(product, product.detected_weight || 1.0); onClose(); }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs shadow"
              >
                ➕ {lang === 'uz' ? "Savatga qo'shish" : "Добавить в чек"}
              </button>
            </div>
          ) : results.length > 0 ? (
            results.map(r => (
              <button key={r.id} type="button" onClick={() => setProduct(r)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex justify-between items-center text-left text-xs">
                <span className="font-bold truncate pr-2">{r.name}</span>
                <span className="font-mono font-black text-emerald-600 shrink-0">{formatMoney(r.sale_price)}</span>
              </button>
            ))
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              {lang === 'uz' ? "Shtrixkodni skanerlang yoki nomini yozing" : "Отсканируйте штрихкод или введите название"}
            </div>
          )}
        </div>

        {scannerOpen && (
          <CameraScannerModal
            onScan={(code) => { setScannerOpen(false); setQuery(code); checkBarcodeOrName(code); }}
            onClose={() => setScannerOpen(false)}
            notify={notify}
            t={t}
            lang={lang}
          />
        )}
      </div>
    </div>
  );
}

// ------------------- EDIT DEBTOR & REMINDER MODALS -------------------
function EditDebtorModal({ token, lang = 'uz', debtor, onClose, onSuccess, notify }) {
  const [fullName, setFullName] = useState(debtor.full_name || '');
  const [phone, setPhone] = useState(debtor.phone || '');
  const [dueDate, setDueDate] = useState(debtor.due_date || '');
  const [note, setNote] = useState(debtor.note || '');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/debts/debtors/${debtor.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          due_date: dueDate || null,
          note: note.trim() || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      onSuccess(data);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-3 backdrop-blur-sm">
      <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-4 sm:p-5 shadow-2xl modal-mobile-safe text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <h3 className="font-bold text-base">✏️ {lang === 'uz' ? "Mijozni tahrirlash" : "Редактировать клиента"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 text-lg p-1">✕</button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 text-xs pr-1">
          <div>
            <label className="block font-bold mb-1">{lang === 'uz' ? "F.I.Sh. *" : "Имя *"}</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-bold" />
          </div>
          <div>
            <label className="block font-semibold mb-1">{lang === 'uz' ? "Telefon:" : "Телефон:"}</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="block font-semibold mb-1">{lang === 'uz' ? "Qaytarish muddati:" : "Срок возврата:"}</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold mb-1">{lang === 'uz' ? "Izoh:" : "Примечание:"}</label>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2" />
          </div>
        </div>
        <div className="flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800">{lang === 'uz' ? 'Bekor qilish' : 'Отмена'}</button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white">{loading ? '...' : (lang === 'uz' ? 'Saqlash' : 'Сохранить')}</button>
        </div>
      </form>
    </div>
  );
}

function RemindDebtorModal({ debtor, onClose, notify, lang = 'uz' }) {
  const defaultMsg = lang === 'uz'
    ? `Assalomu alaykum, ${debtor.full_name}! Do'konimizdan ${formatMoney(debtor.balance)} qarzingiz borligini eslatib o'tamiz${debtor.due_date ? ` (muddati: ${debtor.due_date})` : ''}. Rahmat!`
    : `Здравствуйте, ${debtor.full_name}! Напоминаем о задолженности в магазине: ${formatMoney(debtor.balance)}${debtor.due_date ? ` (срок: ${debtor.due_date})` : ''}. Спасибо!`;
  const [msg, setMsg] = useState(defaultMsg);
  const digits = (debtor.phone || '').replace(/\D/g, '');
  const waNum = digits.startsWith('998') ? digits : (digits.length === 9 ? '998' + digits : digits);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(msg);
      notify(lang === 'uz' ? "Matn nusxalandi!" : "Текст скопирован!");
    } catch (e) {
      notify(lang === 'uz' ? "Nusxalab bo'lmadi" : "Не удалось скопировать", 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-4 sm:p-5 shadow-2xl modal-mobile-safe text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <h3 className="font-bold text-base">📩 {lang === 'uz' ? "Qarz eslatmasi" : "Напоминание о долге"}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 text-lg p-1">✕</button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 text-xs">
          <div className="font-bold">{debtor.full_name} {debtor.phone ? `• ${debtor.phone}` : ''}</div>
          <textarea rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={copyText} className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold">📋 {lang === 'uz' ? 'Nusxalash' : 'Копировать'}</button>
            {debtor.phone && (
              <a href={`sms:${debtor.phone}?body=${encodeURIComponent(msg)}`} className="py-2.5 rounded-xl bg-sky-600 text-white font-bold text-center">💬 SMS</a>
            )}
            {waNum && (
              <a href={`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-center">🟢 WhatsApp</a>
            )}
            <a href={`https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-center">✈️ Telegram</a>
          </div>
        </div>
        <button type="button" onClick={onClose} className="w-full mt-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 shrink-0">{lang === 'uz' ? 'Yopish' : 'Закрыть'}</button>
      </div>
    </div>
  );
}

// ------------------- POS TERMINAL SCREEN -------------------
function PosScreen({ token, notify, isOwner, t, lang: propLang, setLang: propSetLang, toggleLang: propToggleLang, currentShift: propShift, onShiftChange, onOpenShift }) {
  const lang = propLang || (typeof window !== 'undefined' && window.pos_lang) || (typeof localStorage !== 'undefined' && localStorage.getItem('pos_lang')) || 'uz';

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState(() => {
    try {
      return safeArray(JSON.parse(localStorage.getItem('pos_active_cart') || '[]'));
    } catch (e) {
      return [];
    }
  });
  const directSubmitLockRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem('pos_active_cart', JSON.stringify(cart));
    } catch (e) {}
  }, [cart]);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutInitialMethod, setCheckoutInitialMethod] = useState('CASH');
  const [lastReceipt, setLastReceipt] = useState(null);
  const [successToast, setSuccessToast] = useState(null);
  const [directLoading, setDirectLoading] = useState(false);
  const [scannerActive, setScannerActive] = useState(false);
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [priceCheckOpen, setPriceCheckOpen] = useState(false);
  const [voiceAssistantOpen, setVoiceAssistantOpen] = useState(false);
  const [voiceDebtOpen, setVoiceDebtOpen] = useState(false);
  const [quickProducts, setQuickProducts] = useState([]);
  const [notFoundBarcode, setNotFoundBarcode] = useState(null);
  const [createProductOpen, setCreateProductOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [localShift, setLocalShift] = useState(null);
  const [markingScanKey, setMarkingScanKey] = useState(null);
  const currentShift = propShift !== undefined ? propShift : localShift;

  // Parked / Held Carts (MoySklad Queue)
  const [parkedCarts, setParkedCarts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pos_parked_carts') || '[]');
    } catch (e) {
      return [];
    }
  });
  const [parkedModalOpen, setParkedModalOpen] = useState(false);
  const [selectedCashReceived, setSelectedCashReceived] = useState(null);
  const searchInputRef = useRef(null);

  const fetchCurrentShift = async () => {
    try {
      const res = await fetch(`${API_BASE}/pos/shift/current`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setLocalShift(data);
        if (onShiftChange) onShiftChange();
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchCategories();
    fetchQuickProducts();
    if (propShift === undefined) fetchCurrentShift();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, search]);

  const fetchCategories = async () => {
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_BASE}/products/categories/all`, { headers });
      if (!res.ok) {
        setCategories([]);
        return;
      }
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : (data?.categories || data?.items || []));
    } catch (e) {
      setCategories([]);
    }
  };

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams({ limit: '24' });
      if (search.trim()) params.append('search', search.trim());
      if (selectedCategory) params.append('category_id', selectedCategory.toString());

      const res = await fetch(`${API_BASE}/products?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) {
        setProducts([]);
        return;
      }
      setProducts(safeArray(await res.json()));
    } catch (e) {
      setProducts([]);
    }
  };

  const fetchQuickProducts = async () => {
    try {
      const res = await fetch(`${API_BASE}/products/quick`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const list = safeArray(await res.json());
        if (list.length > 0) setQuickProducts(list);
      }
    } catch (e) {}
  };

  const playBeep = () => playAudioCue('success');

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.product.sale_price * item.quantity, 0);
  }, [cart]);

  const cashGiven = selectedCashReceived !== null ? selectedCashReceived : cartTotal;
  const cashChange = Math.max(0, cashGiven - cartTotal);

  // Hotkeys for PC cashiers (F2, F3, F5, F6, F7, F12, Esc)
  useEffect(() => {
    const anyModalOpen = checkoutModalOpen || scannerActive || parkedModalOpen || shiftModalOpen || refundModalOpen || priceCheckOpen || voiceAssistantOpen || voiceDebtOpen || Boolean(createProductOpen) || markingScanKey !== null;
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        if (anyModalOpen) return;
        e.preventDefault();
        if (searchInputRef.current) searchInputRef.current.focus();
      } else if (e.key === 'F3') {
        if (anyModalOpen) return;
        e.preventDefault();
        setVoiceAssistantOpen(true);
      } else if (e.key === 'F5') {
        if (anyModalOpen || directSubmitLockRef.current) return;
        e.preventDefault();
        if (cart.length > 0) handleDirectCheckout('CASH');
      } else if (e.key === 'F6') {
        if (anyModalOpen || directSubmitLockRef.current) return;
        e.preventDefault();
        if (cart.length > 0) handleDirectCheckout('CARD');
      } else if (e.key === 'F7') {
        if (anyModalOpen || directSubmitLockRef.current) return;
        e.preventDefault();
        if (cart.length > 0) handleDirectCheckout('DEBT');
      } else if (e.key === 'F12') {
        if (anyModalOpen) return;
        e.preventDefault();
        if (cart.length > 0) setCheckoutModalOpen(true);
      } else if (e.key === 'Escape') {
        if (checkoutModalOpen) setCheckoutModalOpen(false);
        else if (scannerActive) setScannerActive(false);
        else if (parkedModalOpen) setParkedModalOpen(false);
        else if (!anyModalOpen && cart.length > 0) parkCurrentCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, cartTotal, checkoutModalOpen, scannerActive, parkedModalOpen, parkedCarts, shiftModalOpen, refundModalOpen, priceCheckOpen, voiceAssistantOpen, voiceDebtOpen, createProductOpen, markingScanKey]);

  const parkCurrentCart = () => {
    if (cart.length === 0) {
      notify(lang === 'uz' ? "Savat bo'sh" : "Корзина пуста", 'warn');
      return;
    }
    const newHold = {
      id: Date.now().toString().slice(-5),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: cart,
      total: cartTotal,
      itemCount: cart.reduce((sum, it) => sum + it.quantity, 0)
    };
    const updated = [newHold, ...parkedCarts].slice(0, 10);
    setParkedCarts(updated);
    try { localStorage.setItem('pos_parked_carts', JSON.stringify(updated)); } catch (e) {}
    setCart([]);
    setSelectedCashReceived(null);
    notify(lang === 'uz' ? `Chek #${newHold.id} saqlandi` : `Чек #${newHold.id} отложен`, 'info');
  };

  const resumeParkedCart = (heldId) => {
    const found = parkedCarts.find(h => h.id === heldId);
    if (!found) return;
    let remaining = parkedCarts.filter(h => h.id !== heldId);
    if (cart.length > 0) {
      const autoPark = {
        id: Date.now().toString().slice(-5),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        items: cart,
        total: cartTotal,
        itemCount: cart.reduce((sum, it) => sum + it.quantity, 0)
      };
      remaining = [autoPark, ...remaining];
    }
    setParkedCarts(remaining);
    try { localStorage.setItem('pos_parked_carts', JSON.stringify(remaining)); } catch (e) {}
    setCart(found.items);
    setSelectedCashReceived(null);
    setParkedModalOpen(false);
    setSearch('');
    setSelectedCategory(null);
    setShowAllCatalog(false);
    notify(lang === 'uz' ? `Chek #${heldId} tiklandi` : `Чек #${heldId} восстановлен`, 'success');
  };

  const removeParkedCart = (heldId) => {
    const updated = parkedCarts.filter(h => h.id !== heldId);
    setParkedCarts(updated);
    try { localStorage.setItem('pos_parked_carts', JSON.stringify(updated)); } catch (e) {}
  };

  const handleSearchOrBarcodeSubmit = async (e) => {
    if (e) e.preventDefault();
    const raw = search.trim();
    if (!raw) return;
    // Try barcode lookup first if it looks like a barcode or matches 1 product cleanly
    if (/^[0-9A-Za-z\-]{4,64}$/.test(raw) && /\d/.test(raw)) {
      await processBarcode(raw);
      return;
    }
    if (products.length === 1) {
      addToCart(products[0], 1.0);
      playAudioCue('add');
      setSearch('');
      notify(products[0].name);
    }
  };

  const processBarcode = async (code) => {
    try {
      const res = await fetch(`${API_BASE}/products/barcode/${encodeURIComponent(code)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        playAudioCue('listen');
        setCreateProductOpen(code);
        notify(lang === 'uz' ? `Yangi shtrixkod (${code}). Tovarni kiriting` : `Новый штрихкод (${code}). Заполните данные`, 'info');
        setSearch('');
        return;
      }
      const prod = await res.json();
      if (prod.marking_already_sold) {
        playAudioCue('error');
        notify(lang === 'uz'
          ? `${prod.name}: Ushbu DataMatrix markirovka kodi avval sotilgan!`
          : `${prod.name}: Этот DataMatrix код уже был продан!`, 'error');
        setSearch('');
        return;
      }
      playAudioCue('add');
      const qty = prod.detected_weight ? Number(prod.detected_weight) : 1.0;
      addToCart(prod, qty, prod.detected_marking_code || null);
      notify(prod.detected_marking_code
        ? `🚬 ${prod.name} (DataMatrix ✓)`
        : (prod.detected_weight ? `${prod.name} (${qty} kg)` : prod.name));
      setSearch('');
      if (searchInputRef.current) searchInputRef.current.focus();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const getCartKey = (item) => item.cartKey || `${item.product.id}`;

  const addToCart = (product, quantity = 1.0, markingCode = null) => {
    setCart((prev) => {
      if (markingCode) {
        if (prev.some((item) => item.marking_code === markingCode)) {
          notify(lang === 'uz' ? "Bu DataMatrix kodi savatda bor!" : "Этот DataMatrix уже в чеке!", 'error');
          return prev;
        }
        return [...prev, {
          cartKey: `${product.id}:${markingCode}`,
          product,
          quantity: 1,
          marking_code: markingCode
        }];
      }
      const existing = prev.find((item) => item.product.id === product.id && !item.marking_code);
      if (existing) {
        return prev.map((item) =>
          getCartKey(item) === getCartKey(existing)
            ? { ...item, quantity: Math.round((item.quantity + quantity) * 1000) / 1000 }
            : item
        );
      }
      return [...prev, { cartKey: `${product.id}`, product, quantity: Math.round(quantity * 1000) / 1000, marking_code: null }];
    });
  };

  const addQuickItem = (item) => {
    playAudioCue('add');
    const prod = {
      id: item.id || item.barcode,
      name: item.name,
      barcode: item.barcode,
      sale_price: item.sale_price !== undefined ? item.sale_price : item.price,
      purchase_price: item.purchase_price !== undefined ? item.purchase_price : Math.round((item.sale_price || item.price) * 0.75),
      unit: item.unit || 'dona',
      stock_quantity: item.stock_quantity !== undefined ? item.stock_quantity : 999,
      is_tobacco: Boolean(item.is_tobacco),
      requires_marking: Boolean(item.requires_marking || item.is_tobacco),
      marking_group: item.marking_group || (item.is_tobacco ? 'TOBACCO' : 'NONE'),
    };
    addToCart(prod, 1.0);
    notify(`${item.name} (+1)`);
  };

  const updateQuantity = (cartKeyOrId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (getCartKey(item) === String(cartKeyOrId) || item.product.id === cartKeyOrId) {
            const newQty = Math.round((item.quantity + delta) * 1000) / 1000;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const setItemExactQty = (cartKeyOrId, newQty) => {
    const parsed = parseFloat(newQty);
    if (isNaN(parsed) || parsed <= 0) return;
    setCart((prev) =>
      prev.map((item) =>
        (getCartKey(item) === String(cartKeyOrId) || item.product.id === cartKeyOrId) ? { ...item, quantity: parsed } : item
      )
    );
  };

  const removeFromCart = (cartKeyOrId) => {
    setCart((prev) => prev.filter((item) => getCartKey(item) !== String(cartKeyOrId) && item.product.id !== cartKeyOrId));
  };

  const attachMarkingToCartItem = (cartKey, scannedCode) => {
    const clean = (scannedCode || '').trim();
    if (!clean) return;
    setCart((prev) => {
      if (prev.some((it) => it.marking_code === clean && getCartKey(it) !== cartKey)) {
        notify(lang === 'uz' ? "Bu DataMatrix kodi boshqa qatorda bor!" : "Этот DataMatrix уже привязан!", 'error');
        return prev;
      }
      return prev.map((it) =>
        getCartKey(it) === cartKey
          ? { ...it, marking_code: clean, cartKey: `${it.product.id}:${clean}` }
          : it
      );
    });
    playAudioCue('success');
    notify(lang === 'uz' ? "DataMatrix kod biriktirildi ✓" : "Код DataMatrix привязан ✓");
  };

  const clearCart = (askConfirm = false) => {
    if (askConfirm && cart.length > 0) {
      const msg = lang === 'uz' ? "Savatni butunlay tozalamoqchimisiz?" : "Действительно очистить весь чек?";
      if (!confirm(msg)) return;
    }
    setCart([]);
    setSelectedCashReceived(null);
  };

  const handleDirectCheckout = async (paymentMethod) => {
    if (cart.length === 0 || directSubmitLockRef.current) return;
    if (paymentMethod === 'DEBT' || paymentMethod === 'MIXED') {
      setCheckoutInitialMethod(paymentMethod);
      setCheckoutModalOpen(true);
      return;
    }
    directSubmitLockRef.current = true;
    setDirectLoading(true);
    try {
      const cashVal = paymentMethod === 'CASH' ? cashGiven : 0;
      const activeStoreId = (() => { try { return localStorage.getItem('pos_store_id') || ''; } catch (e) { return ''; } })();
      const payload = {
        items: safeArray(cart).map((i) => ({
          product_id: typeof i.product.id === 'number' ? i.product.id : null,
          barcode: i.product.barcode,
          name: i.product.name,
          marking_code: i.marking_code || null,
          price: i.product.sale_price,
          quantity: i.quantity
        })),
        store_id: activeStoreId ? Number(activeStoreId) : null,
        payment_method: paymentMethod,
        cash_received: cashVal,
        card_amount: paymentMethod === 'CARD' ? cartTotal : 0,
        debt_amount: 0
      };

      const res = await fetch(`${API_BASE}/pos/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "To'lovda xatolik");

      playBeep();
      setCart([]);
      setSelectedCashReceived(null);
      fetchCurrentShift();
      setSuccessToast({
        receiptNumber: data.receipt_number,
        total: cartTotal,
        change: data.change_given,
        method: data.payment_method,
        data
      });
      setTimeout(() => setSuccessToast(null), 6000);

      const spkMsg = paymentMethod === 'CASH'
        ? (lang === 'uz' ? `Xarid yakunlandi. Qaytim: ${formatMoney(data.change_given)}` : `Покупка завершена. Сдача: ${formatMoney(data.change_given)}`)
        : (lang === 'uz' ? "Karta orqali to'lov qabul qilindi" : "Оплата картой принята");
      speakAloud(spkMsg, lang);
    } catch (err) {
      playAudioCue('error');
      notify(err.message, 'error');
    } finally {
      directSubmitLockRef.current = false;
      setDirectLoading(false);
    }
  };

  const quickItemsList = safeArray(quickProducts).length > 0 ? safeArray(quickProducts) : safeArray(products).slice(0, 8);
  const showingCatalog = search.trim().length > 0 || showAllCatalog || selectedCategory !== null;

  return (
    <div className="h-full flex flex-col overflow-hidden gap-2 sm:gap-3">
      {/* Clean Tactile Top Search & Scan Card */}
      <div className="shrink-0 atelier-card rounded-[24px] p-2.5 space-y-2">
        {/* Main Action Row: Search Input + Prominent Scan Button */}
        <form onSubmit={handleSearchOrBarcodeSubmit} className="flex items-center gap-2">
          <div className="flex-1 flex items-center atelier-input rounded-2xl px-3">
            <span className="atelier-text-muted mr-2"><Icon name="search" size={16} /></span>
            <input
              ref={searchInputRef}
              type="text"
              placeholder={lang === 'uz' ? "Shtrixkod yoki tovar nomi..." : "Найти товар или штрихкод..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent py-2.5 text-xs font-medium focus:outline-none min-w-0"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="atelier-text-muted px-1">
                <Icon name="close" size={15} />
              </button>
            )}
          </div>
          {search.trim() && (
            <button type="submit" className="px-3.5 py-2.5 atelier-btn-primary rounded-2xl text-xs font-semibold shrink-0">OK</button>
          )}
          <button
            type="button"
            onClick={() => setScannerActive(true)}
            className="px-4 py-2.5 atelier-btn-cta font-bold rounded-2xl text-xs flex items-center gap-1.5 shrink-0 shadow-sm"
          >
            <Icon name="scan" size={17} />
            <span>{lang === 'uz' ? "Skaner" : "Сканер"}</span>
          </button>
        </form>

        {/* Subtle Secondary Utility Strip */}
        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
          <button type="button" onClick={() => setVoiceAssistantOpen(true)} className="px-2.5 py-1 rounded-full text-[11px] font-semibold atelier-btn-soft flex items-center gap-1 whitespace-nowrap shrink-0">
            <Icon name="mic" size={12} /><span>{lang === 'uz' ? "Ovoz" : "Голос"}</span>
          </button>
          <button type="button" onClick={() => setPriceCheckOpen(true)} className="px-2.5 py-1 rounded-full text-[11px] font-semibold atelier-btn-soft flex items-center gap-1 whitespace-nowrap shrink-0">
            <Icon name="tag" size={12} /><span>{lang === 'uz' ? "Narx?" : "Цена?"}</span>
          </button>
          <button type="button" onClick={() => setRefundModalOpen(true)} className="px-2.5 py-1 rounded-full text-[11px] font-semibold atelier-btn-soft flex items-center gap-1 whitespace-nowrap shrink-0">
            <Icon name="receipt" size={12} /><span>{lang === 'uz' ? "Vozvrat" : "Возврат"}</span>
          </button>
          <button type="button" onClick={parkCurrentCart} disabled={cart.length === 0} className="px-2.5 py-1 rounded-full text-[11px] font-semibold atelier-btn-soft disabled:opacity-40 flex items-center gap-1 whitespace-nowrap shrink-0">
            <Icon name="pause" size={12} /><span>{lang === 'uz' ? "Saqlash" : "Отложить"}</span>
          </button>
          {parkedCarts.length > 0 && (
            <button type="button" onClick={() => setParkedModalOpen(true)} className="px-2.5 py-1 rounded-full text-[11px] font-bold atelier-btn-primary flex items-center gap-1 whitespace-nowrap shrink-0">
              <Icon name="folder" size={12} /><span>{parkedCarts.length}</span>
            </button>
          )}
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => clearCart(true)}
              style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-fg)' }}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 ml-auto"
            >
              <Icon name="trash" size={12} /><span>{lang === 'uz' ? "Tozalash" : "Очистить"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sale Success Pill Banner */}
      {successToast && (
        <div style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }} className="shrink-0 rounded-2xl px-3.5 py-2.5 shadow-md flex items-center justify-between gap-2 text-xs">
          <div className="truncate font-semibold flex items-center gap-2 font-nums">
            <Icon name="check" size={15} />
            <span>#{successToast.receiptNumber} • {formatMoney(successToast.total)}</span>
            {successToast.change > 0 && (
              <span className="opacity-85">({lang === 'uz' ? 'Qaytim:' : 'Сдача:'} {formatMoney(successToast.change)})</span>
            )}
          </div>
          <button type="button" onClick={() => setLastReceipt(successToast.data)} className="atelier-btn-cta px-3 py-1 rounded-full font-bold shrink-0 flex items-center gap-1">
            <Icon name="printer" size={13} /><span>{lang === 'uz' ? 'Chek' : 'Чек'}</span>
          </button>
        </div>
      )}

      {/* Middle Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-3 overflow-hidden">
        <div className="flex-1 min-h-0 lg:col-span-7 xl:col-span-8 flex flex-col gap-2 overflow-hidden">
          {/* Quick Items Strip */}
          <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => {
                if (showingCatalog) {
                  setSearch('');
                  setSelectedCategory(null);
                  setShowAllCatalog(false);
                } else {
                  setShowAllCatalog(true);
                }
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 ${
                showingCatalog ? 'atelier-btn-primary' : 'atelier-card'
              }`}
            >
              <Icon name={showingCatalog ? 'receipt' : 'box'} size={13} />
              <span>{showingCatalog ? (lang === 'uz' ? `Chek (${cart.length})` : `Чек (${cart.length})`) : (lang === 'uz' ? 'Katalog' : 'Все товары')}</span>
            </button>
            {quickItemsList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => addQuickItem(item)}
                className="px-3 py-1.5 rounded-full atelier-card hover:opacity-90 text-left shrink-0 flex items-center gap-2 transition active:scale-95"
              >
                <span className="text-xs font-semibold max-w-[115px] truncate">{item.name}</span>
                <span style={{ color: 'var(--accent)' }} className="text-[11px] font-bold font-nums">{Math.round((item.sale_price || item.price) / 1000)}k</span>
              </button>
            ))}
          </div>

          {/* Scrollable Body: Catalog OR Cart */}
          <div className="flex-1 min-h-0 atelier-card rounded-[24px] overflow-hidden flex flex-col">
            {showingCatalog ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 space-y-2.5">
                {/* Category Filter Pills */}
                <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${selectedCategory === null ? 'atelier-btn-primary' : 'atelier-btn-soft'}`}
                  >
                    {lang === 'uz' ? 'Hammasi' : 'Все'}
                  </button>
                  {safeArray(categories).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id === selectedCategory ? null : cat.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${selectedCategory === cat.id ? 'atelier-btn-primary' : 'atelier-btn-soft'}`}
                    >
                      {formatCategoryName(cat.name, lang)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => { setSearch(''); setSelectedCategory(null); setShowAllCatalog(false); }}
                    className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center ml-auto shrink-0"
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>

                {/* Product Results Grid */}
                <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                  {products.length === 0 ? (
                    <div className="py-10 text-center space-y-3 text-xs atelier-text-muted">
                      <div>{lang === 'uz' ? 'Tovar topilmadi' : 'Товары не найдены'}</div>
                      {isOwner && (
                        <button type="button" onClick={() => setCreateProductOpen(true)} className="px-4 py-2 rounded-full atelier-btn-cta font-semibold inline-flex items-center gap-1.5">
                          <Icon name="plus" size={14} /><span>{lang === 'uz' ? "Yangi tovar qo'shish" : "Добавить товар"}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {safeArray(products).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => { addToCart(p, 1.0); playAudioCue('add'); notify(`${p.name} (+1)`); }}
                          className="atelier-subtle hover:opacity-90 rounded-2xl p-3 text-left transition flex flex-col justify-between gap-2 active:scale-95"
                        >
                          <div className="font-semibold text-xs line-clamp-2 leading-snug">{p.name}</div>
                          <div className="flex items-center justify-between w-full pt-1.5 border-t atelier-border">
                            <span style={{ color: 'var(--accent)' }} className="text-xs font-bold font-nums">{formatMoney(p.sale_price)}</span>
                            <span className="text-[11px] atelier-text-muted font-nums">{p.stock_quantity} {p.unit}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Active Cart Container */
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="shrink-0 flex items-center justify-between px-3.5 py-2 border-b atelier-border text-xs">
                  <span className="font-semibold flex items-center gap-2">
                    <Icon name="receipt" size={15} />
                    <span>{lang === 'uz' ? "Savdo cheki" : "Текущий чек"}</span>
                    <span className="atelier-pill-active px-2 py-0.5 rounded-full font-nums text-[11px] font-bold">
                      {cart.length} {lang === 'uz' ? "poz" : "поз"}
                    </span>
                  </span>
                  <span className="hidden md:inline text-[11px] atelier-text-muted font-nums">F2 Поиск • F5 Нал • F6 Карта • F7 Долг</span>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto">
                  {cart.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-5 gap-3">
                      <div className="w-14 h-14 rounded-2xl atelier-subtle flex items-center justify-center atelier-text-muted">
                        <Icon name="bag" size={26} />
                      </div>
                      <p className="text-xs sm:text-sm font-medium atelier-text-muted max-w-xs leading-relaxed">
                        {safeArray(products).length === 0
                          ? (lang === 'uz' ? "Baza toza. Kamerani shtrixkodga tutib birinchi tovarni qo'shing." : "База чистая. Отсканируйте первый товар, чтобы начать работу.")
                          : (lang === 'uz' ? "Kamerani tovarga tuting yoki yuqoridan tanlang." : "Наведите камеру на товар или выберите быструю позицию сверху.")}
                      </p>
                      <button type="button" onClick={() => setScannerActive(true)} className="px-5 py-2.5 rounded-full atelier-btn-cta font-bold text-xs shadow-sm flex items-center gap-2">
                        <Icon name="scan" size={16} />
                        <span>{lang === 'uz' ? "Tovarni skanerlash" : "Сканировать товар"}</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Airy Cart Rows (< md) */}
                      <div className="md:hidden divide-y atelier-border">
                        {safeArray(cart).map((item) => {
                          const cKey = getCartKey(item);
                          const itemTotal = item.product.sale_price * item.quantity;
                          const isWeight = ['kg', 'l', 'metr'].includes((item.product.unit || '').toLowerCase());
                          const needsDM = Boolean(item.product.is_tobacco || item.product.requires_marking);
                          return (
                            <div key={cKey} className="p-3 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold text-xs truncate">{item.product.name}</div>
                                  <div className="text-[11px] atelier-text-muted font-nums flex items-center gap-1.5 flex-wrap mt-0.5">
                                    <span>{formatMoney(item.product.sale_price)} / {item.product.unit || 'dona'}</span>
                                    {item.marking_code && (
                                      <span style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-fg)' }} className="px-2 py-0.5 rounded-full text-[10px] font-bold">DM ✓</span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span style={{ color: 'var(--accent)' }} className="font-nums font-bold text-sm">{formatMoney(itemTotal)}</span>
                                  <button type="button" onClick={() => removeFromCart(cKey)} className="w-7 h-7 rounded-full atelier-btn-soft atelier-text-muted flex items-center justify-center">
                                    <Icon name="close" size={13} />
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <button type="button" onClick={() => updateQuantity(cKey, -1)} className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="minus" size={14} /></button>
                                  <input
                                    type="number"
                                    step="any"
                                    value={item.quantity}
                                    onChange={(e) => setItemExactQty(cKey, e.target.value)}
                                    className="w-14 atelier-input rounded-xl text-center font-bold font-nums text-xs py-1.5"
                                  />
                                  <button type="button" onClick={() => updateQuantity(cKey, 1)} className="w-8 h-8 rounded-full atelier-btn-primary flex items-center justify-center"><Icon name="plus" size={14} /></button>
                                </div>
                                {needsDM && !item.marking_code && (
                                  <button type="button" onClick={() => setMarkingScanKey(cKey)} style={{ backgroundColor: 'var(--warm-bg)', color: 'var(--warm-fg)' }} className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1">
                                    <Icon name="scan" size={12} /><span>DataMatrix</span>
                                  </button>
                                )}
                                {isWeight && (
                                  <div className="flex items-center gap-1">
                                    {[0.25, 0.5, 1, 2].map(w => (
                                      <button key={w} type="button" onClick={() => setItemExactQty(cKey, w)} className="px-2 py-1 rounded-full atelier-btn-soft text-[11px] font-nums font-semibold">
                                        {w}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Cart Table (>= md) */}
                      <table className="hidden md:table w-full text-left text-xs">
                        <thead className="atelier-subtle atelier-text-muted font-semibold border-b atelier-border sticky top-0 z-10">
                          <tr>
                            <th className="px-3.5 py-2.5 w-8">#</th>
                            <th className="px-3.5 py-2.5">{lang === 'uz' ? "Mahsulot" : "Товар"}</th>
                            <th className="px-3.5 py-2.5 text-right">{lang === 'uz' ? "Narx" : "Цена"}</th>
                            <th className="px-3.5 py-2.5 text-center w-40">{lang === 'uz' ? "Miqdor" : "Кол-во"}</th>
                            <th className="px-3.5 py-2.5 text-right">{lang === 'uz' ? "Jami" : "Сумма"}</th>
                            <th className="px-2 py-2.5 w-10"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y atelier-border">
                          {safeArray(cart).map((item, idx) => {
                            const cKey = getCartKey(item);
                            const needsDM = Boolean(item.product.is_tobacco || item.product.requires_marking);
                            return (
                            <tr key={cKey}>
                              <td className="px-3.5 py-2.5 text-[11px] atelier-text-muted font-nums">{idx + 1}</td>
                              <td className="px-3.5 py-2.5">
                                <div className="font-semibold truncate max-w-xs">{item.product.name}</div>
                                <div className="text-[11px] atelier-text-muted font-nums flex items-center gap-2 mt-0.5">
                                  <span>{item.product.barcode}</span>
                                  {item.marking_code && <span style={{ color: 'var(--accent)' }} className="font-bold">DM ✓</span>}
                                  {needsDM && !item.marking_code && (
                                    <button type="button" onClick={() => setMarkingScanKey(cKey)} style={{ backgroundColor: 'var(--warm-bg)', color: 'var(--warm-fg)' }} className="px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                                      <Icon name="scan" size={11} /><span>DataMatrix</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-nums whitespace-nowrap">{formatMoney(item.product.sale_price)}</td>
                              <td className="px-3.5 py-2.5">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button type="button" onClick={() => updateQuantity(cKey, -1)} className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="minus" size={13} /></button>
                                  <input type="number" step="any" value={item.quantity} onChange={(e) => setItemExactQty(cKey, e.target.value)} className="w-14 atelier-input rounded-xl text-center font-bold font-nums text-xs py-1" />
                                  <button type="button" onClick={() => updateQuantity(cKey, 1)} className="w-7 h-7 rounded-full atelier-btn-primary flex items-center justify-center"><Icon name="plus" size={13} /></button>
                                </div>
                              </td>
                              <td style={{ color: 'var(--accent)' }} className="px-3.5 py-2.5 text-right font-nums font-bold whitespace-nowrap">{formatMoney(item.product.sale_price * item.quantity)}</td>
                              <td className="px-2 py-2.5 text-center">
                                <button type="button" onClick={() => removeFromCart(cKey)} className="atelier-text-muted hover:opacity-100"><Icon name="close" size={14} /></button>
                              </td>
                            </tr>
                          );})}
                        </tbody>
                      </table>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Right Checkout Panel (lg+) */}
        <div className="hidden lg:flex lg:col-span-5 xl:col-span-4 atelier-card rounded-[28px] p-4 flex-col justify-between gap-3 overflow-y-auto">
          <div className="space-y-3.5">
            <div className="atelier-subtle rounded-2xl p-4 text-center">
              <span className="text-xs font-semibold atelier-text-muted block">{lang === 'uz' ? "Jami to'lov" : "Итого к оплате"}</span>
              <div className="text-3xl font-bold font-nums mt-1 tracking-tight">{formatMoney(cartTotal)}</div>
              <div className="text-xs atelier-text-muted mt-1">{cart.length} {lang === 'uz' ? "ta mahsulot" : "поз."}</div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="atelier-text-muted">{lang === 'uz' ? "Olingan naqd:" : "Наличными:"}</span>
                <button type="button" onClick={() => setSelectedCashReceived(cartTotal)} style={{ color: 'var(--accent)' }} className="hover:underline text-xs font-semibold">
                  {lang === 'uz' ? "Aniq summa" : "Ровно"}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[10000, 20000, 50000, 100000, 200000].map((note) => (
                  <button key={note} type="button" onClick={() => setSelectedCashReceived(note)} className={`py-2 rounded-xl text-xs font-nums font-semibold ${selectedCashReceived === note ? 'atelier-btn-primary' : 'atelier-btn-soft'}`}>
                    {formatMoney(note)}
                  </button>
                ))}
                <button type="button" onClick={() => setSelectedCashReceived(cartTotal)} className={`py-2 rounded-xl text-xs font-semibold ${selectedCashReceived === cartTotal ? 'atelier-btn-primary' : 'atelier-btn-soft'}`}>
                  {lang === 'uz' ? "Aniq" : "Ровно"}
                </button>
              </div>
              {cart.length > 0 && selectedCashReceived !== null && (
                <div style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-fg)' }} className="rounded-xl p-2.5 flex justify-between text-xs font-semibold">
                  <span>{lang === 'uz' ? "Qaytim:" : "Сдача:"}</span>
                  <span className="font-nums font-bold">{formatMoney(cashChange)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={cart.length === 0 || directLoading} onClick={() => handleDirectCheckout('CASH')} className="atelier-btn-cta disabled:opacity-40 font-bold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-1.5">
                <Icon name="cash" size={16} /><span>{lang === 'uz' ? "Naqd (F5)" : "Наличные"}</span>
              </button>
              <button type="button" disabled={cart.length === 0 || directLoading} onClick={() => handleDirectCheckout('CARD')} className="atelier-btn-sky disabled:opacity-40 font-bold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-1.5">
                <Icon name="card" size={16} /><span>{lang === 'uz' ? "Karta (F6)" : "Картой"}</span>
              </button>
              <button type="button" disabled={cart.length === 0 || directLoading} onClick={() => handleDirectCheckout('DEBT')} className="atelier-btn-amber disabled:opacity-40 font-bold py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5">
                <Icon name="debts" size={15} /><span>{lang === 'uz' ? "Qarzga (F7)" : "В долг"}</span>
              </button>
              <button type="button" disabled={cart.length === 0} onClick={() => { setCheckoutInitialMethod('MIXED'); setCheckoutModalOpen(true); }} className="atelier-btn-soft disabled:opacity-40 font-semibold py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5">
                <Icon name="split" size={15} /><span>{lang === 'uz' ? "Split / Chegirma" : "Сплит / Скидка"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Clean Floating Checkout Dock */}
      <div className="lg:hidden shrink-0 atelier-card rounded-[24px] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-xs font-medium atelier-text-muted">{lang === 'uz' ? 'Jami:' : 'Итого:'}</span>
            <span className="text-xl font-bold font-nums truncate">{formatMoney(cartTotal)}</span>
            <span className="text-xs atelier-text-muted font-nums">({cart.length})</span>
          </div>
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => { setCheckoutInitialMethod('CASH'); setCheckoutModalOpen(true); }}
            className="px-3 py-1 rounded-full text-xs font-semibold atelier-btn-soft disabled:opacity-40 shrink-0 flex items-center gap-1"
          >
            <Icon name="tag" size={13} />
            <span>{lang === 'uz' ? 'Chegirma / Qaytim' : 'Скидка'}</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          <button type="button" disabled={cart.length === 0 || directLoading} onClick={() => handleDirectCheckout('CASH')} className="py-2.5 rounded-2xl atelier-btn-cta disabled:opacity-40 font-bold text-[11px] flex flex-col items-center justify-center gap-0.5">
            <Icon name="cash" size={16} />
            <span>{lang === 'uz' ? "Naqd" : "Нал"}</span>
          </button>
          <button type="button" disabled={cart.length === 0 || directLoading} onClick={() => handleDirectCheckout('CARD')} className="py-2.5 rounded-2xl atelier-btn-sky disabled:opacity-40 font-bold text-[11px] flex flex-col items-center justify-center gap-0.5">
            <Icon name="card" size={16} />
            <span>{lang === 'uz' ? "Karta" : "Карта"}</span>
          </button>
          <button type="button" disabled={cart.length === 0 || directLoading} onClick={() => handleDirectCheckout('DEBT')} className="py-2.5 rounded-2xl atelier-btn-amber disabled:opacity-40 font-bold text-[11px] flex flex-col items-center justify-center gap-0.5">
            <Icon name="debts" size={16} />
            <span>{lang === 'uz' ? "Qarz" : "В долг"}</span>
          </button>
          <button type="button" disabled={cart.length === 0 || directLoading} onClick={() => handleDirectCheckout('MIXED')} className="py-2.5 rounded-2xl atelier-btn-soft disabled:opacity-40 font-semibold text-[11px] flex flex-col items-center justify-center gap-0.5">
            <Icon name="split" size={16} />
            <span>{lang === 'uz' ? "Split" : "Сплит"}</span>
          </button>
        </div>
      </div>

      {/* Parked Carts Modal */}
      {parkedModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-3 backdrop-blur-md">
          <div className="atelier-modal rounded-[28px] w-full max-w-md p-4 sm:p-5 modal-mobile-safe">
            <div className="flex items-center justify-between pb-3 border-b atelier-border mb-3 shrink-0">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Icon name="folder" size={18} />
                <span>{lang === 'uz' ? "Saqlangan cheklar" : "Отложенные чеки"}</span>
              </h3>
              <button type="button" onClick={() => setParkedModalOpen(false)} className="w-8 h-8 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="close" size={15} /></button>
            </div>
            <div className="flex-1 min-h-0 space-y-2 overflow-y-auto pr-1">
              {safeArray(parkedCarts).map((h) => (
                <div key={h.id} className="atelier-subtle rounded-2xl p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-xs">#{h.id} ({h.timestamp})</div>
                    <div className="text-[11px] atelier-text-muted font-nums">{h.itemCount} poz • <span style={{ color: 'var(--accent)' }} className="font-bold">{formatMoney(h.total)}</span></div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => resumeParkedCart(h.id)} className="atelier-btn-cta font-bold px-3.5 py-1.5 rounded-full text-xs">{lang === 'uz' ? "Tiklash" : "Открыть"}</button>
                    <button type="button" onClick={() => removeParkedCart(h.id)} className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="close" size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {priceCheckOpen && (
        <PriceCheckModal
          token={token}
          onClose={() => setPriceCheckOpen(false)}
          onAddToCart={(prod, qty) => { addToCart(prod, qty); notify(prod.name); }}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}

      {voiceAssistantOpen && (
        <VoiceAssistantModal
          token={token}
          onClose={() => setVoiceAssistantOpen(false)}
          onAddToCart={(prod, qty) => { addToCart(prod, qty); playAudioCue('add'); }}
          onOpenScanner={() => setScannerActive(true)}
          onOpenCheckout={() => { if (cart.length > 0) setCheckoutModalOpen(true); }}
          onClearCart={clearCart}
          onOpenDebt={() => {
            if (cart.length > 0) handleDirectCheckout('DEBT');
            else setVoiceDebtOpen(true);
          }}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}

      {voiceDebtOpen && (
        <VoiceDebtModal
          token={token}
          onClose={() => setVoiceDebtOpen(false)}
          onSuccess={() => { setVoiceDebtOpen(false); }}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}

      {createProductOpen && (
        <CreateProductModal
          token={token}
          initialBarcode={typeof createProductOpen === 'string' ? createProductOpen : ''}
          onClose={() => setCreateProductOpen(false)}
          onSuccess={(newProd, opts) => {
            if (!opts?.keepOpen) setCreateProductOpen(false);
            if (newProd && newProd.name) addToCart(newProd, 1.0);
            fetchProducts();
            fetchQuickProducts();
          }}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}

      {scannerActive && (
        <CameraScannerModal
          onScan={(code) => { setScannerActive(false); processBarcode(code); }}
          onClose={() => setScannerActive(false)}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}

      {markingScanKey !== null && (
        <CameraScannerModal
          onScan={(code) => {
            const key = markingScanKey;
            setMarkingScanKey(null);
            attachMarkingToCartItem(key, code);
          }}
          onClose={() => setMarkingScanKey(null)}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}

      {checkoutModalOpen && (
        <CheckoutModal
          token={token}
          total={cartTotal}
          cart={cart}
          initialMethod={checkoutInitialMethod}
          onClose={() => setCheckoutModalOpen(false)}
          onSuccess={(receipt) => {
            setCheckoutModalOpen(false);
            playBeep();
            setCart([]);
            setSelectedCashReceived(null);
            fetchCurrentShift();
            setSuccessToast({
              receiptNumber: receipt.receipt_number,
              total: receipt.total_amount ?? cartTotal,
              change: receipt.change_given,
              method: receipt.payment_method,
              data: receipt
            });
            setTimeout(() => setSuccessToast(null), 6000);
          }}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}

      {shiftModalOpen && (
        <CashShiftModal token={token} onClose={() => setShiftModalOpen(false)} notify={notify} lang={lang} onShiftChange={fetchCurrentShift} />
      )}

      {refundModalOpen && (
        <RefundModal
          token={token}
          onClose={() => setRefundModalOpen(false)}
          onPrintReceipt={(r) => { setRefundModalOpen(false); setLastReceipt(r); }}
          notify={notify}
          lang={lang}
          onRefunded={() => { fetchCurrentShift(); fetchProducts(); }}
        />
      )}

      {lastReceipt && (
        <ReceiptModal receipt={lastReceipt} onClose={() => setLastReceipt(null)} t={t} />
      )}
    </div>
  );
}

function DebtsScreen({ token, notify, t, lang: propLang }) {
  const [debtors, setDebtors] = useState([]);
  const [summary, setSummary] = useState(null);
  const [search, setSearch] = useState('');
  const [onlyWithDebt, setOnlyWithDebt] = useState(false);
  const [sortBy, setSortBy] = useState('overdue');
  const [selectedDebtor, setSelectedDebtor] = useState(null);

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [addDebtModalOpen, setAddDebtModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [remindModalOpen, setRemindModalOpen] = useState(false);
  const [createDebtorModalOpen, setCreateDebtorModalOpen] = useState(false);
  const [voiceDebtOpen, setVoiceDebtOpen] = useState(false);
  const [ocrDebtOpen, setOcrDebtOpen] = useState(false);
  const lang = propLang || (typeof window !== "undefined" && window.pos_lang) || (typeof localStorage !== "undefined" && localStorage.getItem("pos_lang")) || "uz";

  useEffect(() => {
    fetchDebtors();
    fetchSummary();
  }, [search, onlyWithDebt]);

  const fetchDebtors = async () => {
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (search) params.append('search', search);
      if (onlyWithDebt) params.append('only_with_debt', 'true');

      const res = await fetch(`${API_BASE}/debts/debtors?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        setDebtors([]);
        return;
      }
      setDebtors(safeArray(await res.json()));
    } catch (e) {
      notify('Qarzdorlar ro\'yxatini yuklashda xatolik', 'error');
    }
  };

  const fetchSummary = async () => {
    try {
      const res = await fetch(`${API_BASE}/debts/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setSummary(await res.json());
    } catch (e) {}
  };

  const sortedDebtors = useMemo(() => {
    const list = [...safeArray(debtors)];
    if (sortBy === 'overdue') {
      return list.sort((a, b) => {
        const aOverdue = checkOverdueStatus(a.due_date, a.balance, lang);
        const bOverdue = checkOverdueStatus(b.due_date, b.balance, lang);
        if (aOverdue && !bOverdue) return -1;
        if (!aOverdue && bOverdue) return 1;
        return Number(b.balance) - Number(a.balance);
      });
    } else if (sortBy === 'max_debt') {
      return list.sort((a, b) => Number(b.balance) - Number(a.balance));
    } else if (sortBy === 'recent') {
      return list.sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0));
    } else if (sortBy === 'name') {
      return list.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));
    }
    return list;
  }, [debtors, sortBy, lang]);

  return (
    <div className="h-full flex flex-col overflow-hidden gap-2 sm:gap-3">
      {/* Pinned Top KPI + Quick Add / Voice / OCR + Search / Sort Dock */}
      <div className="shrink-0 atelier-card rounded-[24px] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] atelier-text-muted font-medium truncate">{t.totalOutstandingDebt} ({summary ? `${summary.active_debtors_with_debt}/${summary.debtors_count}` : '0/0'})</div>
            <div style={{ color: Number(summary?.total_outstanding_debt || 0) > 0 ? 'var(--danger-fg)' : 'var(--accent)' }} className="text-xl sm:text-2xl font-bold font-nums leading-tight mt-0.5">
              {summary && Number(summary.total_outstanding_debt) > 0 ? `-${formatMoney(summary.total_outstanding_debt)}` : "0 so'm"}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => setCreateDebtorModalOpen(true)} className="px-3 py-2 atelier-btn-cta font-bold rounded-2xl text-xs flex items-center gap-1">
              <Icon name="plus" size={14} /><span>{lang === 'uz' ? "Yangi" : "Новый"}</span>
            </button>
            <button type="button" onClick={() => setVoiceDebtOpen(true)} aria-label={t.voiceDebtBtn} className="px-2.5 py-2 atelier-btn-primary font-semibold rounded-2xl text-xs flex items-center gap-1" title={t.voiceDebtBtn}>
              <Icon name="mic" size={14} /><span className="hidden sm:inline">{lang === 'uz' ? "Ovoz" : "Голос"}</span>
            </button>
            <button type="button" onClick={() => setOcrDebtOpen(true)} aria-label={t.scanPaperNotebookBtn} className="px-2.5 py-2 atelier-btn-amber font-bold rounded-2xl text-xs flex items-center gap-1" title={t.scanPaperNotebookBtn}>
              <Icon name="camera" size={14} /><span className="hidden sm:inline">OCR</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex-1 flex items-center atelier-input rounded-2xl px-3">
            <span className="atelier-text-muted mr-2"><Icon name="search" size={14} /></span>
            <input
              type="text"
              placeholder={lang === 'uz' ? "Ism yoki telefon..." : "Имя или телефон..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-0 bg-transparent py-2 text-xs focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyWithDebt(!onlyWithDebt)}
            className={`px-3 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
              onlyWithDebt ? 'atelier-btn-primary' : 'atelier-btn-soft'
            }`}
          >
            {lang === 'uz' ? "Qarzdorlar" : "С долгом"}
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'overdue', label: lang === 'uz' ? "Muddati o'tgan" : "Просрочка" },
            { id: 'max_debt', label: lang === 'uz' ? "Katta" : "Крупные" },
            { id: 'recent', label: lang === 'uz' ? "Yangi" : "Свежие" },
            { id: 'name', label: "A-Z" }
          ].map(s => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSortBy(s.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition ${
                sortBy === s.id ? 'atelier-pill-active' : 'atelier-btn-soft atelier-text-muted'
              }`}
            >
              {s.label}{sortBy === s.id ? ` (${sortedDebtors.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Debtors List */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        {sortedDebtors.length === 0 ? (
          <div className="text-center py-12 text-xs atelier-text-muted">{lang === 'uz' ? "Mijozlar topilmadi" : "Клиенты не найдены"}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pb-2">
            {sortedDebtors.map((debtor) => {
              const overdue = checkOverdueStatus(debtor.due_date, debtor.balance, lang);
              const hasDebt = Number(debtor.balance) > 0;
              return (
                <div
                  key={debtor.id}
                  style={overdue?.isOverdue ? { borderColor: 'var(--danger-fg)' } : {}}
                  className="atelier-card rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-full atelier-subtle font-bold flex items-center justify-center text-xs font-nums shrink-0">
                        {getInitials(debtor.full_name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-xs truncate">{debtor.full_name}</h4>
                          <button type="button" onClick={() => { setSelectedDebtor(debtor); setEditModalOpen(true); }} className="atelier-text-muted hover:opacity-100" title="Edit">
                            <Icon name="edit" size={12} />
                          </button>
                        </div>
                        {debtor.phone && (
                          <a href={`tel:${debtor.phone}`} style={{ color: 'var(--accent)' }} className="text-[11px] font-nums inline-flex items-center gap-1 hover:underline mt-0.5">
                            <Icon name="phone" size={11} /><span>{debtor.phone}</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div style={{ color: hasDebt ? 'var(--danger-fg)' : 'var(--accent)' }} className="text-sm font-bold font-nums">
                        {hasDebt ? '-' : ''}{formatMoney(debtor.balance)}
                      </div>
                      {overdue ? (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${overdue.color}`}>{overdue.badge}</span>
                      ) : debtor.due_date ? (
                        <span className="text-[11px] atelier-text-muted">{debtor.due_date}</span>
                      ) : null}
                    </div>
                  </div>

                  {debtor.note && (
                    <div className="text-[11px] atelier-text-muted atelier-subtle px-2.5 py-1.5 rounded-xl truncate italic">
                      "{debtor.note}"
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-1.5 pt-2 border-t atelier-border">
                    <button type="button" onClick={() => { setSelectedDebtor(debtor); setPayModalOpen(true); }} className="atelier-btn-cta py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1">
                      <Icon name="check" size={12} /><span>{lang === 'uz' ? "To'lash" : "Принять"}</span>
                    </button>
                    <button type="button" onClick={() => { setSelectedDebtor(debtor); setAddDebtModalOpen(true); }} className="atelier-btn-amber py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1">
                      <Icon name="plus" size={12} /><span>{lang === 'uz' ? "Qarz" : "Долг"}</span>
                    </button>
                    <button type="button" onClick={() => { setSelectedDebtor(debtor); setRemindModalOpen(true); }} className="atelier-btn-sky py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1">
                      <Icon name="bell" size={12} /><span>{lang === 'uz' ? "Eslat" : "Напом."}</span>
                    </button>
                    <button type="button" onClick={() => { setSelectedDebtor(debtor); setHistoryModalOpen(true); }} className="atelier-btn-soft py-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1">
                      <Icon name="history" size={12} /><span>{lang === 'uz' ? "Tarix" : "Ист."}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {payModalOpen && selectedDebtor && (
        <PayDebtModal token={token} lang={lang} debtor={selectedDebtor} onClose={() => setPayModalOpen(false)} onSuccess={() => { setPayModalOpen(false); fetchDebtors(); fetchSummary(); notify(lang === 'uz' ? "Qarz to'lovi qabul qilindi!" : "Оплата долга принята!"); }} notify={notify} t={t} />
      )}
      {addDebtModalOpen && selectedDebtor && (
        <AddDebtModal token={token} lang={lang} debtor={selectedDebtor} onClose={() => setAddDebtModalOpen(false)} onSuccess={() => { setAddDebtModalOpen(false); fetchDebtors(); fetchSummary(); notify(lang === 'uz' ? "Yangi qarz yozildi!" : "Долг успешно записан!"); }} notify={notify} t={t} />
      )}
      {editModalOpen && selectedDebtor && (
        <EditDebtorModal token={token} lang={lang} debtor={selectedDebtor} onClose={() => setEditModalOpen(false)} onSuccess={() => { setEditModalOpen(false); fetchDebtors(); notify(lang === 'uz' ? "Ma'lumotlar yangilandi" : "Данные обновлены"); }} notify={notify} />
      )}
      {remindModalOpen && selectedDebtor && (
        <RemindDebtorModal debtor={selectedDebtor} onClose={() => setRemindModalOpen(false)} notify={notify} lang={lang} />
      )}
      {historyModalOpen && selectedDebtor && (
        <DebtorHistoryModal token={token} debtor={selectedDebtor} onClose={() => setHistoryModalOpen(false)} notify={notify} t={t} />
      )}
      {createDebtorModalOpen && (
        <CreateDebtorModal token={token} lang={lang} onClose={() => setCreateDebtorModalOpen(false)} onSuccess={() => { setCreateDebtorModalOpen(false); fetchDebtors(); fetchSummary(); notify(lang === 'uz' ? "Yangi mijoz qo'shildi!" : "Клиент добавлен!"); }} notify={notify} t={t} />
      )}
      {voiceDebtOpen && (
        <VoiceDebtModal token={token} onClose={() => setVoiceDebtOpen(false)} onSuccess={() => { setVoiceDebtOpen(false); fetchDebtors(); fetchSummary(); }} notify={notify} t={t} />
      )}
      {ocrDebtOpen && (
        <OcrDebtModal token={token} onClose={() => setOcrDebtOpen(false)} onSuccess={() => { setOcrDebtOpen(false); fetchDebtors(); fetchSummary(); }} notify={notify} t={t} />
      )}
    </div>
  );
}

function PrintPriceTagModal({ token, product, onClose, notify, lang = 'uz' }) {
  const [price, setPrice] = useState(String(product?.sale_price || 0));
  const [quantity, setQuantity] = useState('1');
  const [template, setTemplate] = useState('');
  const [loading, setLoading] = useState(false);

  const generateTag = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/expenses/price-tag`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ product_id: product.id, price: Number(price) || product.sale_price, quantity: Number(quantity) || 1 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      setTemplate(data.template || '');
      notify(lang === 'uz' ? "Narx yorlig'i tayyor!" : 'Ценник сформирован!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (product?.id) generateTag();
  }, [product?.id]);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-3 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-4 shadow-2xl modal-mobile-safe text-slate-800 dark:text-slate-100">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3 shrink-0">
          <h3 className="font-bold text-base">🏷️ {lang === 'uz' ? "Narx yorlig'i (Sennik)" : 'Ценник товара'}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 text-lg p-1">✕</button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 text-xs">
          <div className="bg-white text-slate-900 border-2 border-dashed border-slate-300 rounded-2xl p-4 text-center space-y-1.5 font-mono">
            <div className="font-sans font-black text-base leading-tight">{product.name}</div>
            <div className="text-[11px] text-slate-500">{product.barcode} • {product.unit}</div>
            <div className="text-3xl font-black text-emerald-700 pt-1">{formatMoney(Number(price) || 0)}</div>
          </div>

          <form onSubmit={generateTag} className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">{lang === 'uz' ? 'Narx (so\'m):' : 'Цена:'}</label>
              <input type="number" min="0" step="any" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 font-mono font-bold" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{lang === 'uz' ? 'Nusxa soni:' : 'Копий:'}</label>
              <input type="number" min="1" max="50" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 font-mono font-bold" />
            </div>
          </form>
        </div>

        <div className="flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 shrink-0">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800">{lang === 'uz' ? 'Yopish' : 'Закрыть'}</button>
          <button type="button" disabled={loading} onClick={() => {
            if (template) {
              const win = window.open('', '_blank');
              if (win) { win.document.write(template); win.document.close(); win.print(); return; }
            }
            window.print();
          }} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow">
            🖨️ {lang === 'uz' ? 'Chop etish' : 'Печать'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CatalogScreen({ token, notify, isOwner, t, lang: propLang }) {
  const lang = propLang || (typeof window !== "undefined" && window.pos_lang) || (typeof localStorage !== "undefined" && localStorage.getItem("pos_lang")) || "uz";
  const [subTab, setSubTab] = useState('products'); // 'products' | 'revision' | 'movements'
  const [createProductOpen, setCreateProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [priceTagProduct, setPriceTagProduct] = useState(null);
  const [filterScannerOpen, setFilterScannerOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [tobaccoOnly, setTobaccoOnly] = useState(false);
  const [skip, setSkip] = useState(0);
  const limit = 30;
  const csvInputRef = useRef(null);

  // Inventory Revision State
  const [acts, setActs] = useState([]);
  const [activeAct, setActiveAct] = useState(null);
  const [actSearch, setActSearch] = useState('');
  const [actScannerOpen, setActScannerOpen] = useState(false);
  const [movements, setMovements] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/products/categories/all`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then(d => setCategories(safeArray(d)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (subTab === 'products') fetchProducts();
    else if (subTab === 'revision' && isOwner) fetchActs();
    else if (subTab === 'movements' && isOwner) fetchMovements();
  }, [subTab, search, selectedCategory, lowStockOnly, expiringOnly, tobaccoOnly, skip]);

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
      if (search.trim()) params.append('search', search.trim());
      if (selectedCategory) params.append('category_id', String(selectedCategory));
      if (lowStockOnly) params.append('low_stock_only', 'true');
      if (expiringOnly) params.append('expiring_soon_only', 'true');
      if (tobaccoOnly) params.append('tobacco_only', 'true');

      const res = await fetch(`${API_BASE}/products?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) { setProducts([]); setTotal(0); return; }
      const data = await res.json();
      setProducts(safeArray(data));
      setTotal(data.total || safeArray(data).length || 0);
    } catch (e) {
      notify('Katalog yuklashda xatolik', 'error');
    }
  };

  const fetchActs = async () => {
    try {
      const res = await fetch(`${API_BASE}/inventory/acts`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setActs(safeArray(await res.json()));
    } catch (e) {}
  };

  const openAct = async (actId) => {
    try {
      const res = await fetch(`${API_BASE}/inventory/act/${actId}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setActiveAct(await res.json());
    } catch (e) {}
  };

  const createAct = async () => {
    try {
      const res = await fetch(`${API_BASE}/inventory/act`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: `Reviziya ${new Date().toLocaleDateString()}`, description: 'Mobile inventory count' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      setActiveAct(data);
      fetchActs();
      notify(lang === 'uz' ? 'Yangi reviziya akti ochildi!' : 'Акт ревизии создан!');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const scanActQty = async (productId, qty) => {
    if (!activeAct) return;
    try {
      const res = await fetch(`${API_BASE}/inventory/act/${activeAct.id}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ product_id: productId, actual_quantity: Number(qty) || 0 })
      });
      if (!res.ok) throw new Error('Xatolik');
      playAudioCue('add');
      await openAct(activeAct.id);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const applyAct = async () => {
    if (!activeAct) return;
    if (!confirm(lang === 'uz' ? "Ombordagi qoldiqlarni reviziya bo'yicha yangilaysizmi?" : 'Применить итоги ревизии к складу?')) return;
    try {
      const res = await fetch(`${API_BASE}/inventory/act/${activeAct.id}/apply`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xatolik');
      playAudioCue('success');
      notify(data.message);
      setActiveAct(null);
      fetchActs();
      fetchProducts();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const fetchMovements = async () => {
    try {
      const res = await fetch(`${API_BASE}/inventory/movements?limit=60`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setMovements(safeArray(await res.json()));
    } catch (e) {}
  };

  const toggleQuickStar = async (p) => {
    try {
      const res = await fetch(`${API_BASE}/products/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ is_quick: !p.is_quick })
      });
      if (res.ok) {
        playAudioCue('add');
        fetchProducts();
      }
    } catch (e) {}
  };

  const handleCatalogBarcode = async (code) => {
    const clean = (code || '').trim();
    if (!clean) return;
    if (!isOwner) {
      setSearch(clean);
      setSkip(0);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/products/barcode/${encodeURIComponent(clean)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const prod = await res.json();
        playAudioCue('add');
        setEditingProduct(prod);
        setSearch(clean);
        setSkip(0);
      } else {
        playAudioCue('listen');
        setCreateProductOpen({ barcode: clean, autoScan: false });
        notify(lang === 'uz' ? `Yangi shtrixkod (${clean}). Tovarni kiriting` : `Новый штрихкод (${clean}). Заполните данные`, 'info');
      }
    } catch (e) {
      setSearch(clean);
      setSkip(0);
    }
  };

  const deleteProduct = async (p) => {
    const confirmMsg = lang === 'uz' ? `Rostdan ham "${p.name}" tovarini o'chirmoqchimisiz?` : `Удалить товар "${p.name}"?`;
    if (!confirm(confirmMsg)) return;
    try {
      const res = await fetch(`${API_BASE}/products/${p.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Xatolik');
      notify(lang === 'uz' ? `"${p.name}" o'chirildi` : `"${p.name}" удален`);
      fetchProducts();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const exportCsv = async () => {
    try {
      const res = await fetch(`${API_BASE}/products/export-csv`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Export xatoligi');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `catalog_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify('CSV yuklab olindi!');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const importCsvFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch(`${API_BASE}/products/import-csv`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail?.message || data.detail || 'CSV import xatoligi');
      notify(data.message || 'CSV import qilindi!');
      fetchProducts();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const filteredActItems = useMemo(() => {
    if (!activeAct?.items) return [];
    if (!actSearch.trim()) return activeAct.items;
    const q = actSearch.toLowerCase();
    return activeAct.items.filter(it => (it.product_name || '').toLowerCase().includes(q) || (it.barcode || '').includes(q));
  }, [activeAct, actSearch]);

  return (
    <div className="h-full flex flex-col overflow-hidden gap-2 sm:gap-3">
      {/* Pinned Clean 3D Top Controls Dock (Zero Clutter, Zero Cutoffs) */}
      <div className="shrink-0 atelier-card rounded-[24px] p-2.5 sm:p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-1 atelier-subtle p-1 rounded-2xl overflow-x-auto no-scrollbar">
            <button type="button" onClick={() => setSubTab('products')} className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 shrink-0 ${subTab === 'products' ? 'atelier-pill-active' : 'atelier-text-muted'}`}>
              <Icon name="box" size={13} /><span>{lang === 'uz' ? 'Tovarlar' : 'Товары'} ({total})</span>
            </button>
            {isOwner && (
              <>
                <button type="button" onClick={() => setSubTab('revision')} className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 shrink-0 ${subTab === 'revision' ? 'atelier-pill-active' : 'atelier-text-muted'}`}>
                  <Icon name="check" size={13} /><span>{lang === 'uz' ? 'Reviziya' : 'Ревизия'}</span>
                </button>
                <button type="button" onClick={() => setSubTab('movements')} className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 shrink-0 ${subTab === 'movements' ? 'atelier-pill-active' : 'atelier-text-muted'}`}>
                  <Icon name="history" size={13} /><span>{lang === 'uz' ? 'Harakat' : 'Движение'}</span>
                </button>
              </>
            )}
          </div>

          {subTab === 'products' && isOwner && (
            <button type="button" onClick={() => setCreateProductOpen(true)} className="px-3.5 h-9 rounded-2xl atelier-btn-cta text-xs font-bold flex items-center gap-1.5 shrink-0">
              <Icon name="plus" size={15} /><span>{lang === 'uz' ? "Qo'shish" : "Добавить"}</span>
            </button>
          )}

          {subTab === 'revision' && isOwner && (
            <button type="button" onClick={createAct} className="px-3.5 h-9 rounded-2xl atelier-btn-cta text-xs font-bold shrink-0 flex items-center gap-1.5">
              <Icon name="plus" size={15} /><span>{lang === 'uz' ? 'Yangi akt' : 'Новый акт'}</span>
            </button>
          )}
        </div>

        {subTab === 'products' && (
          <>
            <div className="flex items-center gap-1.5">
              <div className="flex-1 flex items-center atelier-input rounded-2xl px-3">
                <span className="atelier-text-muted mr-2"><Icon name="search" size={15} /></span>
                <input
                  type="text"
                  placeholder={lang === 'uz' ? "Nom yoki shtrixkod..." : "Поиск товара или штрихкода..."}
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setSkip(0); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && /^[0-9A-Za-z\-]{4,64}$/.test(search.trim()) && /\d/.test(search)) {
                      e.preventDefault();
                      handleCatalogBarcode(search.trim());
                    }
                  }}
                  className="flex-1 min-w-0 bg-transparent py-2.5 text-xs focus:outline-none"
                />
              </div>
              <button type="button" onClick={() => setFilterScannerOpen(true)} className="px-3 h-9 rounded-2xl atelier-btn-primary text-xs font-bold flex items-center gap-1 shrink-0" title={lang === 'uz' ? "Skaner bilan izlash" : "Поиск камерой"}>
                <Icon name="scan" size={15} />
              </button>
              {isOwner && (
                <button type="button" onClick={() => setCreateProductOpen({ barcode: '', autoScan: true })} className="px-3 h-9 rounded-2xl atelier-btn-sky text-xs font-bold flex items-center gap-1 shrink-0" title={lang === 'uz' ? 'Ketma-ket skan' : 'Поточный скан'}>
                  <Icon name="camera" size={14} /><span className="hidden sm:inline">{lang === 'uz' ? 'Potok' : 'Поток'}</span>
                </button>
              )}
              <input ref={csvInputRef} type="file" accept=".csv" onChange={importCsvFile} className="hidden" />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button type="button" onClick={() => { setLowStockOnly(!lowStockOnly); setSkip(0); }} className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap transition ${lowStockOnly ? 'atelier-btn-amber' : 'atelier-btn-soft'}`}>
                {lang === 'uz' ? 'Kam qolgan' : 'Мало'}
              </button>
              <button type="button" onClick={() => { setExpiringOnly(!expiringOnly); setSkip(0); }} className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap transition ${expiringOnly ? 'atelier-btn-amber' : 'atelier-btn-soft'}`}>
                {lang === 'uz' ? 'Muddat' : 'Срок'}
              </button>
              <button type="button" onClick={() => { setTobaccoOnly(!tobaccoOnly); setSkip(0); }} className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap transition ${tobaccoOnly ? 'atelier-btn-primary' : 'atelier-btn-soft'}`}>
                {lang === 'uz' ? 'Markirovka' : 'Маркировка'}
              </button>
              {isOwner && (
                <>
                  <button type="button" onClick={exportCsv} className="px-2.5 py-1 rounded-full atelier-btn-soft text-[11px] font-semibold shrink-0 flex items-center gap-1 whitespace-nowrap" title="Export CSV">
                    <Icon name="download" size={12} /><span>CSV</span>
                  </button>
                  <button type="button" onClick={() => csvInputRef.current?.click()} className="px-2.5 py-1 rounded-full atelier-btn-soft text-[11px] font-semibold shrink-0 flex items-center gap-1 whitespace-nowrap" title="Import CSV">
                    <Icon name="upload" size={12} /><span>CSV</span>
                  </button>
                </>
              )}
              <span className="w-px h-4 atelier-border bg-current opacity-20 shrink-0" />
              <button type="button" onClick={() => { setSelectedCategory(null); setSkip(0); }} className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${selectedCategory === null ? 'atelier-pill-active' : 'atelier-btn-soft atelier-text-muted'}`}>
                {lang === 'uz' ? 'Hammasi' : 'Все'}
              </button>
              {safeArray(categories).map(cat => (
                <button key={cat.id} type="button" onClick={() => { setSelectedCategory(cat.id === selectedCategory ? null : cat.id); setSkip(0); }} className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${selectedCategory === cat.id ? 'atelier-pill-active' : 'atelier-btn-soft atelier-text-muted'}`}>
                  {formatCategoryName(cat.name, lang)}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Scrollable Middle Area */}
      <div className="flex-1 min-h-0 atelier-card rounded-[24px] overflow-hidden flex flex-col">
        {subTab === 'products' && (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {safeArray(products).length === 0 ? (
                <div className="h-full flex items-center justify-center p-4">
                  <div className="atelier-card rounded-[28px] p-6 w-full max-w-sm text-center space-y-4">
                    <div className="w-14 h-14 rounded-2xl atelier-btn-primary mx-auto flex items-center justify-center">
                      <Icon name="box" size={26} />
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-sm">
                        {search || selectedCategory || lowStockOnly || expiringOnly || tobaccoOnly
                          ? (lang === 'uz' ? "Bunday tovar topilmadi" : "Товары по фильтру не найдены")
                          : (lang === 'uz' ? "Katalog bo'sh" : "Каталог пока пуст")}
                      </div>
                      <p className="text-xs atelier-text-muted leading-relaxed">
                        {search || selectedCategory || lowStockOnly || expiringOnly || tobaccoOnly
                          ? (lang === 'uz' ? "Qidiruv so'zini yoki filtrlarni o'zgartirib ko'ring." : "Попробуйте сбросить фильтр или изменить запрос.")
                          : (lang === 'uz' ? "Do'kon tovarlarini kamera skaneri yoki qo'lda kiritish bilan boshlang." : "Добавьте первые товары магазина через камеру или вручную.")}
                      </p>
                    </div>
                    {isOwner && (
                      <div className="space-y-2 pt-1">
                        <button type="button" onClick={() => setCreateProductOpen({ barcode: '', autoScan: true })} className="w-full py-3 rounded-2xl atelier-btn-cta font-bold text-xs flex items-center justify-center gap-2">
                          <Icon name="scan" size={16} /><span>{lang === 'uz' ? "Kamera bilan skanerlab kiritish" : "Сканировать товары камерой"}</span>
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => setCreateProductOpen({ barcode: search.trim(), autoScan: false })} className="py-2.5 rounded-2xl atelier-btn-primary font-semibold text-xs flex items-center justify-center gap-1.5">
                            <Icon name="plus" size={15} /><span>{lang === 'uz' ? "Qo'lda" : "Вручную"}</span>
                          </button>
                          <button type="button" onClick={() => csvInputRef.current?.click()} className="py-2.5 rounded-2xl atelier-btn-soft font-semibold text-xs flex items-center justify-center gap-1.5">
                            <Icon name="upload" size={14} /><span>CSV</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Mobile Cards (< md) */}
              <div className="block md:hidden divide-y atelier-border">
                {safeArray(products).map((p) => (
                  <div key={p.id} className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-xs flex items-center gap-1.5">
                          {isOwner && (
                            <button type="button" onClick={() => toggleQuickStar(p)} style={{ color: p.is_quick ? 'var(--accent)' : 'var(--text-muted)' }} className={p.is_quick ? 'opacity-100' : 'opacity-35'} title="Tezkor kassa">
                              <Icon name="bolt" size={14} />
                            </button>
                          )}
                          <span className="truncate">{p.name}</span>
                        </div>
                        <div className="text-[11px] font-nums atelier-text-muted mt-0.5 truncate">
                          {p.barcode} • {formatCategoryName(p.category_name, lang)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div style={{ color: 'var(--accent)' }} className="font-nums font-bold text-xs">{formatMoney(p.sale_price)}</div>
                        <div style={{ color: p.is_low_stock ? 'var(--danger-fg)' : 'var(--text-muted)' }} className="font-nums text-[11px] font-semibold">
                          {p.stock_quantity} {p.unit}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t atelier-border text-[10px]">
                      <div className="flex items-center gap-1 flex-wrap">
                        {isOwner && p.purchase_price !== null && (
                          <span className="font-nums atelier-text-muted">{lang === 'uz' ? 'Kirim:' : 'Зак:'} {formatMoney(p.purchase_price)}</span>
                        )}
                        {(p.is_tobacco || p.requires_marking) && (
                          <span style={{ backgroundColor: 'var(--warm-bg)', color: 'var(--warm-fg)' }} className="px-2 py-0.5 rounded-full font-semibold">DataMatrix</span>
                        )}
                        <span style={p.ikpu_valid ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-fg)' } : {}} className={`px-2 py-0.5 rounded-full font-nums font-semibold ${p.ikpu_valid ? '' : 'atelier-subtle atelier-text-muted'}`}>
                          {p.ikpu_valid ? 'ИКПУ ✓' : 'Без ИКПУ'}
                        </span>
                        {p.expiry_date && (
                          <span className="px-2 py-0.5 rounded-full font-semibold atelier-subtle">
                            {p.expiry_date}
                          </span>
                        )}
                      </div>
                      {isOwner && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => setPriceTagProduct(p)} className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="tag" size={13} /></button>
                          <button type="button" onClick={() => setEditingProduct(p)} className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="edit" size={13} /></button>
                          <button type="button" onClick={() => deleteProduct(p)} style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-fg)' }} className="w-7 h-7 rounded-full flex items-center justify-center"><Icon name="trash" size={13} /></button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= md) */}
              <table className="hidden md:table w-full text-left text-xs">
                <thead className="atelier-subtle atelier-text-muted font-semibold border-b atelier-border sticky top-0 z-10">
                  <tr>
                    <th className="px-3.5 py-2.5"><Icon name="bolt" size={13} /></th>
                    <th className="px-3.5 py-2.5">{t.colBarcode}</th>
                    <th className="px-3.5 py-2.5">{t.colName}</th>
                    {isOwner && <th className="px-3.5 py-2.5 text-right">{t.colPurchasePrice}</th>}
                    <th className="px-3.5 py-2.5 text-right">{t.colSalePrice}</th>
                    <th className="px-3.5 py-2.5 text-right">{t.colStock}</th>
                    <th className="px-3.5 py-2.5 text-center">{lang === 'uz' ? 'Muddat' : 'Срок'}</th>
                    {isOwner && <th className="px-3.5 py-2.5 text-center">{t.colActions}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y atelier-border">
                  {safeArray(products).map((p) => (
                    <tr key={p.id}>
                      <td className="px-3.5 py-2.5">
                        {isOwner && <button type="button" onClick={() => toggleQuickStar(p)} style={{ color: p.is_quick ? 'var(--accent)' : 'var(--text-muted)' }} className={p.is_quick ? 'opacity-100' : 'opacity-30'}><Icon name="bolt" size={14} /></button>}
                      </td>
                      <td className="px-3.5 py-2.5 font-nums text-[11px] atelier-text-muted">{p.barcode}</td>
                      <td className="px-3.5 py-2.5 font-semibold">{p.name}</td>
                      {isOwner && <td className="px-3.5 py-2.5 text-right font-nums atelier-text-muted">{formatMoney(p.purchase_price)}</td>}
                      <td style={{ color: 'var(--accent)' }} className="px-3.5 py-2.5 text-right font-bold font-nums">{formatMoney(p.sale_price)}</td>
                      <td style={{ color: p.is_low_stock ? 'var(--danger-fg)' : 'var(--text-main)' }} className="px-3.5 py-2.5 text-right font-nums font-bold">{p.stock_quantity} {p.unit}</td>
                      <td className="px-3.5 py-2.5 text-center text-[11px]">
                        {p.expiry_date ? (
                          <span className="px-2 py-0.5 rounded-full font-semibold atelier-subtle">{p.expiry_date}</span>
                        ) : '—'}
                      </td>
                      {isOwner && (
                        <td className="px-3.5 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button type="button" onClick={() => setPriceTagProduct(p)} className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="tag" size={13} /></button>
                            <button type="button" onClick={() => setEditingProduct(p)} className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="edit" size={13} /></button>
                            <button type="button" onClick={() => deleteProduct(p)} style={{ color: 'var(--danger-fg)' }} className="w-7 h-7 rounded-full atelier-btn-soft flex items-center justify-center"><Icon name="trash" size={13} /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
                </>
              )}
            </div>

            {/* Pinned Compact Pagination Footer */}
            <div className="shrink-0 px-3.5 py-2 border-t atelier-border flex items-center justify-between text-xs atelier-text-muted">
              <span className="font-nums text-[11px]">{skip + 1}–{Math.min(skip + limit, total)} / {total}</span>
              <div className="flex gap-1.5">
                <button type="button" disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - limit))} className="px-3 py-1 rounded-full atelier-btn-soft disabled:opacity-40 font-bold">←</button>
                <button type="button" disabled={skip + limit >= total} onClick={() => setSkip(skip + limit)} className="px-3 py-1 rounded-full atelier-btn-soft disabled:opacity-40 font-bold">→</button>
              </div>
            </div>
          </>
        )}

        {subTab === 'revision' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-3 space-y-2">
            {!activeAct ? (
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                {acts.length === 0 ? (
                  <div className="text-center py-10 text-xs atelier-text-muted">{lang === 'uz' ? "Hozircha reviziya aktlari yo'q. Yangi akt oching." : "Актов ревизии пока нет."}</div>
                ) : (
                  acts.map(a => (
                    <div key={a.id} onClick={() => openAct(a.id)} className="p-3 rounded-2xl atelier-subtle flex items-center justify-between cursor-pointer hover:opacity-90">
                      <div>
                        <div className="font-semibold text-xs">{a.name} ({a.act_number})</div>
                        <div className="text-[11px] atelier-text-muted font-nums">{a.total_products} SKU • +{a.surpluses} / -{a.deficits}</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold atelier-pill-active">{a.status}</span>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <>
                <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b atelier-border">
                  <button type="button" onClick={() => setActiveAct(null)} className="px-3 py-1.5 rounded-full atelier-btn-soft text-xs font-semibold">← {lang === 'uz' ? 'Orqaga' : 'Назад'}</button>
                  <input type="text" placeholder="Shtrixkod / nom..." value={actSearch} onChange={(e) => setActSearch(e.target.value)} className="flex-1 min-w-0 atelier-input rounded-2xl px-3 py-1.5 text-xs" />
                  <button type="button" onClick={() => setActScannerOpen(true)} className="w-8 h-8 atelier-btn-primary rounded-full flex items-center justify-center"><Icon name="scan" size={14} /></button>
                  {activeAct.status !== 'APPLIED' && (
                    <button type="button" onClick={applyAct} className="px-3 py-1.5 atelier-btn-cta rounded-full text-xs font-bold flex items-center gap-1"><Icon name="check" size={13} /><span>{lang === 'uz' ? "Qo'llash" : "Применить"}</span></button>
                  )}
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto divide-y atelier-border">
                  {filteredActItems.slice(0, 80).map(it => (
                    <div key={it.product_id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate">{it.product_name}</div>
                        <div className="text-[10px] font-nums atelier-text-muted">{lang === 'uz' ? 'Hisobda:' : 'Учет:'} {it.recorded_quantity} {it.unit} {it.difference !== 0 && `(${it.difference > 0 ? '+' : ''}${it.difference})`}</div>
                      </div>
                      <input
                        type="number"
                        step="any"
                        disabled={activeAct.status === 'APPLIED'}
                        defaultValue={it.actual_quantity}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== Number(it.actual_quantity)) scanActQty(it.product_id, e.target.value);
                        }}
                        className="w-20 atelier-input rounded-xl px-2 py-1 text-center font-nums font-bold"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {subTab === 'movements' && (
          <div className="flex-1 min-h-0 overflow-y-auto divide-y atelier-border p-3">
            {movements.length === 0 ? (
              <div className="text-center py-10 text-xs atelier-text-muted">{lang === 'uz' ? "Harakatlar tarixi bo'sh" : "История движений пуста"}</div>
            ) : (
              movements.map(m => (
                <div key={m.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate">{m.product_name}</div>
                    <div className="text-[10px] atelier-text-muted">{m.movement_type} • {m.reference_id || ''} • {new Date(m.created_at).toLocaleString()}</div>
                  </div>
                  <div className="text-right font-nums shrink-0">
                    <div style={{ color: m.quantity_delta >= 0 ? 'var(--accent)' : 'var(--danger-fg)' }} className="font-bold">
                      {m.quantity_delta >= 0 ? '+' : ''}{m.quantity_delta}
                    </div>
                    <div className="text-[10px] atelier-text-muted">{m.previous_stock} → {m.new_stock}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {createProductOpen && (
        <CreateProductModal
          token={token}
          initialBarcode={typeof createProductOpen === 'object' ? (createProductOpen.barcode || '') : ''}
          autoScanOnMount={typeof createProductOpen === 'object' ? Boolean(createProductOpen.autoScan) : false}
          onClose={() => setCreateProductOpen(false)}
          onSuccess={(_, opts) => {
            if (!opts?.keepOpen) setCreateProductOpen(false);
            fetchProducts();
          }}
          notify={notify}
          t={t}
          lang={lang}
        />
      )}
      {editingProduct && (
        <EditProductModal token={token} product={editingProduct} onClose={() => setEditingProduct(null)} onSuccess={() => { setEditingProduct(null); fetchProducts(); }} notify={notify} t={t} lang={lang} />
      )}
      {priceTagProduct && (
        <PrintPriceTagModal token={token} product={priceTagProduct} onClose={() => setPriceTagProduct(null)} notify={notify} lang={lang} />
      )}
      {filterScannerOpen && (
        <CameraScannerModal onScan={(code) => { setFilterScannerOpen(false); handleCatalogBarcode(code); }} onClose={() => setFilterScannerOpen(false)} notify={notify} t={t} lang={lang} />
      )}
      {actScannerOpen && (
        <CameraScannerModal onScan={(code) => { setActScannerOpen(false); setActSearch(code); }} onClose={() => setActScannerOpen(false)} notify={notify} t={t} lang={lang} />
      )}
    </div>
  );
}

function OperationsHubScreen({ token, notify, t, lang: propLang, initialSection = 'suppliers' }) {
  const lang = propLang || (typeof window !== "undefined" && window.pos_lang) || (typeof localStorage !== "undefined" && localStorage.getItem("pos_lang")) || "uz";
  const [section, setSection] = useState(initialSection); // 'suppliers' | 'invoices' | 'expenses'
  const [suppliers, setSuppliers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [catalogSample, setCatalogSample] = useState([]);
  const [createSupplierModalOpen, setCreateSupplierModalOpen] = useState(false);
  const [createInvoiceModalOpen, setCreateInvoiceModalOpen] = useState(false);
  const [payInvoiceModalOpen, setPayInvoiceModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [ocrInvoiceOpen, setOcrInvoiceOpen] = useState(false);
  const [reconciliationSupplier, setReconciliationSupplier] = useState(null);
  const [searchSupplier, setSearchSupplier] = useState('');
  const [createExpenseOpen, setCreateExpenseOpen] = useState(false);
  const [isSpoilageMode, setIsSpoilageMode] = useState(false);

  const loadAll = () => {
    fetch(`${API_BASE}/suppliers`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.ok ? r.json() : []).then(d => setSuppliers(safeArray(d))).catch(() => {});
    fetch(`${API_BASE}/suppliers/invoices`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.ok ? r.json() : []).then(d => setInvoices(safeArray(d))).catch(() => {});
    fetch(`${API_BASE}/expenses`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.ok ? r.json() : []).then(d => setExpenses(safeArray(d))).catch(() => {});
    fetch(`${API_BASE}/products?limit=2000`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.ok ? r.json() : []).then(d => setCatalogSample(safeArray(d))).catch(() => {});
  };

  useEffect(() => { loadAll(); }, []);

  const filteredSuppliers = safeArray(suppliers).filter(s => {
    if (!searchSupplier.trim()) return true;
    const q = searchSupplier.toLowerCase();
    return (s.name || '').toLowerCase().includes(q) || (s.phone || '').includes(q);
  });

  return (
    <div className="h-full flex flex-col overflow-hidden gap-2 sm:gap-3">
      {/* Pinned Operations Header */}
      <div className="shrink-0 atelier-card rounded-[24px] p-2.5 sm:p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 atelier-subtle p-1 rounded-2xl overflow-x-auto no-scrollbar">
            <button type="button" onClick={() => setSection('suppliers')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${section === 'suppliers' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <Icon name="truck" size={13} /><span>{lang === 'uz' ? "Ta'minotchi" : 'Поставщики'} ({suppliers.length})</span>
            </button>
            <button type="button" onClick={() => setSection('invoices')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${section === 'invoices' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <Icon name="box" size={13} /><span>{lang === 'uz' ? 'Faktura' : 'Накладные'} ({invoices.length})</span>
            </button>
            <button type="button" onClick={() => setSection('expenses')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${section === 'expenses' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <Icon name="receipt" size={13} /><span>{lang === 'uz' ? 'Xarajat' : 'Расходы'} ({expenses.length})</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          {section === 'suppliers' && (
            <div className="flex-1 flex items-center atelier-input rounded-2xl px-3">
              <span className="atelier-text-muted mr-2"><Icon name="search" size={14} /></span>
              <input type="text" placeholder={lang === 'uz' ? "Qidiruv..." : "Поиск..."} value={searchSupplier} onChange={(e) => setSearchSupplier(e.target.value)} className="flex-1 min-w-0 bg-transparent py-2 text-xs focus:outline-none" />
            </div>
          )}
          <div className="flex items-center gap-1.5 ml-auto shrink-0">
            {section !== 'expenses' ? (
              <>
                <button type="button" onClick={() => setCreateSupplierModalOpen(true)} className="px-3 py-2 rounded-full atelier-btn-soft text-xs font-semibold flex items-center gap-1"><Icon name="plus" size={13} /><span>{lang === 'uz' ? "Ta'minotchi" : "Поставщик"}</span></button>
                <button type="button" onClick={() => setOcrInvoiceOpen(true)} className="px-3 py-2 rounded-full atelier-btn-soft text-xs font-semibold flex items-center gap-1"><Icon name="camera" size={13} /><span>OCR</span></button>
                <button type="button" onClick={() => setCreateInvoiceModalOpen(true)} className="px-3.5 py-2 rounded-full atelier-btn-cta text-xs font-bold flex items-center gap-1"><Icon name="plus" size={13} /><span>{lang === 'uz' ? 'Faktura' : 'Приход'}</span></button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => { setIsSpoilageMode(true); setCreateExpenseOpen(true); }} style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-fg)' }} className="px-3 py-2 rounded-full text-xs font-semibold flex items-center gap-1"><Icon name="alert" size={13} /><span>{lang === 'uz' ? 'Spisanie' : 'Списание'}</span></button>
                <button type="button" onClick={() => { setIsSpoilageMode(false); setCreateExpenseOpen(true); }} className="px-3.5 py-2 rounded-full atelier-btn-cta text-xs font-bold flex items-center gap-1"><Icon name="plus" size={13} /><span>{lang === 'uz' ? 'Xarajat' : 'Расход'}</span></button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        {section === 'suppliers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pb-2">
            {filteredSuppliers.map((s) => (
              <div key={s.id} className="atelier-card rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-xs truncate">{s.name}</h3>
                    {s.phone && (
                      <a href={`tel:${s.phone}`} style={{ color: 'var(--accent)' }} className="text-[11px] font-nums inline-flex items-center gap-1 mt-0.5 hover:underline">
                        <Icon name="phone" size={11} /><span>{s.phone}</span>
                      </a>
                    )}
                  </div>
                  <span style={{ color: s.current_debt > 0 ? 'var(--warm-fg)' : 'var(--accent)' }} className="text-xs font-bold font-nums">
                    {formatMoney(s.current_debt || 0)}
                  </span>
                </div>
                <div className="flex gap-1.5 pt-2 border-t atelier-border">
                  <button type="button" onClick={() => setReconciliationSupplier(s)} className="flex-1 atelier-btn-soft py-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1">
                    <Icon name="receipt" size={13} /><span>{lang === 'uz' ? 'Sverka' : 'Сверка'}</span>
                  </button>
                  <button type="button" onClick={() => setCreateInvoiceModalOpen(true)} className="atelier-btn-cta px-3.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1">
                    <Icon name="plus" size={13} /><span>{lang === 'uz' ? 'Kirim' : 'Приход'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {section === 'invoices' && (
          <div className="atelier-card rounded-[24px] overflow-hidden divide-y atelier-border">
            {safeArray(invoices).map((inv) => (
              <div key={inv.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">№ {inv.invoice_number} • {inv.supplier_name}</div>
                  <div className="text-[11px] font-nums atelier-text-muted mt-0.5">
                    {lang === 'uz' ? 'Jami:' : 'Сумма:'} {formatMoney(inv.total_amount)} • {lang === 'uz' ? 'Qarz:' : 'Долг:'} <span style={{ color: inv.debt_to_supplier > 0 ? 'var(--warm-fg)' : 'var(--accent)' }} className="font-bold">{formatMoney(inv.debt_to_supplier)}</span>
                  </div>
                </div>
                {inv.debt_to_supplier > 0 && (
                  <button type="button" onClick={() => { setSelectedInvoice(inv); setPayInvoiceModalOpen(true); }} className="px-3.5 py-1.5 rounded-full atelier-btn-cta font-bold text-[11px] shrink-0">
                    {lang === 'uz' ? "To'lash" : 'Оплатить'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {section === 'expenses' && (
          <div className="atelier-card rounded-[24px] overflow-hidden divide-y atelier-border">
            {safeArray(expenses).map((exp) => (
              <div key={exp.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] atelier-subtle">{expenseCategoryName(exp.category, lang)}</span>
                    <span className="truncate">{exp.description}</span>
                  </div>
                  <div className="text-[11px] atelier-text-muted font-nums mt-0.5">
                    {new Date(exp.expense_date).toLocaleDateString()} {exp.product_name ? `• ${exp.product_name} (${exp.spoilage_quantity})` : ''}
                  </div>
                </div>
                <div style={{ color: 'var(--danger-fg)' }} className="font-nums font-bold shrink-0">-{formatMoney(exp.amount)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {createSupplierModalOpen && <CreateSupplierModal token={token} lang={lang} onClose={() => setCreateSupplierModalOpen(false)} onSuccess={() => { setCreateSupplierModalOpen(false); loadAll(); notify('Saved'); }} notify={notify} t={t} />}
      {ocrInvoiceOpen && <OcrInvoiceModal token={token} suppliers={suppliers} catalogSample={catalogSample} onClose={() => setOcrInvoiceOpen(false)} onSuccess={() => { setOcrInvoiceOpen(false); loadAll(); notify('Saved'); }} notify={notify} t={t} lang={lang} />}
      {createInvoiceModalOpen && <CreateInvoiceModal token={token} lang={lang} suppliers={suppliers} catalogSample={catalogSample} onClose={() => setCreateInvoiceModalOpen(false)} onSuccess={() => { setCreateInvoiceModalOpen(false); loadAll(); notify('Saved'); }} notify={notify} t={t} />}
      {payInvoiceModalOpen && selectedInvoice && <PayInvoiceModal token={token} lang={lang} invoice={selectedInvoice} onClose={() => setPayInvoiceModalOpen(false)} onSuccess={() => { setPayInvoiceModalOpen(false); loadAll(); notify('Paid'); }} notify={notify} t={t} />}
      {reconciliationSupplier && <SupplierReconciliationModal token={token} supplierId={reconciliationSupplier.id} onClose={() => setReconciliationSupplier(null)} notify={notify} lang={lang} t={t} />}
      {createExpenseOpen && <CreateExpenseModal token={token} lang={lang} catalogSample={catalogSample} isSpoilage={isSpoilageMode} onClose={() => setCreateExpenseOpen(false)} onSuccess={() => { setCreateExpenseOpen(false); loadAll(); notify('Saved'); }} notify={notify} t={t} />}
    </div>
  );
}

function SuppliersScreen(props) { return <OperationsHubScreen {...props} initialSection="suppliers" />; }
function ExpensesScreen(props) { return <OperationsHubScreen {...props} initialSection="expenses" />; }

// ------------------- CREATE EXPENSE MODAL -------------------
function CreateExpenseModal({ token, catalogSample, isSpoilage, onClose, onSuccess, notify, t, lang }) {
  const [category, setCategory] = useState(isSpoilage ? 'SPOILAGE' : 'RENT');
  const [amount, setAmount] = useState(isSpoilage ? '' : 500000);
  const [description, setDescription] = useState(isSpoilage ? (lang === 'ru' ? 'Товар с истёкшим сроком годности' : 'Yaroqlilik muddati o\'tgan mahsulot') : (lang === 'ru' ? 'Текущие расходы' : 'Oylik xarajat'));
  const [productId, setProductId] = useState(catalogSample.length > 0 ? catalogSample[0].id : '');
  const [spoilageQuantity, setSpoilageQuantity] = useState(5);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        category,
        amount: amount ? Number(amount) : null,
        description: description.trim(),
        product_id: isSpoilage ? Number(productId) : null,
        spoilage_quantity: isSpoilage ? Number(spoilageQuantity) : null
      };

      const res = await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Xarajatni saqlashda xatolik');
      onSuccess(data);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 backdrop-blur-sm">
      <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-sm p-5 shadow-2xl text-slate-800 dark:text-slate-100">
        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-3">
          {isSpoilage ? t.spoilageBtn : t.addExpenseBtn}
        </h3>

        <div className="space-y-3">
          {!isSpoilage && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{t.expenseCategoryLabel}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {['RENT', 'UTILITIES', 'SALARY', 'TAXES', 'TRANSPORT', 'OTHER'].map((value) => <option key={value} value={value}>{expenseCategoryName(value, lang)}</option>)}
              </select>
            </div>
          )}

          {isSpoilage && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{t.spoilageProductLabel}</label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  required
                >
                  {safeArray(catalogSample).map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.stock_quantity} {p.unit})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{t.spoilageQtyLabel}</label>
                <input
                  type="number"
                  step="any"
                  value={spoilageQuantity}
                  onChange={(e) => setSpoilageQuantity(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold font-mono text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {t.expenseAmountLabel} {isSpoilage && (lang === 'ru' ? '(необязательно, рассчитывается по себестоимости)' : '(ixtiyoriy, tannarxdan avtomatik hisoblanadi)')}
            </label>
            <input
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold font-mono text-slate-900 dark:text-slate-100"
              required={!isSpoilage}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{t.expenseDescLabel}</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              required
            />
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 py-2.5 rounded-xl text-xs font-semibold">
            {t.cancelBtn}
          </button>
          <button type="submit" disabled={loading} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl text-xs font-bold shadow">
            {loading ? t.saving : t.saveBtn}
          </button>
        </div>
      </form>
    </div>
  );
}

// ------------------- ACCOUNTING & ANALYTICS DASHBOARD -------------------
function AnalyticsScreen({ token, notify, t, onOpenFamilyModal }) {
  const lang = (typeof window !== 'undefined' && window.pos_lang) || (typeof localStorage !== 'undefined' && localStorage.getItem('pos_lang')) || 'uz';
  const [subView, setSubView] = useState('finance'); // 'finance' | 'staff' | 'insights' | 'tax' | 'telegram'
  const [period, setPeriod] = useState('today');
  const [selectedDate, setSelectedDate] = useState('');
  const [data, setData] = useState(null);
  const [staffReport, setStaffReport] = useState(null);
  const [expandedStaffId, setExpandedStaffId] = useState(null);
  const [insights, setInsights] = useState(null);
  const [taxReport, setTaxReport] = useState(null);
  const [tgStatus, setTgStatus] = useState(null);
  const [tgToken, setTgToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [tgSending, setTgSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [viewingDayDetails, setViewingDayDetails] = useState(null);

  useEffect(() => {
    if (subView === 'finance') fetchDashboard();
    else if (subView === 'staff') fetchStaffReport();
    else if (subView === 'insights') fetchInsights();
    else if (subView === 'tax') fetchTaxReport();
    else if (subView === 'telegram') fetchTgStatus();
  }, [subView, period, selectedDate]);

  const fetchStaffReport = async () => {
    setLoading(true);
    try {
      const url = selectedDate
        ? `${API_BASE}/analytics/staff-report?period=custom&selected_date=${selectedDate}`
        : `${API_BASE}/analytics/staff-report?period=${period}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setStaffReport(await res.json());
    } catch (e) {
      notify(lang === 'uz' ? 'Xodimlar hisobotini yuklashda xatolik' : 'Ошибка загрузки отчёта по сотрудникам', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchTaxReport = async () => {
    setLoading(true);
    try {
      const p = period === 'all' ? 'year' : (period === 'custom' ? 'month' : period);
      const url = selectedDate
        ? `${API_BASE}/tax/report?period=custom&selected_date=${selectedDate}`
        : `${API_BASE}/tax/report?period=${p}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setTaxReport(await res.json());
    } catch (e) {
      notify(lang === 'uz' ? 'Soliq hisobotini yuklashda xatolik' : 'Ошибка загрузки налогового отчёта', 'error');
    } finally {
      setLoading(false);
    }
  };

  const downloadTaxCsv = async () => {
    try {
      const p = period === 'all' ? 'year' : (period === 'custom' ? 'month' : period);
      const res = await fetch(`${API_BASE}/tax/export-csv?period=${p}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('CSV error');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soliq_tax_${p}_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify(lang === 'uz' ? 'Soliq CSV yuklab olindi!' : 'Налоговый реестр CSV скачан!');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const sendTaxToTelegram = async () => {
    setTgSending(true);
    try {
      const p = period === 'all' ? 'year' : (period === 'custom' ? 'month' : period);
      const res = await fetch(`${API_BASE}/tax/send-telegram?period=${p}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      notify(d.message || 'Yuborildi!');
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setTgSending(false);
    }
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const url = selectedDate
        ? `${API_BASE}/analytics/dashboard?period=custom&date=${selectedDate}`
        : `${API_BASE}/analytics/dashboard?period=${period}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setData(await res.json());
    } catch (e) {
      notify('Hisobotni yuklashda xatolik', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchInsights = async () => {
    setLoading(true);
    try {
      const p = period === 'custom' ? 'month' : period;
      const res = await fetch(`${API_BASE}/ai/insights?period=${p}&lang=${lang}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setInsights(await res.json());
    } catch (e) {} finally {
      setLoading(false);
    }
  };

  const fetchTgStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/telegram/status`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const d = await res.json();
        setTgStatus(d);
        if (d.owner_chat_id) setTgChatId(String(d.owner_chat_id));
      }
    } catch (e) {}
  };

  const saveTgSettings = async (e) => {
    e.preventDefault();
    setTgSending(true);
    try {
      const res = await fetch(`${API_BASE}/telegram/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ bot_token: tgToken.trim(), owner_chat_id: Number(tgChatId) })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      notify(d.message);
      setTgToken('');
      fetchTgStatus();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setTgSending(false);
    }
  };

  const triggerTgAction = async (endpoint) => {
    setTgSending(true);
    try {
      const res = await fetch(`${API_BASE}/telegram/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({})
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Xatolik');
      notify(d.message || 'Yuborildi!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setTgSending(false);
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden gap-2 sm:gap-3">
      {/* Pinned Period & View Switcher */}
      <div className="shrink-0 atelier-card rounded-[24px] p-2.5 sm:p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 atelier-subtle p-1 rounded-2xl overflow-x-auto no-scrollbar">
            <button type="button" onClick={() => setSubView('finance')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${subView === 'finance' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <Icon name="chart" size={13} /><span>{lang === 'uz' ? 'Moliya' : 'Финансы'}</span>
            </button>
            <button type="button" onClick={() => setSubView('staff')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${subView === 'staff' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <Icon name="user" size={13} /><span>{lang === 'uz' ? 'Xodimlar' : 'Сотрудники'}</span>
            </button>
            <button type="button" onClick={() => setSubView('insights')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${subView === 'insights' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <Icon name="sparkles" size={13} /><span>AI</span>
            </button>
            <button type="button" onClick={() => setSubView('tax')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${subView === 'tax' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <Icon name="shield" size={13} /><span>{lang === 'uz' ? 'Soliq' : 'Налог'}</span>
            </button>
            <button type="button" onClick={() => setSubView('telegram')} className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap flex items-center gap-1 ${subView === 'telegram' ? 'atelier-card shadow-sm' : 'atelier-text-muted'}`}>
              <span>TG</span>
            </button>
          </div>

          {subView === 'tax' && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={downloadTaxCsv} className="px-3 py-1.5 rounded-full atelier-btn-soft text-[11px] font-semibold flex items-center gap-1">
                <Icon name="download" size={12} /><span>CSV</span>
              </button>
              <button type="button" disabled={tgSending} onClick={sendTaxToTelegram} className="px-3 py-1.5 rounded-full atelier-btn-primary text-[11px] font-semibold">TG</button>
            </div>
          )}

          {(subView === 'finance' || subView === 'staff') && (
            <div className="flex items-center gap-1.5 shrink-0">
              {subView === 'staff' && onOpenFamilyModal && (
                <button type="button" onClick={onOpenFamilyModal} className="px-3 py-1.5 rounded-full atelier-btn-primary text-[11px] font-semibold">
                  {lang === 'uz' ? 'Oila / PIN' : 'Семья / ПИН'}
                </button>
              )}
              <div className="flex items-center gap-1 atelier-input rounded-2xl px-2.5 py-1">
                <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-transparent text-[11px] font-semibold outline-none" />
                {selectedDate && <button type="button" onClick={() => setSelectedDate('')} style={{ color: 'var(--danger-fg)' }} className="text-xs font-bold"><Icon name="close" size={12} /></button>}
              </div>
            </div>
          )}
        </div>

        {subView !== 'telegram' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'today', label: t.periodToday },
              { id: 'week', label: t.periodWeek },
              { id: 'month', label: t.periodMonth },
              ...(subView === 'tax' ? [{ id: 'quarter', label: lang === 'uz' ? 'Kvartal' : 'Квартал' }] : []),
              { id: 'all', label: t.periodAll }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setSelectedDate(''); setPeriod(item.id); }}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition ${
                  period === item.id && !selectedDate ? 'atelier-pill-active' : 'atelier-btn-soft atelier-text-muted'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Analytics Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2.5 pb-2">
        {subView === 'finance' && (loading || !data ? (
          <div className="py-16 text-center text-xs atelier-text-muted">{t.processing}</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">{t.kpiRevenue}</div>
                <div style={{ color: 'var(--accent)' }} className="text-lg sm:text-xl font-bold font-nums mt-0.5">{formatMoney(data.revenue)}</div>
                <div className="text-[11px] atelier-text-muted font-nums mt-0.5">{data.sales_count} {t.kpiReceiptsCount} • {formatMoney(data.average_receipt)}</div>
              </div>
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">{t.kpiNetProfit}</div>
                <div style={{ color: data.net_profit >= 0 ? 'var(--accent)' : 'var(--danger-fg)' }} className="text-lg sm:text-xl font-bold font-nums mt-0.5">{formatMoney(data.net_profit)}</div>
                <div className="text-[11px] atelier-text-muted font-nums mt-0.5">{t.kpiMarginPct} {data.margin_percentage}%</div>
              </div>
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">{t.kpiCogs}</div>
                <div className="text-base sm:text-lg font-bold font-nums mt-0.5">{formatMoney(data.cogs)}</div>
                <div className="text-[11px] atelier-text-muted font-nums mt-0.5">{t.kpiGrossMargin}: {formatMoney(data.gross_margin)}</div>
              </div>
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">{t.kpiCustomerDebt}</div>
                <div style={{ color: 'var(--warm-fg)' }} className="text-base sm:text-lg font-bold font-nums mt-0.5">{formatMoney(data.customer_debt_outstanding)}</div>
                <div style={{ color: 'var(--danger-fg)' }} className="text-[11px] font-semibold mt-0.5">{data.low_stock_count} {lang === 'uz' ? 'kam tovar' : 'мало на складе'}</div>
              </div>
            </div>

            {!selectedDate && (period === 'week' || period === 'month') && data.daily_breakdown?.length > 0 && (
              <div className="atelier-card rounded-[24px] p-3.5">
                <h3 className="font-bold text-xs mb-2">{lang === 'uz' ? 'Kunlik hisobot (bosing)' : 'По дням (нажмите для деталей)'}</h3>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {safeArray(data.daily_breakdown).map((day) => (
                    <button key={day.date} type="button" onClick={() => setViewingDayDetails(day.date)} className="shrink-0 p-2.5 rounded-2xl atelier-subtle text-left min-w-[110px] hover:opacity-90">
                      <div className="text-[11px] font-semibold atelier-text-muted font-nums">{day.date.slice(5)} ({day.sales_count})</div>
                      <div style={{ color: 'var(--accent)' }} className="text-xs font-bold font-nums mt-0.5">{formatMoney(day.revenue)}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="atelier-card rounded-[24px] p-3.5 space-y-2 text-xs">
                <h3 className="font-bold">{t.paymentsBreakdownTitle}</h3>
                <div className="flex justify-between p-2.5 rounded-2xl atelier-subtle"><span className="flex items-center gap-1.5"><Icon name="cash" size={14} />{t.methodCash}</span><span style={{ color: 'var(--accent)' }} className="font-nums font-bold">{formatMoney(data.cash_total)}</span></div>
                <div className="flex justify-between p-2.5 rounded-2xl atelier-subtle"><span className="flex items-center gap-1.5"><Icon name="card" size={14} />{t.methodCard}</span><span className="font-nums font-bold">{formatMoney(data.card_total)}</span></div>
                <div className="flex justify-between p-2.5 rounded-2xl atelier-subtle"><span className="flex items-center gap-1.5"><Icon name="debts" size={14} />{t.methodDebt}</span><span style={{ color: 'var(--warm-fg)' }} className="font-nums font-bold">{formatMoney(data.debt_total)}</span></div>
              </div>

              <div className="atelier-card rounded-[24px] p-3.5 space-y-2 text-xs">
                <h3 className="font-bold">{t.topSellingTitle}</h3>
                {safeArray(data?.top_selling_products).length === 0 ? (
                  <div className="atelier-text-muted py-4 text-center">{lang === 'uz' ? "Savdolar yo'q" : 'Нет продаж'}</div>
                ) : (
                  safeArray(data?.top_selling_products).map((item, idx) => (
                    <div key={item.product_id} className="flex justify-between p-2.5 rounded-2xl atelier-subtle">
                      <span className="font-medium truncate pr-2">{idx + 1}. {item.name}</span>
                      <span style={{ color: 'var(--accent)' }} className="font-nums font-bold shrink-0">{item.quantity_sold} • {formatMoney(item.revenue)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        ))}

        {subView === 'insights' && (loading || !insights ? (
          <div className="py-16 text-center text-xs atelier-text-muted">{t.processing}</div>
        ) : (
          <div className="space-y-2.5 text-xs">
            <div className="atelier-card rounded-[24px] p-3.5 space-y-2">
              <h3 className="font-bold flex items-center gap-1.5"><Icon name="sparkles" size={15} /><span>{lang === 'uz' ? "Do'kon egasiga AI tavsiyalar" : 'Рекомендации по магазину'}</span></h3>
              {safeArray(insights.owner_recommendations).map((rec, i) => (
                <div key={i} className="p-3 rounded-2xl atelier-subtle">{rec}</div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="atelier-card rounded-[24px] p-3.5 space-y-2">
                <h3 style={{ color: 'var(--danger-fg)' }} className="font-bold">{lang === 'uz' ? 'Tez tugayotgan (Zakaz)' : 'Срочный закуп'} ({safeArray(insights.low_stock_items).length})</h3>
                {safeArray(insights.low_stock_items).slice(0, 8).map(it => (
                  <div key={it.id} className="flex justify-between p-2 rounded-xl atelier-subtle">
                    <span className="truncate">{it.name}</span>
                    <span style={{ color: 'var(--danger-fg)' }} className="font-nums font-bold">{it.stock_quantity} {it.unit}</span>
                  </div>
                ))}
              </div>
              <div className="atelier-card rounded-[24px] p-3.5 space-y-2">
                <h3 style={{ color: 'var(--warm-fg)' }} className="font-bold">{lang === 'uz' ? 'Sekin aylanayotgan tovarlar' : 'Медленный сбыт'} ({safeArray(insights.slow_turnover_items).length})</h3>
                {safeArray(insights.slow_turnover_items).slice(0, 8).map(it => (
                  <div key={it.id} className="flex justify-between p-2 rounded-xl atelier-subtle">
                    <span className="truncate">{it.name}</span>
                    <span className="font-nums atelier-text-muted">{it.stock_quantity} {it.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}

        {subView === 'tax' && (loading || !taxReport ? (
          <div className="py-16 text-center text-xs atelier-text-muted">{t.processing}</div>
        ) : (
          <div className="space-y-2.5 text-xs">
            {/* 5-point Soliq & Asl Belgisi Readiness Checklist */}
            {safeArray(taxReport.compliance_checklist).length > 0 && (
              <div className="atelier-card rounded-[24px] p-3">
                <div className="text-[11px] font-semibold atelier-text-muted mb-2 flex items-center gap-1.5">
                  <Icon name="shield" size={14} />
                  <span>{lang === 'uz' ? 'Soliq va Asl Belgisi tayyorlik tekshiruvi' : 'Чек-лист соответствия закону РУз (ПКМ №943 / №631)'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {safeArray(taxReport.compliance_checklist).map((chk) => (
                    <div
                      key={chk.key}
                      style={{
                        backgroundColor: chk.ok ? 'var(--accent-soft)' : 'var(--warm-bg)',
                        color: chk.ok ? 'var(--accent-soft-fg)' : 'var(--warm-fg)'
                      }}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl text-[11px]"
                    >
                      <span className="font-semibold truncate flex items-center gap-1.5">
                        <Icon name={chk.ok ? 'check' : 'alert'} size={13} />
                        <span>{lang === 'uz' ? chk.label_uz : chk.label_ru}</span>
                      </span>
                      <span className="font-nums text-[10px] shrink-0 opacity-85">{chk.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Warnings / Soliq Audit */}
            {safeArray(taxReport.warnings).length > 0 && (
              <div className="space-y-1.5">
                {safeArray(taxReport.warnings).map((w, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: w.level === 'danger' ? 'var(--danger-bg)' : (w.level === 'warn' ? 'var(--warm-bg)' : 'var(--accent-soft)'),
                      color: w.level === 'danger' ? 'var(--danger-fg)' : (w.level === 'warn' ? 'var(--warm-fg)' : 'var(--accent-soft-fg)')
                    }}
                    className="p-3 rounded-2xl border atelier-border"
                  >
                    <div className="font-bold">{lang === 'uz' ? w.title_uz : w.title_ru}</div>
                    <div className="text-[11px] opacity-90 mt-0.5">{lang === 'uz' ? w.detail_uz : w.detail_ru}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Taxpayer & Tax Calculation KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">{lang === 'uz' ? 'Soliq bazasi (Sof savdo)' : 'Налоговая база'}</div>
                <div style={{ color: 'var(--accent)' }} className="text-base sm:text-lg font-bold font-nums mt-0.5">{formatMoney(taxReport.summary.net_taxable_revenue)}</div>
                <div className="text-[11px] atelier-text-muted font-nums">{taxReport.summary.receipts_count} {lang === 'uz' ? 'chek' : 'чеков'} • {Number(taxReport.summary.refunds_total) > 0 ? `-${formatMoney(taxReport.summary.refunds_total)}` : "0 so'm"} {lang === 'uz' ? 'qaytarish' : 'возвр.'}</div>
              </div>
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">{lang === 'uz' ? 'Hisoblangan soliq' : 'К уплате налог'} ({taxReport.summary.tax_rate_percent}%)</div>
                <div className="text-base sm:text-lg font-bold font-nums mt-0.5">{formatMoney(taxReport.summary.estimated_tax_due)}</div>
                <div className="text-[11px] atelier-text-muted">{lang === 'uz' ? `Topshirish: ${taxReport.summary.filing_deadline_day}-sanagacha` : `Срок сдачи: до ${taxReport.summary.filing_deadline_day}-го`}</div>
              </div>
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">IKPU &amp; {lang === 'uz' ? 'Qadoq' : 'Упаковка'}</div>
                <div className="text-base sm:text-lg font-bold font-nums mt-0.5">{taxReport.catalog_compliance.with_valid_ikpu} / {taxReport.catalog_compliance.total_active_sku}</div>
                <div style={{ color: 'var(--warm-fg)' }} className="text-[11px] font-semibold">
                  {taxReport.catalog_compliance.missing_ikpu_count} {lang === 'uz' ? 'IKPUsiz' : 'без ИКПУ'} • Qadoq {taxReport.catalog_compliance.with_package_code ?? 0}
                </div>
              </div>
              <div className="atelier-card rounded-[24px] p-3.5">
                <div className="text-[11px] atelier-text-muted font-medium">{lang === 'uz' ? 'Markirovka (Asl Belgisi)' : 'Маркировка (DataMatrix)'}</div>
                <div className="text-base sm:text-lg font-bold font-nums mt-0.5">{taxReport.tobacco_and_marking.tobacco_units_sold} {lang === 'uz' ? 'dona' : 'шт/пач'}</div>
                <div style={{ color: 'var(--accent)' }} className="text-[11px] font-semibold font-nums">{taxReport.tobacco_and_marking.datamatrix_coverage_pct}% DM • {formatMoney(taxReport.tobacco_and_marking.tobacco_revenue)}</div>
              </div>
            </div>

            {safeArray(taxReport.catalog_compliance.missing_ikpu_sample).length > 0 && (
              <div className="atelier-card rounded-[24px] p-3 space-y-1.5">
                <div style={{ color: 'var(--warm-fg)' }} className="text-[11px] font-semibold">
                  {lang === 'uz' ? "IKPU (17 raqam) kiritilmagan tovarlar (223-modda 1% jarima xavfi):" : "Товары без 17-значного ИКПУ (риск штрафа 1% по ст. 223 НК):"}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {safeArray(taxReport.catalog_compliance.missing_ikpu_sample).map((p) => (
                    <span key={p.id} className="px-2.5 py-1 rounded-full atelier-subtle text-[10px] font-medium">
                      {p.name} ({p.barcode})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* All Asl Belgisi DataMatrix Ledger */}
            <div className="atelier-card rounded-[24px] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{lang === 'uz' ? 'Asl Belgisi DataMatrix (Tamaki • Suv • Ichimlik • Pivo)' : 'Маркировка Asl Belgisi (Табак • Вода • Напитки • Пиво)'}</h3>
                <span className="text-[11px] font-nums atelier-text-muted">
                  DM ✓ {taxReport.tobacco_and_marking.marked_with_datamatrix_count} / ✗ {taxReport.tobacco_and_marking.missing_datamatrix_count}
                </span>
              </div>
              {safeArray(taxReport.tobacco_and_marking.marking_ledger).length === 0 ? (
                <div className="text-center py-4 atelier-text-muted">
                  {lang === 'uz' ? "Tanlangan davrda markirovkali tovar sotuvi yo'q" : 'За период продаж маркированных товаров нет'}
                </div>
              ) : (
                <div className="divide-y atelier-border max-h-60 overflow-y-auto">
                  {safeArray(taxReport.tobacco_and_marking.marking_ledger).slice(0, 50).map((m, i) => (
                    <div key={i} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate">
                          {m.product_name} {m.is_returned ? '↩' : ''}
                          {m.marking_group_label && <span className="ml-1.5 text-[10px] px-2 py-0.5 rounded-full atelier-subtle font-semibold">{m.marking_group_label}</span>}
                        </div>
                        <div className="text-[11px] font-nums atelier-text-muted truncate">
                          {m.sold_at} • {m.receipt_number} • {m.has_datamatrix ? `DM: ${m.masked_code}` : 'БЕЗ DATAMATRIX'}
                        </div>
                      </div>
                      <div className="text-right font-nums shrink-0">
                        <div style={{ color: 'var(--accent)' }} className="font-bold">{formatMoney(m.total_price)}</div>
                        <div className="text-[10px] atelier-text-muted">{m.quantity} sht</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* IKPU Sales Breakdown */}
            <div className="atelier-card rounded-[24px] p-3.5 space-y-2">
              <h3 className="font-bold">{lang === 'uz' ? 'IKPU (MXIK) bo‘yicha sotuvlar' : 'Продажи в разрезе ИКПУ (MXIK)'}</h3>
              {safeArray(taxReport.ikpu_breakdown).length === 0 ? (
                <div className="text-center py-4 atelier-text-muted">{lang === 'uz' ? "Sotuvlar yo'q" : 'Продаж за период нет'}</div>
              ) : (
                <div className="divide-y atelier-border max-h-56 overflow-y-auto">
                  {safeArray(taxReport.ikpu_breakdown).map((row, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-nums font-bold text-[11px]">{row.ikpu_code || 'BEZ IKPU'}</div>
                        <div className="text-[11px] atelier-text-muted truncate">{row.sample_name} ({row.quantity_sold} poz)</div>
                      </div>
                      <div className="text-right font-nums shrink-0">
                        <div style={{ color: 'var(--accent)' }} className="font-bold">{formatMoney(row.net_revenue)}</div>
                        {row.vat_amount > 0 && <div className="text-[10px] atelier-text-muted">QQS: {formatMoney(row.vat_amount)}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {subView === 'staff' && (loading || !staffReport ? (
          <div className="py-16 text-center text-xs atelier-text-muted">{t.processing}</div>
        ) : (
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <div className="atelier-card rounded-[24px] p-3">
                <div className="text-[11px] atelier-text-muted">{lang === 'uz' ? 'Xodimlar / Onlayn' : 'Семья / На смене'}</div>
                <div className="text-lg font-bold font-nums mt-0.5">
                  {staffReport.totals?.staff_count || 0} <span style={{ color: 'var(--accent)' }} className="text-xs">({staffReport.totals?.active_now_count || 0} онлайн)</span>
                </div>
              </div>
              <div className="atelier-card rounded-[24px] p-3">
                <div className="text-[11px] atelier-text-muted">{lang === 'uz' ? 'Jami ish vaqti' : 'Отработано часов'}</div>
                <div style={{ color: 'var(--accent)' }} className="text-base sm:text-lg font-bold font-nums mt-0.5">
                  {lang === 'uz' ? staffReport.totals?.total_display_uz : staffReport.totals?.total_display_ru}
                </div>
                <div className="text-[10px] atelier-text-muted font-nums">{staffReport.totals?.total_worked_hours || 0} {lang === 'uz' ? 'soat' : 'ч'}</div>
              </div>
              <div className="atelier-card rounded-[24px] p-3">
                <div className="text-[11px] atelier-text-muted">{lang === 'uz' ? 'Jami savdo' : 'Выручка команды'}</div>
                <div className="text-base sm:text-lg font-bold font-nums mt-0.5">{formatMoney(staffReport.totals?.total_revenue || 0)}</div>
                <div className="text-[10px] atelier-text-muted font-nums">{staffReport.totals?.total_sales_count || 0} {t.kpiReceiptsCount}</div>
              </div>
            </div>

            <div className="space-y-2">
              {safeArray(staffReport.staff).map((row) => {
                const isExpanded = expandedStaffId === row.user_id;
                return (
                  <div key={row.user_id} className="atelier-card rounded-[24px] p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xl shrink-0">{row.role === 'owner' ? '👑' : '👤'}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm">{row.full_name}</span>
                            <span className="text-[10px] font-mono atelier-text-muted">@{row.username}</span>
                            {row.is_online_now && (
                              <span style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-fg)' }} className="px-2 py-0.5 rounded-full text-[10px] font-bold">
                                🟢 {lang === 'uz' ? 'Hozir kassada' : 'Сейчас в кассе'}
                              </span>
                            )}
                            {!row.is_active && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400">
                                {lang === 'uz' ? 'Nofaol' : 'Отключён'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] atelier-text-muted mt-0.5 font-nums">
                            ⏱️ {lang === 'uz' ? 'Vaqt:' : 'Отработано:'}{' '}
                            <strong style={{ color: 'var(--accent)' }}>{lang === 'uz' ? row.worked_display_uz : row.worked_display_ru}</strong>
                            {' '}({row.worked_hours} {lang === 'uz' ? 'soat' : 'ч'}) • {row.sessions_count} {lang === 'uz' ? 'sessiya' : 'сес.'}
                            {row.first_in_at && ` • ${row.first_in_at} → ${row.last_seen_at}`}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div style={{ color: 'var(--accent)' }} className="text-base font-bold font-nums">{formatMoney(row.revenue)}</div>
                        <div className="text-[10px] atelier-text-muted font-nums">
                          {row.sales_count} {t.kpiReceiptsCount} • {lang === 'uz' ? "O'rtacha" : 'Ср.'} {formatMoney(row.average_receipt)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px]">
                      <div className="p-2 rounded-xl atelier-subtle">
                        <div className="atelier-text-muted text-[10px]">{t.methodCash}</div>
                        <div className="font-bold font-nums">{formatMoney(row.cash_total)}</div>
                      </div>
                      <div className="p-2 rounded-xl atelier-subtle">
                        <div className="atelier-text-muted text-[10px]">{lang === 'uz' ? 'Karta / NFC' : 'Карта / NFC'}</div>
                        <div className="font-bold font-nums">{formatMoney(row.card_total)}</div>
                      </div>
                      <div className="p-2 rounded-xl atelier-subtle">
                        <div className="atelier-text-muted text-[10px]">{t.methodDebt}</div>
                        <div style={{ color: 'var(--warm-fg)' }} className="font-bold font-nums">{formatMoney(row.debt_total)}</div>
                      </div>
                      <div className="p-2 rounded-xl atelier-subtle">
                        <div className="atelier-text-muted text-[10px]">{lang === 'uz' ? 'Chegirma' : 'Скидки'}</div>
                        <div className="font-bold font-nums">{formatMoney(row.discount_total)}</div>
                      </div>
                      <div className="p-2 rounded-xl atelier-subtle">
                        <div className="atelier-text-muted text-[10px]">{lang === 'uz' ? 'Qaytarish' : 'Возвраты'}</div>
                        <div style={{ color: row.refunds_count > 0 ? 'var(--danger-fg)' : undefined }} className="font-bold font-nums">
                          {row.refunds_count} • {formatMoney(row.refunds_amount)}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl atelier-subtle">
                        <div className="atelier-text-muted text-[10px]">{lang === 'uz' ? 'Qarz yig‘imi' : 'Собрано долгов'}</div>
                        <div className="font-bold font-nums">{formatMoney(row.debt_payments_collected)}</div>
                      </div>
                    </div>

                    {safeArray(row.recent_sessions).length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setExpandedStaffId(isExpanded ? null : row.user_id)}
                          className="text-[11px] font-semibold atelier-text-muted hover:underline"
                        >
                          {isExpanded
                            ? (lang === 'uz' ? '▲ Kirishlar jurnalini yashirish' : '▲ Скрыть журнал смен и часов')
                            : (lang === 'uz' ? `▼ Kirishlar va soatlar jurnali (${row.recent_sessions.length})` : `▼ Журнал входов и часов (${row.recent_sessions.length})`)}
                        </button>
                        {isExpanded && (
                          <div className="mt-1.5 space-y-1 max-h-40 overflow-y-auto">
                            {row.recent_sessions.map((s) => (
                              <div key={s.id} className="px-2.5 py-1.5 rounded-xl atelier-subtle flex items-center justify-between text-[11px] font-nums">
                                <span>{s.started_at} → {s.ended_at} <span className="opacity-70">({s.source})</span></span>
                                <span style={{ color: 'var(--accent)' }} className="font-bold">{lang === 'uz' ? s.display_uz : s.display_ru}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {subView === 'telegram' && (
          <div className="space-y-2.5 text-xs">
            <div className="atelier-card rounded-[24px] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{lang === 'uz' ? 'Telegram Bot Hisobotlar' : 'Отчёты в Telegram'}</h3>
                <span
                  style={{
                    backgroundColor: tgStatus?.configured ? 'var(--accent-soft)' : 'var(--warm-bg)',
                    color: tgStatus?.configured ? 'var(--accent-soft-fg)' : 'var(--warm-fg)'
                  }}
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                >
                  {tgStatus?.configured ? (lang === 'uz' ? 'Ulangan' : 'Подключён') : (lang === 'uz' ? 'Sozlanmagan' : 'Не настроен')}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button type="button" disabled={tgSending} onClick={() => triggerTgAction('test-send')} className="py-2.5 rounded-2xl atelier-btn-soft font-semibold">{lang === 'uz' ? 'Test xabar' : 'Тест-сообщение'}</button>
                <button type="button" disabled={tgSending} onClick={() => triggerTgAction('z-report')} className="py-2.5 rounded-2xl atelier-btn-cta font-bold">{lang === 'uz' ? 'Z-Hisobot yuborish' : 'Отправить Z-отчёт'}</button>
                <button type="button" disabled={tgSending} onClick={() => triggerTgAction('alert-low-stock')} className="py-2.5 rounded-2xl atelier-btn-primary font-semibold">{lang === 'uz' ? 'Kam qoldiq alert' : 'Срочные остатки'}</button>
              </div>
            </div>

            <form onSubmit={saveTgSettings} className="atelier-card rounded-[24px] p-3.5 space-y-2.5">
              <div className="font-bold">{lang === 'uz' ? 'Bot sozlamalarini ulash:' : 'Настройка Telegram бота:'}</div>
              <input type="password" required placeholder="Bot Token (123456:ABC...)" value={tgToken} onChange={(e) => setTgToken(e.target.value)} className="w-full atelier-input rounded-2xl px-3.5 py-2.5 font-nums text-xs" />
              <div className="flex gap-2">
                <input type="number" required placeholder="Owner Chat ID (masalan: 123456789)" value={tgChatId} onChange={(e) => setTgChatId(e.target.value)} className="flex-1 atelier-input rounded-2xl px-3.5 py-2.5 font-nums text-xs" />
                <button type="submit" disabled={tgSending} className="px-5 py-2.5 rounded-2xl atelier-btn-primary font-semibold">{tgSending ? '...' : (lang === 'uz' ? 'Saqlash' : 'Сохранить')}</button>
              </div>
            </form>
          </div>
        )}
      </div>

      {viewingDayDetails && (
        <DayDetailsModal dateStr={viewingDayDetails} token={token} onClose={() => setViewingDayDetails(null)} notify={notify} lang={lang} t={t} />
      )}
    </div>
  );
}

// ------------------- ERROR BOUNDARY -------------------
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('GroceryPOS Error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 rounded-3xl p-6 max-w-md text-center shadow-2xl">
            <div className="text-4xl mb-3">⚠️</div>
            <h2 className="text-lg font-bold text-rose-500 mb-2">Interfeysda xatolik yuz berdi / Произошла ошибка</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-mono">
              {this.state.error ? this.state.error.message : 'Noma\'lum xatolik'}
            </p>
            <button
              onClick={() => { localStorage.clear(); window.location.reload(); }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow"
            >
              Keshni tozalash va qayta yuklash / Сбросить кэш
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(<ErrorBoundary><App /></ErrorBoundary>);
}
