# ربط لقطات شاشة QBPOS بالدوال والمواصفة (2026-11-25)

## الطريقة

لم يستطع النموذج قراءة الصور مباشرة، فاستُخرج النص من الصور الـ74 الموجودة في
`C:\Users\yasein\Pictures\Screenshots` باستخدام محرك OCR المدمج في Windows
(Windows.Media.Ocr). النص الكامل محفوظ في:

`C:\Users\yasein\AppData\Local\Temp\opencode\screenshots-ocr.txt`

اللقطات تُظهر عنوان «QuickBooks Point of Sale 2013 Multistore Level» ووضع
**PRACTICE MODE**، أي شركة تجريبية ليست `loria` ولا `sgarh`. لاحظ أن هذا
العنوان يختلف عن مرجعنا المعتمد «QBPOS 11.0»؛ يُسجَّل كملاحظة دون تغيير
المرجع حتى يؤكد المستخدم.

## خريطة الشاشات → الكود

| لقطات | شاشة QBPOS | الوحدة في تطبيق Android | القاعدة | الحالة |
|---|---|---|---|---|
| 3–10 | Home / Navigator / File → Company Operations | `src/App.tsx`, `src/components/layout/BottomNavigation.tsx` | — | مطابق هيكلياً |
| 11–12 | Item List / Item edit | `src/components/products/ProductsView.tsx`, `src/db/products-repo.ts` | R-NAME-1, R-ITEM-1/2/5, R-PRICE-1 | مطابق |
| 13, 35, 42–47, 65–72 | Report Center وقوائم التقارير | `src/components/reports/ReportsView.tsx`, `src/lib/qbpos-report-definitions.ts` | R-REPORT-1/2/3/4 | مطابق (143 قالباً) |
| 14, 31, 74 | شاشة البيع / الإرجاع / إعداد الإيصال | `src/components/checkout/CheckoutView.tsx`, `PaymentModal.tsx`, `ReceiptModal.tsx` | R-SALE-1/2/3/4, R-TAX-4 | **حسابياً معلّق** |
| 15–19 | Company Preferences: General / Store Info / Pricing / Price Levels | `src/components/settings/SettingsView.tsx`, `src/lib/translations.ts` | R-TAX-1/2/3, R-PRICE-1/2, R-AR-3 | مطابق |
| 20–21 | PO Numbering / Document Numbering | `src/lib/qbpos-derived-arithmetic.ts` (`nextInvoiceNumberDerived`) | R-SALE-5 | **مشتق** |
| 22–25 | Receiving vouchers / Discounts / Tendering | `src/components/checkout/PaymentModal.tsx`, `src/lib/inventory-rules.ts` | R-SALE-4, R-PO-1 | مطابق |
| 26 | Company Preferences → Integrated Applications | `scripts/qbpos-com-probe.ps1`, `docs/qbpos/03-com-observations.md` | COM authorization | **مفتاح COM** — انظر أدناه |
| 27–29 | Workstation Preferences (قارئ البطاقات / Pole Display) | `src/lib/translations.ts`, إعدادات الجهاز | R-AR-3 | خارج النطاق الحسابي |
| 30, 52–56 | Employees / Security / Time Clock | `src/context/UserContext.tsx`, `src/lib/rbac-capabilities.ts` | — | مطابق |
| 32–33, 64 | Cash Payout / End of Day / Drawer Count | `src/components/reports/ReportsView.tsx`, `src/server/backup-restore.service.ts` | R-SALE-1, R-REPORT-2 | مطابق |
| 34 | Z-Out Store Close بأرقام فعلية | `src/lib/qbpos-report-definitions.ts` | R-SALE-2 | أرقام غير كافية للتحقق |
| 36–41, 44–47 | Item/Department/Style/Vendor Summary وSales Graph | `src/analytics/calculations/sales.metrics.ts` | R-REPORT-2, R-ITEM-2 | مطابق |
| 48–49 | Cost Adjustment Memo | `src/lib/inventory-rules.ts` | R-SALE-1, R-ITEM-2 | مطابق |
| 50, 56 | Department List | `src/components/products/ProductsView.tsx` | R-ITEM-1 | مطابق |
| 51 | Price Manager (تلقائي/يدوي، تغيير الأسعار) | `src/lib/pos-calculations.ts`, `src/components/products/ProductsView.tsx` | R-PRICE-1/2 | مطابق |
| 57–63 | Voucher / PO / Vendor List / Receiving History | `src/components/inventory/InventoryView.tsx`, `GoodsReceiptModal.tsx` | R-PO-1, R-ITEM-3 | R-ITEM-3 **مشتق** |
| 73 | Import / Export / Print Templates | `src/server/backup-restore.service.ts`, قوالب التقارير | R-REPORT-3 | مطابق |

## ما الذي تضيفه هذه اللقطات فعلاً

1. **القواعد الحسابية المعلّقة:** اللقطات 14 و34 و74 تعرض حقول `SubTotal / Tax /
   Total / Amount Due` لكن بقيم صفرية أو قيم عرض توضيحية (`10.00 / 30.00`)،
   أو أرقام Z-Out غير قابلة للفصل بثقة من نص OCR. لذلك **لا ترتقي** `R-TAX-4`
   أو `R-SALE-2/3` إلى مؤكد؛ تبقى `[DERIVED]` و`pending` كما في وثيقة التصميم.
2. **مفتاح COM (اللقطة 26):** صفحة `Integrated Applications` تعرض تطبيقاً
   مُخوّلاً سابقاً باسم **`SDKrest.exe`**. أي أن تفويض SDK ليس مستحيلاً؛ يمكن
   تشغيل المسبار بـ `-ApplicationName SDKrest.exe` على الشركة التي منحت هذا
   الإذن، بدل انتظار ظهور نافذة `DataMigration`. الإذن خاص بملف شركة واحد،
   فيجب فتح نفس الشركة التي ظهرت فيها اللقطة (Practice) أو منح الإذن في
   `sgarh_scratch` أولاً.
3. **تأكيدات هيكلية:** ترتيب الضريبة/الخصم، مستويات السعر، ترقيم PO، طرق الدفع،
   وأعمدة التقارير (`Ext Price / Ext Cost / Margin %`) كلها ظاهرة في اللقطات،
   وهذا يدعم الربط مع الوحدات المذكورة أعلاه ولا يغير الافتراضات المشتقة.

## الخلاصة

الصور مفيدة جداً للربط البنيوي وأعطت مفتاح COM، لكنها لا تحل محل ملاحظة حسابية
رقمية دقيقة. التنفيذ المشتق الذي وافق عليه المستخدم يبقى كما هو، مع إبقاء
القواعد الأربع `pending` إلى حين ملاحظة مقترنة ثانية. ومع ذلك، نُفّذت في 2026-11-25 دوال مشتقة `[DERIVED]` في `src/lib/qbpos-derived-arithmetic.ts` كإعدادات شركة قابلة للتغيير؛ اللقطات لا ترتقي بها إلى `verified`. مفتاح COM `SDKrest.exe` هو مسار ترقية لاحق، ويجب استخدامه فقط على شركة تجريبية مسجّلة باسم مستقل.
