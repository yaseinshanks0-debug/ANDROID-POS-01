# خطة التنفيذ — إكمال القواعد الحسابية المعلّقة كتنفيذ مشتق (2026-11-25)

المواصفة: `docs/superpowers/specs/2026-11-24-qbpos-derived-arithmetic-design.md`
الفرع: `qbpos-parity` — بلا push أو PR. اللغة العربية في الشرح والتوثيق، و`ar` هي اللغة الافتراضية.

## القرارات المثبّتة (لا تعاد مناقشتها أثناء التنفيذ)

1. **مكتبة فقط**: أربع دوال نقية جديدة + اختباراتها. لا وصل بمسار البيع الحي، لا تغيير في `CheckoutView` / `ReceiptModal` / `useCatalogAndCartDomain` / `generateTransactionId` / مخطط `Product` / مسارات المزامنة والنسخ الاحتياطي.
2. **معدل ضريبة واحد** يأتي من مدخلات الدالة (ينسخ `settings.taxRatePercent` و`isTaxInclusive` و`collectTax`)؛ لا أكواد/مواقع/مكوّنات ضريبية الآن.
3. القواعد الأربع تبقى `[DERIVED]` و`pending` في المواصفة بعد التنفيذ.
4. وحدة مستقلة `src/lib/qbpos-derived-arithmetic.ts`؛ **لا تعديل** على `src/lib/pos-calculations.ts` لتفادي أي أثر على 265 اختباراً قائمة.
5. `AppSettings.qbposParity` **اختياري** (`?`) لأن عشرات الاختبارات القائمة تبني `AppSettings` بحرفيّات كاملة؛ جعله إلزامياً يعني تعديلها، وهذا ممنوع. القيمة الافتراضية تُطبَّق داخل الدوال.
6. `INITIAL_SETTINGS` يحصل على القيمة الافتراضية حتى يُحفظ الإعداد في `localStorage` مع الشركة الجديدة.

## Task 1 — أنواع العقود والقيم الافتراضية (الهيكلية، قبل الاختبارات)

**الملفات:** `src/lib/types.ts`, `src/lib/qbpos-derived-arithmetic.ts`, `src/lib/initial-data.ts`

في `types.ts` (قبل `export interface AppSettings`) أضف وفق قواعد `as const` في `AGENTS.md`:

```ts
export const QBPOS_PARITY_SOURCES = { DERIVED: 'derived', VERIFIED: 'verified' } as const;
export type QbposParitySource = (typeof QBPOS_PARITY_SOURCES)[keyof typeof QBPOS_PARITY_SOURCES];

export const QBPOS_ROUNDING_MODES = { HALF_UP: 'half-up', RECEIPT_LEVEL: 'receipt-level' } as const;
export type QbposRoundingMode = (typeof QBPOS_ROUNDING_MODES)[keyof typeof QBPOS_ROUNDING_MODES];

export const QBPOS_AVAILABLE_QTY_FORMULAS = { ON_HAND_HELD_PENDING: 'onHand-held-pending' } as const;
export type QbposAvailableQtyFormula =
  (typeof QBPOS_AVAILABLE_QTY_FORMULAS)[keyof typeof QBPOS_AVAILABLE_QTY_FORMULAS];

export const QBPOS_INVOICE_NUMBERINGS = { SEQUENTIAL_MAX_PLUS_ONE: 'sequential-max-plus-one' } as const;
export type QbposInvoiceNumbering =
  (typeof QBPOS_INVOICE_NUMBERINGS)[keyof typeof QBPOS_INVOICE_NUMBERINGS];

export interface QbposParityConfig {
  source: QbposParitySource;
  discountBeforeTax: boolean;
  roundingMode: QbposRoundingMode;
  decimals: 2;
  shippingTaxable: boolean;
  availableQtyFormula: QbposAvailableQtyFormula;
  invoiceNumbering: QbposInvoiceNumbering;
  allowNegativeAvailableQuantity: boolean;
}
```

ثم أضف داخل `AppSettings` سطراً واحداً: `qbposParity?: QbposParityConfig;`.

في `qbpos-derived-arithmetic.ts` (ملف جديد، رأس `SPDX-License-Identifier: Apache-2.0` كبقية الملفات) عرّف:

```ts
export const DEFAULT_QBPOS_PARITY_CONFIG = {
  source: QBPOS_PARITY_SOURCES.DERIVED,
  discountBeforeTax: true,
  roundingMode: QBPOS_ROUNDING_MODES.HALF_UP,
  decimals: 2,
  shippingTaxable: false,
  availableQtyFormula: QBPOS_AVAILABLE_QTY_FORMULAS.ON_HAND_HELD_PENDING,
  invoiceNumbering: QBPOS_INVOICE_NUMBERINGS.SEQUENTIAL_MAX_PLUS_ONE,
  allowNegativeAvailableQuantity: false,
} as const satisfies QbposParityConfig;

export function resolveQbposParityConfig(
  config?: Partial<QbposParityConfig>
): QbposParityConfig {
  return { ...DEFAULT_QBPOS_PARITY_CONFIG, ...(config || {}) };
}
```

> لا `if` يبدّل بين `derived` و`verified`؛ الحقل `source` وسم توثيقي فقط يُقرأ من الإعداد.

في `initial-data.ts`: استورد `DEFAULT_QBPOS_PARITY_CONFIG` وأضف `qbposParity: DEFAULT_QBPOS_PARITY_CONFIG` داخل `INITIAL_SETTINGS` بعد `isTaxInclusive`.

**بوابة:** `npm run lint` ينجح، و`npm test` يبقى 265/0 (لا تغيير سلوكي بعد).

## Task 2 — اختبارات حمراء (TDD)

**الملف الجديد:** `src/lib/__tests__/qbpos-derived-arithmetic.test.ts`
الاستيراد: `import test from 'node:test'; import assert from 'node:assert/strict';` ثم `import { ... } from '../qbpos-derived-arithmetic.ts';` و`import type { ... } from '../types.ts';`

اكتب هذه الاختبارات **قبل** تنفيذ الدوال، وتأكد أنها تفشل (أو أن `tsc` يشتكي من دوال غير موجودة):

| اسم الاختبار | المدخل المتوقع | النتيجة المتوقعة |
|---|---|---|
| `half-up: boundary values` | `roundHalfUpDerived(1.005,2)`, `(2.675,2)`, `(-1.005,2)` | `1.01`, `2.68`, `-1.01` |
| `R-SALE-2: discount before tax` | سطر سعره 100 وكميته 2 وخصمه 10%، ضريبة 15%، خصم عام 0 | `subtotal=200, discount=20, tax=27, total=207` |
| `R-SALE-2: receipt-level vs per-line rounding` | 3 أسطر بسعر 10.005 وكمية 1 | `half-up`: subtotal=30.03؛ `receipt-level`: subtotal=30.02 (جمع 30.015 ثم تقريب مرة واحدة) |
| `R-TAX-4: shipping taxable flag` | net=100، shipping=10، rate=10% | `shippingTaxable=false` → tax=10,total=120؛ `true` → tax=11,total=121 |
| `R-TAX-1: collectTax=false and inclusive` | collectTax=false → tax=0؛ inclusive rate=15% على net=115 → tax=15,total=115 | كما هو مكتوب |
| `R-SALE-3: line extension fields` | qty=3, price=20.125, originalPrice=25, unitCost=10, disc%=10, rate=15% | `extPrice=60.38`, `extOriginalPrice=75`, `extCost=30`, `extDiscount=6.04`, `extTax=8.15`, `unitDiscount=2.01`, `realDiscPct=10` (تقريب half-up لكل حقل) |
| `R-ITEM-3: available quantity` | `onHand=50, held=8, pending=7` | `35` |
| `R-ITEM-3: negative clamp and config override` | `onHand=2, held=5, pending=0` | `0` افتراضياً، `-3` مع `allowNegativeAvailableQuantity=true` |
| `R-SALE-5: sequential numbering` | `[4,9,2]`, `[]`, `[1,-3,Number.NaN,7]` | `10`, `1`, `8` |
| `company settings are not constants` | نفس المدخل مع `taxRatePercent=5` مقابل `20` | ناتج ضريبة مختلف (10 مقابل 40 على net=200) |
| `collectTax=false keeps taxableSales at zero` | collectTax=false | `tax=0`, `taxableSales=0` |
| `adapter from CartItem` | `CartItem` بسعر 100 وكمية 2 وخصم 5% | `fromCartItem()` يعطي `unitPrice=100`, `quantity=2`, `discountPercent=5` |

**بوابة:** تشغيل `npx tsx --test src/lib/__tests__/qbpos-derived-arithmetic.test.ts` يفشل بالتأكيد. لا تعدّل أي اختبار موجود ولا عتبات الأداء.

## Task 3 — التقريب وحساب السطر (أخضر جزئي)

**الملف:** `src/lib/qbpos-derived-arithmetic.ts`

واجهات الإدخال/الإخراج (مسطّحة، بلا كائنات متداخلةinline وبلا `any`):

```ts
export interface QbposReceiptLineInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  originalPrice?: number;
  unitCost?: number;
  discountPercent?: number;
  realDiscountPercent?: number;
  priceLevel?: number;
  taxCode?: string;
  commissionPercent?: number;
  commissionAmount?: number;
  isKit?: boolean;
  isReturned?: boolean;
}

export interface QbposLineItemResult {
  extPrice: number;
  extCost: number;
  extOriginalPrice: number;
  extDiscount: number;
  extTax: number;
  unitDiscount: number;
  realDiscPct: number;
  commissionAmount: number;
}
```

التنفيذ:

- `export function roundHalfUpDerived(value: number, decimals: 2 = 2): number` —
  `if (!Number.isFinite(value)) return 0;` ثم `const factor = 10 ** decimals;`
  `const scaled = Math.abs(value) * factor;`
  `const rounded = Math.floor(scaled + 0.5 + 1e-9);`
  `return (value < 0 ? -1 : 1) * rounded / factor;`
  (الـ `1e-9` يعالج تمثيل `1.005` كـ `100.499999…` في الفاصلة الثنائية؛ `Math.round` لا يُستخدم.)
- `export function computeLineItemDerived(line: QbposReceiptLineInput, cfg: QbposParityConfig = DEFAULT_QBPOS_PARITY_CONFIG): QbposLineItemResult`
  - قيم غير صالحة (`quantity<=0` أو `unitPrice<0` أو غير منتهٍ) → الأرقام صفرية باستثناء `realDiscPct=0`.
  - `discountPercent` يُقَصّ إلى `[0,100]`؛ `unitDiscount = round(unitPrice * discount/100)`؛
    `extPrice = round(quantity * unitPrice)` (القيمة الإجمالية قبل الخصم، حسب تعريف الحقل في المواصفة)؛
    `extDiscount = round(quantity * unitPrice * discount/100)`؛
    `extOriginalPrice = round(quantity * (originalPrice ?? unitPrice))`؛
    `extCost = round(quantity * (unitCost ?? 0))`؛
    `realDiscPct = realDiscountPercent ?? discountPercent`؛
    `commissionAmount = commissionAmount ?? round(quantity * unitPrice * (commissionPercent ?? 0)/100)`.
  - `extTax = round(net * (taxRatePercent ?? 0)/100)`؛ الحقل اختياري، و`computeReceiptTotalsDerived`
    يحقن معدل الشركة قبل الاستدعاء. حين لا يُمرَّر معدل تكون القيمة صفراً.
- الدوال لا تقرأ `SettingsContext` ولا أي حالة عامة.

**بوابة:** اختبارا `half-up` و`R-SALE-3` ينجحان.

## Task 4 — إجماليات الإيصال (أخضر كامل)

**الملف:** نفسه. أضف:

```ts
export interface QbposTaxContext {
  taxRatePercent: number;
  isTaxInclusive: boolean;
  collectTax: boolean;
  shippingAmount: number;
}

export interface QbposReceiptTotalsInput {
  lines: readonly QbposReceiptLineInput[];
  tax: QbposTaxContext;
  globalDiscountPercent?: number;
  globalDiscountFixedAmount?: number;
}

export interface QbposReceiptTotalsResult {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  taxableSales: number;
}
```

`export function computeReceiptTotalsDerived(input, cfg = DEFAULT_QBPOS_PARITY_CONFIG): QbposReceiptTotalsResult` — الخوارزمية بالترتيب:

1. لكل سطر احسب القيم **غير المقربة** `rawPrice` و`rawDiscount` و`rawNet = rawPrice - rawDiscount`؛
   و`taxableSalesRaw` = مجموع `rawNet` للأسطر التي لها `taxCode`، أو كل الأسطر إن لم يحدد أي سطر `taxCode` (نموذج المعدل الواحد).
2. وضع `half-up`: `subtotal = round(∑round(rawPrice per line))`؛
   `discount = round(∑round(rawDiscount per line) + خصم عام)`.
   وضع `receipt-level`: اجمع القيم غير المقربة أولاً ثم قرّب `subtotal` و`discount` مرة واحدة في النهاية.
   `shipping = round(shippingAmount)`.
3. الخصم العام: نسبة مئوية تُقَصّ إلى `[0,100]` وتُحسب من `subtotal`، أو مبلغ ثابت (`globalDiscountFixedAmount`) أيّهما أكبر من صفر؛ يُجمع مع خصوم السطور؛ ثم يُقَصّ المجموع إلى `[0, subtotal]`؛ `net = max(0, subtotal - discount)`.
4. قاعدة الضريبة (مصحّحة بعد مراجعة 2026-11-25): قاعدة واحدة مقطوعة في كلا وضعي التقريب:
   `taxBase = max(0, net + (cfg.shippingTaxable ? shipping : 0))`؛
   `tax = round(taxBase * rate/100)`؛ أي أن الخصم العام يدخل القاعدة ولا تظهر ضريبة سالبة حتى مع تجاوز الخصم.
   إذا `collectTax=false` → `tax=0, taxableSales=0`.
   إذا `isTaxInclusive` → `tax = taxBase - taxBase/(1+rate/100)` و`total = net + shipping`؛
   ويبقى `taxableSales` محسوباً (`collectTax=true`) ولا يُصفَّر لمجرد أن الأسعار شاملة للضريبة.
   وإلا → `total = net + shipping + tax`.
   الفرق بين وضعي التقريب يظهر في `subtotal`/`discount`، لا في قيمة الضريبة النهائية.
5. `discountBeforeTax=false`: تُحسب الضريبة على `subtotal + shippingTaxable?shipping` قبل الخصم، ثم يُطرح الخصم من `total`؛ يُوثَّق كخيار إعداد لا كفرع تحقق.
6. كل الناتج النهائي يمر عبر `roundHalfUpDerived(..., cfg.decimals)`، وكذلك `taxableSales`.
7. `taxRatePercent` و`isTaxInclusive` و`collectTax` تُقرأ **من `input.tax` فقط**؛ لا ثوابت ضريبية في الكود.

**بوابة:** كل اختبارات Task 2 ما عدا الكمية والترقيم والـ adapter تنجح.

## Task 5 — الكمية المتاحة، الترقيم، والمحوّل (أخضر نهائي)

**الملف:** نفسه.

```ts
export interface QbposAvailableQtyInput {
  onHand: number;
  held: number;
  pending: number;
}
```

- `export function computeAvailableQuantityDerived(input, cfg = DEFAULT...): number` —
  `const available = onHand - held - pending;` ثم `return cfg.allowNegativeAvailableQuantity ? available : Math.max(0, available);`
  (لا تغيير في `Product`؛ قيم `onHand/held/pending` يمرّرها caller في الإدخال).
- `export function nextInvoiceNumberDerived(existingNumbers: readonly number[], _cfg = DEFAULT...): number` —
  تجاهل القيم غير المنتهية والسالبة؛ `max + 1`؛ المصفوفة الفارغة `[]` → `1`. التصفية لكل شركة مهمة caller. لا إعادة استخدام، والحجز/الإلغاء غير مؤكد ويُوثَّق.
- `export function fromCartItem(item: CartItem, options?: { targetCurrency?: string; exchangeRates?: Record<string, number>; language?: AppLanguage }): QbposReceiptLineInput` —
  يستدعي `getCartItemUnitPricing` من `../pos-calculations.ts` (استيراد أحادي الاتجاه، لا دورة) ليحصل على `unitPrice`، ويمرّر `product.id`, `quantity`, `itemDiscountPercent`, `product.previousSellingPrice` كـ `originalPrice`, و`product.costPrice` كـ `unitCost`. حقل `priceLevel` يبقى غير معرَّف لأن `CartItem` لا يحمل مستوى سعر؛ يُوثَّق كقيود معروف. لا يعدّل `CartItem`.

**بوابة:** `npx tsx --test src/lib/__tests__/qbpos-derived-arithmetic.test.ts` → كل الاختبارات الجديدة ناجحة. ثم `npm run lint` و`npm test` (المتوقع 277/0: 265 + 12).

## Task 6 — التوثيق ووسم DERIVED

**الملفات:** `docs/qbpos-behavior-spec.md`, `docs/superpowers/reports/2026-11-23-qbpos-parity-progress.md`, `.superpowers/sdd/2026-11-23-qbpos-parity-android-pos/progress.md`, `docs/qbpos/05-ui-screenshot-map.md`

- في المواصفة: أضف `[DERIVED]` بجانب `R-TAX-4`, `R-SALE-2`, `R-SALE-3`, `R-ITEM-3` (و`R-SALE-5` للترقيم المشتق) مع سطر: «التنفيذ الحالي مشتق من تعريفات الحقول، بانتظار مصدر حي ثانٍ؛ حالة `pending` لم تتغير». حدّث سطر «must be verified before implementing; do not guess» ليقول إن التنفيذ المشتق كُتب بوسم واضح ولا يُعدّ تحققاً.
- في التقرير وسجل SDD: سجّل القرارين (مكتبة فقط، معدل واحد)، وقيود `R-TAX-2/3`، واسم الوحدة والاختبارات، ورقم الاختبارات الجديد.
- في خريطة اللقطات: أضف سطراً أن اللقطات لا ترتقي بالقواعد الحسابية وأن `SDKrest.exe` مسار ترقية لاحق.
- لا تغيير في `docs/superpowers/specs/...` عدا ما سبق موافقته.

## Task 7 — التحقق النهائي والالتزام

1. `npm run lint` → exit 0.
2. `npm test` → 280 pass / 0 fail (265 + 15). لا تخفيض عتبات `performance-benchmarks.test.ts`؛ إن فشلت بضغط CPU أعد التشغيل بعد هدوء Ghidra.
3. `npm run apk:build` مع توجيه `JAVA_HOME` إلى JDK 25 → نجاح؛ سجّل حجم `android/app/build/outputs/apk/debug/app-debug.apk`.
4. تأكيد الفرع: `git status --short --branch` (قد يحتاج المسار الكامل لـ git.exe إن لم يكن على PATH). ثم `git add` للملفات المذكورة فقط و`git commit -m "feat(qbpos): add derived arithmetic library with parity config"` على `qbpos-parity`. **لا push ولا PR.**
5. تقرير ختامي بالعربية يذكر: ما نُفّذ، وسم `[DERIVED]` و`pending`، ونتائج الأوامر الثلاثة، وحجم APK.

## مخاطر معروفة / استثناءات

- إضافة حقل إلى `INITIAL_SETTINGS` قد تلمس اختبار `fresh-installation-acceptance` إن كان يقارن الكائن بـ deepEqual؛ إن حدث، عالجه بإضافة الحقل للمتوقع في **اختبار جديد** لا بتعديل اختبار قائم، أو اجعل الحقل اختيارياً في `INITIAL_SETTINGS` إن لزم (لا قيمة سلوكية له في مسار البيع الحي).
- `git` غير موجود على PATH في PowerShell؛ استخدم `C:\Program Files\Git\cmd\git.exe` أو `where.exe git` قبل الالتزام.
- أي تغيير على `pos-calculations.ts` محظور في هذه الخطة؛ المحوّل يستورد منه فقط.
