# تصميم: بناء والتحقق من تطبيق الويندوز — المرحلة 1 (2026-11-30)

## النية ولماذا

المستخدم طلب تطبيق ويندوز، ثم حسم النطاق: **الويندوز فقط الآن**، والوكيل/النموذج (Ollama) مؤجَّل. المشروع يحتوي بالفعل على بنية Electron و workflow جاهز للنشر؛ الهدف إنتاج ملف قابل للتثبيت والتشغيل محلياً، لا اختراع تطبيق جديد ولا تغيير-Manifest السحابة.

## الأهداف

1. توفير أمر محلي واحد `npm run win:build-local` يتبع نمط `.github/workflows/build-windows-exe.yml`: يبني الواجهة والخادم، ثم يثبّت حزم التغليف بـ`--no-save`، ثم يستدعي electron-builder.
2. إنتاج `release-exe/D-POS-v2.6.0-Setup.exe` (NSIS x64) و`release-exe/D-POS-v2.6.0-Portable.exe` من الواجهة العربية الحالية نفسها المستخدمة في الأندرويد.
3. التحقق من نجاح البناء، تسجيل الحجم وSHA-256، وتوثيق خطوات إعادة البناء.
4. الحفاظ على `npm run lint` و`npm test` نظيفين، وبcommit محلي صغير.

## غير الأهداف (Non-goals)

- أي عمل على الوكيل/الذكاء الاصطناعي/Ollama في هذه الدفعة (مؤجَّل بالكامل).
- Tauri أو .NET WPF أو إعادة كتابة الواجهة/المنطق المالي.
- تعديل `src/lib/pos-calculations.ts`، أو أي اختبار قائم، أو عتبات الأداء، أو `exchange-rate-repricing.ts`.
- فتح/تعديل `loria` أو `sgarh`، أو ترحيل بيانات، أو اختراع أسعار صرف.
- push أو PR؛ الفرع `qbpos-parity` والCommit محلي صغير.
- إضافة `electron` أو `electron-builder` إلى `package.json`.

## ما الذي سيجعل هذا فشلاً حتى لو نجح البناء

- إعلان تبعيات Electron في الجذر، ما يكسر `src/lib/__tests__/apk-exe-packaging-integrity.test.ts:20-29` (سقف حزمة السحابة 250MB).
- ادعاء أن `.exe` جاهز وهو لم يُبنَ فعلياً، أو بناء من `dist` قديم قبل تشغيل Prepare.
- تعديل منطق التطبيق بحجة «إصلاح البناء» بينما الخلل في الإعداد فقط.
- ترك `.data/*.json` ملوّثة بآثار `npm test` داخل الـcommit.

## الأرضية الموثّقة بالقراءة

- `electron/main.cjs`: نافذة Electron أصلية تشغّل خادم Express مدمجاً + مزامنة LAN، وتكتب سجلاً في `app.getPath('userData')`.
- `electron-builder.json`: `appId=com.dqnamo.pos`، `productName=D POS - Point of Sale`، `electronVersion=33.4.0`، إخراج `release-exe`، هدفان `nsis` و`portable` لـ`x64`، أسماء `D-POS-v${version}-Setup.exe` و`D-POS-v${version}-Portable.exe`.
- `package.json`: `main=electron/main.cjs`، سكربتات `win:prepare` و`exe:build`.
- **الفجوة الحقيقية**: `electron` و`electron-builder` غير مُعلنين في `devDependencies` وغير موجودين في `node_modules`؛ لكن `.github/workflows/build-windows-exe.yml` يحلها بتثبيت `electron@33.4.0 electron-builder@25.1.8` عبر `npm install --no-save` **بعد** `npm run build` و`exe:stage-ui`. هذا هو النمط المعتمد.
- `src/lib/__tests__/apk-exe-packaging-integrity.test.ts` يمنع إضافة هاتين الحزمتين إلى الجذر. أي حل يخالف ذلك مرفوض.
- الحالة قبل التنفيذ: HEAD `73500f5`، `npm test` 345/345، `npm run lint` exit 0.

## المسارات (Approaches)

| المسار | الفكرة | القرار |
|---|---|---|
| 1 | سكربت محلي يتبع نمط الـworkflow: prepare ← `--no-save` install ← electron-builder | **مختار** |
| 2 | إضافة التبعيات إلى `devDependencies` | مُستبعد: يكسر اختبار سلامة قائم |
| 3 | Tauri أو .NET WPF | مؤجَّل/مُستبعد |

## التنفيذ المقترح

1. **RED أولاً**: اختبار `src/lib/__tests__/windows-build-config.test.ts` يتحقق من: بقاء الجذر خالياً من حزم Electron، `electronVersion=33.4.0`، هدفَي `nsis`/`portable` لـ`x64`، سكربت `exe:build` بـ`--win --x64 --publish never`، ووجود سكربت `win:build-local` يحوي `win:prepare` و`npm install --no-save` و`electron@33.4.0` و`electron-builder@25.1.8` و`npx electron-builder --win --x64 --config electron-builder.json --publish never`، ووجود `electron/main.cjs`. يفشل اختبار السكربت فقط قبل إضافته.
2. **GREEN**: إضافة سكربت `win:build-local` واحد، بلا تعديل التبعيات أو الـlockfile أو أي اختبار قائم.
3. تشغيل `npm run win:build-local`، ومعالجة أخطاء البناء الظاهرة فقط (مسارات، مرايا تنزيل، `.gitignore`) دون تغيير منطق التطبيق.
4. التحقق: وجود الملفين، أحجام غير صفرية، `Get-FileHash` مع SHA-256، وفحص headless للخادم المجمّع إن أمكن؛ وإلا يُسجَّل pending.
5. توثيق الأمر والناتج في `docs/windows-build.md`، ثم Commit صغير.

## قواعد الـTDD والتحقق

- الاختبار الجديد يُكتب قبل السكربت ويُشغَّل ليُظهر RED، ثم يُعاد بعده ليُظهر GREEN.
- `npm run lint` exit 0؛ `npm test` كامل (350/350 بحسب عدّاد node:test). لا تُعدَّل اختبارات أو عتبات قائمة.
- لا `any` و`import type` للأنواع فقط في الاختبار الجديد (قواعد `AGENTS.md`).
- قبل كل commit: `git status` نظيف عما عدا الملفات المقصودة، و`.data` مستعادة.

## المخاطر والتخفيف

| الخطر | التخفيف |
|---|---|
| تنزيل Electron يحتاج شبكة | مرايا workflow كبديل، وتسجيل الفشل صراحةً |
| NSIS/portable يفشلان | إصلاح مسارات البناء أولاً، وإلا إيقاف وتسجيل الحالة |
| `dist` قديم | `win:build-local` يبدأ بـ`win:prepare` |
| تلوث `.data` | `git checkout -- .data` قبل الcommit |
| كسر اختبار السلامة | الجذر بلا تبعيات Electron، والتثبيت بـ`--no-save` فقط |

## Acceptance

- `npm run lint` و`npm test` ناجحان، بما فيهما اختبار السلامة القائم.
- `npm run win:build-local` ينتهي بexit 0.
- الملفان موجودان في `release-exe`، مع تسجيل الحجم وSHA-256.
- الشجرة نظيفة بعد الاستعادة، والCommit محلي على `qbpos-parity` بلا push/PR.
- لا ملف وكيل/نموذج أُضيف في هذه الدفعة.
