# خطة التنفيذ: الاستقرار أولاً — حفظ موثوق وتقارير محدّثة

**التاريخ:** 2026-11-25  
**التصميم المعتمد:** `docs/superpowers/specs/2026-11-25-app-stability-first-design.md`  
**الفرع:** `qbpos-parity` — بلا push ولا PR.  
**المشروع:** `C:\Users\yasein\Downloads\ANDROID-POS-01-main (2)\ANDROID-POS-01-main`

## هدف الخطة

جعل إضافة المنتجات والبيع وتحديث التقارير مساراً موثوقاً قابلاً للتشخيص، دون تغيير معادلات الحساب. يجب أن يرى المستخدم بالعربية: هل حُفظت البيانات أم لا، وحجم آخر حفظ، وعدد السجلات التي يقرأها التقرير، وعدد المعاملات المستبعدة بالتاريخ/الفرع.

## قواعد تنفيذ إلزامية

1. TDD لكل مهمة: اكتب الاختبار الجديد → شغّله وأكّد فشله → أنفّذ → شغّله وأكّد نجاحه → `npm run lint`.
2. **لا تعديل أي اختبار قائم** (`persist-storage-helpers.test.ts`, `performance-benchmarks.test.ts`, `acceptance-audit.test.ts`, ...) ولا أي عتبة أداء.
3. لا تعديل `src/lib/pos-calculations.ts`، ولا وحدة QBPOS المشتقة، ولا `@capacitor.config`.
4. لا فتح أو تعديل `loria` / `sgarh`.
5. تطبيق أنماط TypeScript في `AGENTS.md` / `.agents/skills/typescript/SKILL.md`: كائنات `as const` ثم اشتقاق الأنواع، واجهات مسطّحة، `import type`، ولا `any` في الكود أو الاختبارات الجديدة.
6. كل مهمة تنتهي بـ commit محلي صغير برسالة واضحة. لا push.

## الملفات المتوقع إضافتها

- `src/lib/persist-result.ts`
- `src/lib/persist-events.ts`
- `src/lib/__tests__/persist-result.test.ts`
- `src/lib/__tests__/persist-events.test.ts`
- `src/lib/__tests__/persist-status-ui.test.ts`
- `src/lib/product-image-limits.ts`
- `src/lib/__tests__/product-image-limits.test.ts`
- `src/lib/analytics-branch-options.ts`
- `src/lib/__tests__/analytics-branch-options.test.ts`
- `src/lib/__tests__/checkout-branch-scope.test.ts`
- `src/lib/report-data-freshness.ts`
- `src/lib/__tests__/report-data-freshness.test.ts`

## الملفات المتوقع تعديلها

- `src/context/pos-storage-helpers.ts`
- `src/context/domains/usePersistStorageState.ts`
- `src/context/POSContext.tsx`
- `src/components/settings/SettingsView.tsx`
- `src/components/products/ProductsView.tsx`
- `src/components/analytics/BusinessIntelligenceDashboard.tsx`
- `src/components/reports/ReportsView.tsx`
- `src/context/domains/useCatalogAndCartDomain.ts`

---

## المهمة 1 — عقد نتيجة الحفظ وتصنيف الخطأ

### الاختبار RED

أنشئ `src/lib/__tests__/persist-result.test.ts` واكتب اختبارات `node:test` تغطي:

1. `classifyPersistError` يعيد `PERSIST_ERROR_KINDS.QUOTA` لخطأ باسم `QuotaExceededError` ولخطأ يحمل `code = 22` أو `code = 1014`، ويعيد `UNKNOWN` لخطأ عادي و لـ `undefined`.
2. `estimateSerializedBytes('أحمد')` يعيد عدد بايتات UTF-8 الصحيح عبر `TextEncoder` (ليس `length`).
3. `buildPersistResult` ينتج كائناً مسطّحاً يحمل `ok`, `outcome`, `key`, `bytes`, `errorKind`, `errorMessage?`, `at`.

شغّل:
`npx tsx --test --test-concurrency=1 src/lib/__tests__/persist-result.test.ts` → يجب أن يفشل لأن الوحدة غير موجودة.

### التنفيذ

أنشئ `src/lib/persist-result.ts` بالعقود التالية حرفياً:

```ts
export const PERSIST_OUTCOMES = {
  OK: 'ok',
  PARTIAL: 'partial',
  FAILED: 'failed',
  SKIPPED: 'skipped',
} as const;
export type PersistOutcome = (typeof PERSIST_OUTCOMES)[keyof typeof PERSIST_OUTCOMES];

export const PERSIST_ERROR_KINDS = {
  NONE: 'none',
  QUOTA: 'quota',
  UNKNOWN: 'unknown',
} as const;
export type PersistErrorKind =
  (typeof PERSIST_ERROR_KINDS)[keyof typeof PERSIST_ERROR_KINDS];

export interface PersistResult {
  ok: boolean;
  outcome: PersistOutcome;
  key: string;
  mirrorKey?: string;
  bytes: number;
  errorKind: PersistErrorKind;
  errorMessage?: string;
  at: string;
}
```

- `classifyPersistError(error: unknown): PersistErrorKind` — استخدم type guard للوصول إلى `code` بدل `any`.
- `estimateSerializedBytes(serialized: string): number` — استخدم `TextEncoder` مع fallback إلى `serialized.length` إن لم يكن متاحاً.
- `buildPersistResult(params: BuildPersistResultParams): PersistResult` — واجهة معاملات مسطّحةSeparate interface، ولا كائنات متداخلة inline.
- `INITIAL_PERSIST_RESULT` ليس مطلوباً؛ لا تضيف حالة محفوظة جديدة.

### التحقق

`npx tsx --test --test-concurrency=1 src/lib/__tests__/persist-result.test.ts` ثم `npm run lint`.

> **Commit:** `feat(persist): add typed local persistence result contracts`

---

## المهمة 2 — إرجاع النتيجة من `persistCompanyScopedSlice`

### الاختبار RED

أضف اختبارات جديدة في `src/lib/__tests__/persist-result.test.ts` (دون لمس الملف القديم) باستخدام mock localStorage محلي النطاق داخل الملف الجديد:

1. عند نجاح الكتابة الأساسي والمرآة: `outcome === OK`، `ok === true`، `bytes > 0`، `errorKind === NONE`، والقيمتان مكتوبتان.
2. عند رمي `QuotaExceededError` أثناء الكتابة الأساسي: `outcome === FAILED`، `errorKind === QUOTA`، لا تُكتب المرآة، ولا يُستدعى `removeItem`، والدالة لا ترمي استثناءً.
3. عند فشل المرآة فقط: `outcome === PARTIAL`، المفتاح الأساسي موجود، `mirrorKey` هو مفتاح المرآة، و `ok === false`.
4. في وضع `PRACTICE` دون `practiceKey`: `outcome === SKIPPED`، `bytes === 0`.

### التنفيذ

في `src/context/pos-storage-helpers.ts`:

- استورد `buildPersistResult`, `classifyPersistError`, `estimateSerializedBytes`, `PERSIST_OUTCOMES`, `PersistResult` من `../lib/persist-result` (الأنواع بـ `import type`).
- غيّر توقيع `persistCompanyScopedSlice<T>(...)` من `: void` إلى `: PersistResult`.
- استبدل `try { ... } catch {}` بثلاث محاولات منفصلة:
  1. `JSON.stringify(value)` داخل `try`؛ عند الفشل أعد نتيجة `FAILED` بمفتاح `prodBaseKey` و `errorKind = UNKNOWN` ورسالة الخطأ.
  2. اكتب المفتاح الأساسي (`practiceKey` في وضع PRACTICE، وإلا `getCompanyStorageKey(prodBaseKey, currentCompanyId)`) داخل `try`؛ عند الفشل أعد `FAILED` فوراً ولا تكتب المرآة.
  3. في PRODUCTION فقط وإذا `mirrorGlobalProdKey === true`، اكتب `prodBaseKey` داخل `try`؛ عند الفشل أعد `PARTIAL` مع `mirrorKey`.
  4. عند النجاح الكامل أعد `OK`؛ عند PRACTICE بلا مفتاح أعد `SKIPPED`.
- احتفظ بترتيب الكتابة الحالي: الشركة أولاً، المرآة ثانياً. **لا حذف لأي بيانات.**

> ملاحظة: الاختبار القديم يستدعي الدالة دون قراءة القيمة المرجعة، فيبقى متوافقاً دون تعديل.

### التحقق

`npx tsx --test --test-concurrency=1 src/lib/__tests__/persist-result.test.ts src/lib/__tests__/persist-storage-helpers.test.ts` ثم `npm run lint`.

> **Commit:** `fix(persist): surface storage write failures instead of swallowing them`

---

## المهمة 3 — نقل النتيجة إلى الواجهة عبر أحداث مكتوبة

### الاختبار RED

أنشئ `src/lib/__tests__/persist-events.test.ts` مع mock لـ `window` و `CustomEvent`:

1. `publishPersistResult(result)` يرسل حدثاً باسم `PERSIST_EVENTS.RESULT` و `detail` هو نفس الكائن.
2. `subscribePersistResult(listener)` يستقبل النتيجة ويعيد دالة إلغاء subscription تمنع الاستقبال بعد استدعائها.
3. `requestPersistRetry()` يرسل `PERSIST_EVENTS.RETRY`.
4. `subscribePersistRetry(listener)` يستقبل الطلب ويلغي بشكل صحيح.
5. عند غياب `window` لا تُرَمى أي استثناءات (بيئة Node).

### التنفيذ

أنشئ `src/lib/persist-events.ts`:

```ts
export const PERSIST_EVENTS = {
  RESULT: 'pos-local-persist-result',
  RETRY: 'pos-local-persist-retry',
} as const;
export type PersistEventName =
  (typeof PERSIST_EVENTS)[keyof typeof PERSIST_EVENTS];

export type PersistResultListener = (result: PersistResult) => void;
export type PersistRetryListener = () => void;
```

- دوال `publishPersistResult`, `subscribePersistResult`, `requestPersistRetry`, `subscribePersistRetry`.
- استخدم type guard للتحقق من `detail` بدل `any`.
- استخدم `typeof window !== 'undefined'` قبل إضافة/إرسال الأحداث.

ثم في `src/context/domains/usePersistStorageState.ts`:

- استورد `useState` و `publishPersistResult` و `subscribePersistRetry`.
- داخل `usePersistCompanyScopedSlice`:
  - أضف `const [retryToken, setRetryToken] = useState(0);`
  - `useEffect(() => subscribePersistRetry(() => setRetryToken((n) => n + 1)), []);`
  - احفظ نتيجة `persistCompanyScopedSlice(...)` في متغير `result`، ثم استدعِ `publishPersistResult(result)` قبل `onAfterPersist`.
  - أضف `retryToken` إلى مصفوفة dependencies في `useEffect` الحالي.
- **لا تغيّر أياً من الـ13 استدعاءً لـ `usePersistCompanyScopedSlice` في `POSContext.tsx` في هذه المهمة.**

### التحقق

`npx tsx --test --test-concurrency=1 src/lib/__tests__/persist-events.test.ts` ثم `npm run lint`.

> **Commit:** `feat(persist): publish local save results and retry events`

---

## المهمة 4 — حالة الحفظ داخل `POSContext` وزر إعادة المحاولة

### الاختبار RED

أنشئ `src/lib/__tests__/persist-status-ui.test.ts` واختبر دالة نقية `buildPersistStatusMessage` (تُضاف في المهمة نفسها):

1. عند `FAILED` و `errorKind = QUOTA` بالعربية: النص يحتوي على «السعة» واسم المفتاح.
2. عند `PARTIAL`: النص يحتوي على «النسخة العامة» ولا يدّعي فقدان البيانات.
3. عند `OK`: النص يحتوي على «آخر حفظ ناجح» وعدد البايتات.
4. عند حالة ابتدائية فارغة: يعيد `null`.
5. بالإنجليزية: يعيد نصاً إنجليزياً مكافئاً لا كلمات عربية.

### التنفيذ

في `src/lib/persist-result.ts` أضف:

```ts
export const PERSIST_STATUS_ACTIONS = {
  RESULT: 'result',
  RETRY: 'retry',
} as const;

export interface PersistStatusActionResult {
  type: typeof PERSIST_STATUS_ACTIONS.RESULT;
  result: PersistResult;
}
export interface PersistStatusActionRetry {
  type: typeof PERSIST_STATUS_ACTIONS.RETRY;
}
export type PersistStatusAction =
  | PersistStatusActionResult
  | PersistStatusActionRetry;

export interface PersistStatusState {
  lastResultByKey: Readonly<Record<string, PersistResult>>;
  retryToken: number;
}

export const INITIAL_PERSIST_STATUS: PersistStatusState = {
  lastResultByKey: {},
  retryToken: 0,
};
```

- `reducePersistStatus(state, action)` — يحدّث المفتاح بالاسم `result.key`، ويزيد `retryToken` عند `RETRY`.
- `buildPersistStatusMessage(state: PersistStatusState, isAr: boolean): string | null` — يختار أهم نتيجة بالأولوية `FAILED` ثم `PARTIAL` ثم أحدث `OK`، ويتجاهل `SKIPPED`.

في `src/context/POSContext.tsx`:

- استورد `useReducer` من React، و `subscribePersistResult`, `requestPersistRetry` و دوال/أنواع الحالة الجديدة.
- أضف إلى `POSContextType` (بجوار `workspaceMode`):
  - `persistStatus: PersistStatusState;`
  - `retryLocalPersistence: () => void;`
- داخل المكوّن:
  - `const [persistStatus, dispatchPersistStatus] = useReducer(reducePersistStatus, INITIAL_PERSIST_STATUS);`
  - `useEffect(() => subscribePersistResult((result) => dispatchPersistStatus({ type: PERSIST_STATUS_ACTIONS.RESULT, result })), []);`
  - `const retryLocalPersistence = useCallback(() => requestPersistRetry(), []);`
  - أضف الحقلين إلى `posContextValue` في `useMemo` عند السطر 1689، وأضفهما إلى dependency array الخاص به.
- لا تضيف أي مفتاح `localStorage` جديد.

في `src/components/settings/SettingsView.tsx`:

- استورد `AlertTriangle`, `CheckCircle` (موجودان أصلاً) و `buildPersistStatusMessage`.
- أضف `persistStatus`, `retryLocalPersistence` إلى destructuring لـ `usePOS()`.
- احسب `persistMessage = buildPersistStatusMessage(persistStatus, isAr)`.
- أضف `AppCard` بعد بطاقة «النسخ الاحتياطي» مباشرةً بعنوان عربي «حالة الحفظ المحلي»، يعرض النص وزر `TactileButton` بعنوان «إعادة المحاولة» عند `FAILED` أو `PARTIAL` فقط. لا نافذة منبثقة ولا مقاطعة للبيع.

### التحقق

`npx tsx --test --test-concurrency=1 src/lib/__tests__/persist-status-ui.test.ts` ثم `npm run lint`.

> **Commit:** `feat(settings): show local save status and retry action`

---

## المهمة 5 — حد أقصى لحجم صورة المنتج

### الاختبار RED

أنشئ `src/lib/__tests__/product-image-limits.test.ts`:

1. data URL صغير (`data:image/webp;base64,AAAA`) → `ok === true`, `bytes > 0`.
2. سلسلة عشوائية أكبر من `PRODUCT_IMAGE_LIMITS.MAX_DATA_URL_BYTES` → `ok === false`, `errorCode === PRODUCT_IMAGE_ERROR_CODES.TOO_LARGE`، و `bytes` يتجاوز الحد.
3. نص لا يبدأ بـ `data:image/` → `INVALID_FORMAT`.
4. السلسلة الفارغة → `ok === true`, `bytes === 0` (لا صورة).

### التنفيذ

أنشئ `src/lib/product-image-limits.ts`:

```ts
export const PRODUCT_IMAGE_LIMITS = {
  MAX_DATA_URL_BYTES: 512 * 1024,
} as const;

export const PRODUCT_IMAGE_ERROR_CODES = {
  TOO_LARGE: 'PRODUCT_IMAGE_TOO_LARGE',
  INVALID_FORMAT: 'PRODUCT_IMAGE_INVALID_FORMAT',
} as const;
export type ProductImageErrorCode =
  (typeof PRODUCT_IMAGE_ERROR_CODES)[keyof typeof PRODUCT_IMAGE_ERROR_CODES];

export interface ProductImageValidationResult {
  ok: boolean;
  bytes: number;
  errorCode?: ProductImageErrorCode;
}
```

- `validateProductImageDataUrl(dataUrl?: string): ProductImageValidationResult` — يستخدم `estimateSerializedBytes` من `persist-result.ts`، ولا يستخدم DOM.
- في `src/components/products/ProductsView.tsx`:
  - استورد الدالة والثوابت.
  - بعد السطر 1061 (`const cleanImage = formImage.trim() || undefined;`) تحقق:
    - إن كانت النتيجة `INVALID_FORMAT` أو `TOO_LARGE`، استدعِ `setErrorMessage(...)` برسالة عربية واضحة تتضمن الحد بالكيلوبايت، ثم `return` قبل بناء `payload`.
  - لا تغيّر منطق الضغط في `performance-monitor.ts`، ولا تضيف fallback إلى الصورة غير المضغوطة.

### التحقق

`npx tsx --test --test-concurrency=1 src/lib/__tests__/product-image-limits.test.ts` ثم `npm run lint`.

> **Commit:** `fix(products): reject oversized inline images before saving`

---

## المهمة 6 — ربط البيع بالفرع النشاط وخيارات BI الحقيقية

### الاختبار RED

1. أنشئ `src/lib/__tests__/checkout-branch-scope.test.ts`: اقرأ نص `useCatalogAndCartDomain.ts` وتأكد أن كائن `newTransaction` يحتوي على السطر `branchId: activeBranchId` قبل حقل `items` (حارس مصدر، لا اختبار سلوكي كامل).
2. أنشئ `src/lib/__tests__/analytics-branch-options.test.ts` للدالة `buildAnalyticsBranchOptions`:
   - فرعان نشطان مع `nameAr` → خياران بالعربية وبالمعرّفات الحقيقية `br-...`.
   - فرع `isActive === false` يُستبعد.
   - قائمة فارغة → يعيد مصفوفة فارغة فقط، ويترك مهمة «كل الفروع» للواجهة.

### التنفيذ

في `src/context/domains/useCatalogAndCartDomain.ts`:

- داخل كائن `newTransaction` عند السطر 367 أضف مباشرةً `branchId: activeBranchId,` قبل `timestamp` (أو قبل `items`). المتغير متاح أصلاً في الـ params عند السطر 78.

أنشئ `src/lib/analytics-branch-options.ts`:

```ts
export interface AnalyticsBranchOption {
  id: string;
  nameAr: string;
  name: string;
}
export function buildAnalyticsBranchOptions(
  branches: readonly BranchRecord[],
): AnalyticsBranchOption[];
```

- استخدم `import type { BranchRecord } from './types'`.
- لا `any`، ولا ثوابت فرع جديدة؛ عند غياب الاسم العربي استخدم `name`.

في `src/components/analytics/BusinessIntelligenceDashboard.tsx`:

- أضف `branches` إلى destructuring من `usePOS()`.
- احسب `branchOptions = useMemo(() => buildAnalyticsBranchOptions(branches), [branches])`.
- استبدل حلقة `DEFAULT_ANALYTICS_BRANCHES.map(...)` في القائمة عند السطر 855 بحلقة `branchOptions.map(...)`، مع الإبقاء على `<option value="all">كل الفروع</option>` أولاً.
- لا تغيّر منطق `filters` أو `resolveAnalyticsDateWindow` أو أي حساب.

### التحقق

`npx tsx --test --test-concurrency=1 src/lib/__tests__/checkout-branch-scope.test.ts src/lib/__tests__/analytics-branch-options.test.ts` ثم `npm run lint`.

> **Commit:** `fix(reports): scope new sales to active branch and use real branch options`

---

## المهمة 7 — شريط عدد السجلات التي يقرأها التقرير

### الاختبار RED

أنشئ `src/lib/__tests__/report-data-freshness.test.ts`:

1. مصفوفات فيها 3 منتجات و2 معاملات و1 حركة مخزون، كل المعاملات داخل آخر 30 يوماً → `excludedTransactionCount === 0` والعدود الثلاثة صحيحة.
2. معاملة بتاريخ قبل 31 يوماً (مع `referenceDate` ثابت لضمان الحتمية) → `excludedTransactionCount === 1` والباقي محسوب.
3. معاملات بتاريخ حدودي (اليوم نفسه) لا تُستبعد.
4. مصفوفات فارغة → كل العدود صفر، بلا استثناء.

### التنفيذ

أنشئ `src/lib/report-data-freshness.ts`:

```ts
export interface ReportDataFreshnessParams {
  products: readonly Product[];
  transactions: readonly Transaction[];
  stockMovements: readonly StockMovement[];
  windowDays?: number;
}

export interface ReportDataFreshness {
  productCount: number;
  transactionCount: number;
  stockMovementCount: number;
  excludedTransactionCount: number;
}

export function buildReportDataFreshness(
  params: ReportDataFreshnessParams,
  referenceDate?: Date,
): ReportDataFreshness;
```

- الافتراضي `windowDays = 30`.
- اعتبر المعاملة مستبعدة إذا كان `new Date(transaction.timestamp)` قبل بدء اليوم الذي يسبق `referenceDate` بـ `windowDays` يوماً (احسب بدء اليوم بـ `setHours(0,0,0,0)`). تجاهل التواريخ غير الصالحة بأمان.
- استخدم `import type` للأنواع الثلاثة من `./types`.

في `src/components/reports/ReportsView.tsx`:

- استورد الدالة ونوع النتيجة.
- بعد `analytics` `useMemo` أضف:
  `const freshness = useMemo(() => buildReportDataFreshness({ products, transactions, stockMovements }), [products, transactions, stockMovements]);`
- أضف شريطاً صغيراً داخل قسم التقارير الكلاسيكية/العامة (قبل أول بطاقة أرقام) بالنص العربي:
  `السجلات المستخدمة: N منتج · N عملية بيع · N حركة مخزون`
  وإذا `excludedTransactionCount > 0` أضف جملة: `N عملية بيع خارج نافذة 30 يوماً`.
- لا تغيّر `computeStoreReportAnalytics` ولا أي رقم مالي.

### التحقق

`npx tsx --test --test-concurrency=1 src/lib/__tests__/report-data-freshness.test.ts` ثم `npm run lint`.

> **Commit:** `feat(reports): show live record counts and excluded transactions`

---

## المهمة 8 — التحقق النهائي

### أوامر إلزامية

من جذر المشروع وبعد كل مهمة تمّ تنفيذها:

```powershell
npm run lint
npm test
$env:JAVA_HOME='C:\Users\yasein\AppData\Local\Temp\opencode\jdk25-extract\jdk-25.0.5.1+2'
npm run apk:build
```

الشروط:

- `npm run lint` يخرج بـ exit 0.
- `npm test` لا يُظهر أي fail، ولا تُخفَّض عتبات `performance-benchmarks.test.ts` أو `acceptance-audit.test.ts`.
- `npm run apk:build` ينتج `android/app/build/outputs/apk/debug/app-debug.apk`. سجّل الحجم و `Get-FileHash` في تقرير `.superpowers/sdd/2026-11-25-app-stability-first/progress.md`.
- لا push ولا PR.

### قبول يدوي على جهاز تجريبي (لا `loria` / `sgarh`)

1. أنشئ شركة تجريبية جديدة، أضف 50 منتجاً منهم منتج بصورة مضغوطة أقل من 512KB → لا إغلاق للتطبيق، ويظهر «آخر حفظ ناجح» في الإعدادات.
2. جرّب صورة أكبر من 512KB → يظهر خطأ عربي واضح ولا يُحفظ المنتج.
3. نفّذ بيعاً، افتح التقارير الافتراضية → يزداد عدد «عمليات البيع»، ثم أعد فتح التطبيق → يبقى العدد محدثاً.
4. غيّر نافذة BI إلى «اليوم» → يظهر تنبيه بعدد المعاملات خارج النافذة بدل صمتها.
5. غيّر الفرع إلى فرع حقيقي من الشركة التجريبية → لا تختفي المعاملة التي سُجّلت بالفرع النشط.

### تقرير الختام

أنشئ `.superpowers/sdd/2026-11-25-app-stability-first/progress.md` بالقرارات، نتائج الأوامر، حجم الـAPK، والملاحظة الصريحة: «لم يتحقق بعد من سبب الانهيار الأصلي على جهاز المستخدم؛ هذا العمل يزيل أوضح مسارات الفشل ويضيف تشخيصاً مرئياً.»
