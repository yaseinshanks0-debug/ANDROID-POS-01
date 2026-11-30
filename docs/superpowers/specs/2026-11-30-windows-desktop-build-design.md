# تصميم: بناء والتحقق من تطبيق الويندوز — المرحلة 1 (2026-11-30)

## النية ولماذا

المستخدم طلب تطبيق ويندوز، ثم حسم النطاق: **الويندوز فقط الآن**، والوكيل/النموذج (Ollama) مؤجَّل. المشروع يحتوي بالفعل على بنية Electron نصف مكتملة؛ الهدف إكمالها وإنتاج ملف قابل للتثبيت والتشغيل، لا اختراع تطبيق جديد.

## الأهداف

1. جعل `npm run exe:build` يعمل فعلياً بإضافة تبعيات النشر الناقصة.
2. إنتاج `release-exe/D-POS-v2.6.0-Setup.exe` (NSIS x64) و`release-exe/D-POS-v2.6.0-Portable.exe` من الواجهة العربية الحالية نفسها المستخدمة في الأندرويد.
3. التحقق من نجاح البناء، تسجيل الحجم وSHA-256، وتوثيق خطوات إعادة البناء.
4. الحفاظ على `npm run lint` و`npm test` نظيفين، وبcommit محلي صغير.

## غير الأهداف (Non-goals)

- أي عمل على الوكيل/الذكاء الاصطناعي/Ollama في هذه الدفعة (مؤجَّل بالكامل).
- Tauri أو .NET WPF أو إعادة كتابة الواجهة/المنطق المالي.
- تعديل `src/lib/pos-calculations.ts`، أو أي اختبار قائم، أو عتبات الأداء، أو `exchange-rate-repricing.ts`.
- فتح/تعديل `loria` أو `sgarh`، أو ترحيل بيانات، أو اختراع أسعار صرف.
- push أو PR؛ الفرع `qbpos-parity` والCommit محلي صغير.

## ما الذي سيجعل هذا فشلاً حتى لو نجح البناء

- ادعاء أن `.exe` جاهز وهو لم يُبنَ فعلياً، أو بناء من `dist` قديم قبل تشغيل `win:prepare`.
- تعديل منطق التطبيق بحجة «إصلاح البناء» بينما الخلل في التبعيات/الإعداد فقط.
- ترك `.data/*.json` ملوّثة بآثار `npm test` داخل الـcommit.
- كسر الـ345 اختباراً القائمة أو إضافة تبعية غير متوافقة مع Electron 33.4.0.

## الأرضية الموثّقة بالقراءة

- `electron/main.cjs`: نافذة Electron أصلية تشغّل خادم Express مدمجاً + مزامنة LAN، وتكتب سجلاً في `app.getPath('userData')`.
- `electron-builder.json`: `appId=com.dqnamo.pos`، `productName=D POS - Point of Sale`، `electronVersion=33.4.0`، إخراج `release-exe`، هدفان `nsis` و`portable` لـ`x64`، أسماء `D-POS-v${version}-Setup.exe` و`D-POS-v${version}-Portable.exe`.
- `package.json`: `main=electron/main.cjs`، سكربتات `win:prepare` (verify + lint + test + build + server:bundle + exe:stage-ui) و`exe:build` (verify + build + bundle + stage + electron-builder --win --x64 --publish never).
- **الفجوة**: `electron` و`electron-builder` غير مُعلنين في `devDependencies`، وغير موجودين في `node_modules`؛ لذا `npx electron-builder` و`require('electron')` غير مضمونين. `dist` موجود و`node_modules` بقية الحزم مثبتة.
- الحالة قبل التنفيذ: HEAD `1721071`، الشجرة نظيفة، `npm test` 345/345، `npm run lint` exit 0.

## المسارات (Approaches)

| المسار | الفكرة | القرار |
|---|---|---|
| 1 | إكمال Electron الموجود: تبعيات ← prepare ← build ← تحقق | **مختار** |
| 2 | Tauri أصلي أخف | مؤجَّل |
| 3 | .NET WPF أصلي كامل | مُستبعد (إعادة كتابة كاملة) |

## التنفيذ المقترح

1. **RED أولاً**: إضافة اختبار config جديد `src/lib/__tests__/windows-build-config.test.ts` (يُلتقط تلقائياً بواسطة نمط `src/lib/__tests__/*.test.ts` في `npm test`) يتحقق من: وجود `electron` و`electron-builder` في `devDependencies`، توافق إصدار Electron مع `electronVersion` في `electron-builder.json`، وجود هدفَي `nsis` و`portable` لـ`x64`، أن `exe:build` يستخدم `--win --x64 --publish never`، وأن `electron/main.cjs` موجود. يعمل الاختبار بالـ`fs` فقط، بلا شبكة، ويفشل قبل إضافة التبعيات.
2. **GREEN**: إضافة `electron` و`electron-builder` إلى `devDependencies` وتثبيت (`npm install`) حتى يُحدَّث `package-lock.json`، ثم إعادة `npm test`. لا تعديل أي اختبار قائم.
3. تشغيل `npm run win:prepare` (lint + tests + build + server bundle + stage UI). إذا لوّثت الاختبارات `.data/*.json`، تُستعاد عبر `git checkout -- .data` قبل أي commit.
4. تشغيل `npm run exe:build` ومعالجة أخطاء البناء الظاهرة فقط (مسارات، تبعيات NSIS، استبعاد `node_modules`) دون تغيير منطق التطبيق.
5. التحقق: وجود الملفين، أحجام غير صفرية، `Get-FileHash` مع SHA-256، ومحاولة تشغيل `Portable.exe` إن أمكن؛ يُسجَّل ما لم يمكن التحقق منه صراحةً.
6. توثيق أمرَي البناء والناتج (الحجم/الهاش) في مستند قصير تحت `docs/`، ثم Commit صغير منفصل لكل خطوة منطقية.

## قواعد الـTDD والتحقق

- الاختبار الجديد يُكتب قبل تعديل `package.json` ويُشغَّل ليُظهر RED، ثم يُعاد بعد التثبيت ليُظهر GREEN.
- `npm run lint` يجب أن يبقى exit 0؛ `npm test` يجب أن يمرّ بالكامل (345 + الاختبار الجديد). أي فشل في benchmark زمني يُعاد تشغيله منفرداً دون تعديل أي عتبة.
- لا تُعدَّل اختبارات قائمة ولا عتبات أداء، ولا يُضاف `any` أو استيراد أنواع غير `import type` في الاختبار الجديد (rules `AGENTS.md`).
- قبل كل commit: `git status` نظيف عما عدا الملفات المقصودة، و`.data` مستعادة.

## المخاطر والتخفيف

| الخطر | التخفيف |
|---|---|
| `npm install` يحتاج شبكة/تنزيل ثقيل | يُسجَّل الفشل صراحةً ولا يُخفى؛ لا تعديل عتبات أو اختبارات |
| Electron 33.4.0 غير متاح كإصدار npm مطابق | اختيار أقرب إصدار متوافق وتوثيق أي تعديل لازم في `electron-builder.json` عند اللزوم |
| NSIS/portable يفشلان على الجهاز | إصلاح مسارات البناء أولاً، وإلا إيقاف وتسجيل الحالة دون ادعاء النجاح |
| `dist` قديم | `win:prepare` يعيد بناء الواجهة والخادم قبل `exe:build` |
| تلوث `.data` | `git checkout -- .data` قبل الcommit |

## Acceptance

- `npm run lint` و`npm test` ناجحان.
- `npm run win:prepare` و`npm run exe:build` ينتهيان بـexit 0.
- الملفان موجودان في `release-exe`، مع تسجيل الحجم وSHA-256.
- الشجرة نظيفة بعد الاستعادة، والCommit محلي على `qbpos-parity` بلا push/PR.
- لا ملف وكيل/نموذج أُضيف في هذه الدفعة.
