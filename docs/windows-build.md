# بناء إصدار الويندوز — D POS v2.6.0

إصدار سطح المكتب لنظام **Windows x64** من `D POS - Point of Sale` (المعرّف `com.dqnamo.pos`، الإصدار `2.6.0`). ينتج الملفان أدناه من نفس البناء النظيف (بعد استعادة `.data` قبل التغليف)، ويُوثَّق عليهما بـSHA-256 في هذا المستند.

## أمر البناء

```powershell
npm run win:build-local
```

ينفّذ الأمر خطوات `win:prepare` بالترتيب: التحقق من الروابط الأصلية لـWindows، فحص TypeScript (`npm run lint`)، اختبارات الوحدة (355 اختباراً، كلها ناجحة)، بناء الواجهة (`npm run build`)، حزم الخادم (`npm run server:bundle`)، ثم نسخ الواجهة إلى `electron/www`. بعد ذلك يستعيد `.data` عبر `git checkout -- .data` لأن اختبارات `npm test` تلوّثها، ثم يثبّت أدوات التعبئة `electron@33.4.0` و`electron-builder@25.1.8` باستخدام `npm install --no-save --legacy-peer-deps --no-audit --no-fund`، وأخيراً ينفّذ electron-builder للأهداف `nsis` و`portable` مع `--publish never` (بلا رفع أو نشر).

## الملفات الناتجة والتحقق

| الملف | الحجم (بايت) | SHA-256 |
| --- | ---: | --- |
| `release-exe/D-POS-v2.6.0-Setup.exe` | 85433602 (81.48 MiB) | `E04C7EBF4BD9DA6A1C14AB3A41FB9622086B7E0CF56FD014738FA302B0D45610` |
| `release-exe/D-POS-v2.6.0-Portable.exe` | 85205853 (81.26 MiB) | `671046370A91188B104CD1993D03A9B8187EB909B52B80F52D1C58227CBBAC06` |

أمر التحقق من الهاش:

```powershell
Get-ChildItem release-exe\*.exe | Select-Object Name,Length
(Get-FileHash 'release-exe\D-POS-v2.6.0-Setup.exe' -Algorithm SHA256).Hash
(Get-FileHash 'release-exe\D-POS-v2.6.0-Portable.exe' -Algorithm SHA256).Hash
```

كلا الملفين موجودان وطولهما أكبر من صفر، والهاشان أعلاه هما القيمتان الفعليتان بعد البناء النظيف. تم أيضاً التحقق من وجود `electron/www/index.html` و`dist-server/server.cjs`، ومن تطابق ملفات `release-exe/win-unpacked/resources/seed-data/*.json` مع `.data/*.json` النظيف لضمان عدم تسرب بيانات الاختبار إلى المثبّت.

## المتطلبات

- نظام **Windows x64** (أهداف البناء معرّفة لـx64 فقط في `electron-builder.json`).
- Node.js وnpm (استُخدم الإصدار `v24.22.1` من Node و`11.19.1` من npm؛ يُنصح بـNode 24.12.0 أو أحدث بسبب متطلبات بعض الحزم).
- اتصال بالشبكة عند **أول بناء** فقط، لتنزيل Electron `33.4.0` وأدوات electron-builder (مثل NSIS وwinCodeSign). البناءات اللاحقة تستخدم الكاش المحلي.
- لا حاجة إلى شهادة توقيع رقمي: البناء يستخدم `CSC_IDENTITY_AUTO_DISCOVERY=false` كما في سير العمل (`build-windows-exe.yml`)، وينتج ملفات غير موقّعة رقمياً.
- في بيئات ويندوز المقفلة، قد يفشل استخراج `winCodeSign-2.6.0` بسبب غياب صلاحية إنشاء روابط رمزية macOS داخل الأرشيف؛ الحل هو تفعيل وضع المطور أو تجهيز كاش `electron-builder\Cache\winCodeSign\winCodeSign-2.6.0` من ملفات مستخرجة سليمة ثم إعادة تشغيل التعبئة.

## ملاحظات التغليف

- مجلد `release-exe/` مستبعد من Git عبر `.gitignore`؛ ملفات `.exe` والواجهة المجمّعة والخادم المجمّع لا تُلتزم في المستودع.
- حزما `electron@33.4.0` و`electron-builder@25.1.8` يُثبّتان بـ`--no-save` فقط، لذلك يبقى `package.json` خالياً منهما ولا يتغير سجل الحزم المثبّتة الدائم.
- **إصلاح حاسم:** لأن `npm test` يلوّث `.data/*.json`، يستعيد سكربت `win:build-local` الملفات عبر `git checkout -- .data` بعد انتهاء `win:prepare` (الذي يشمل الاختبارات والبناء) وقبل electron-builder، أي عند النقطة التي ينسخ فيها electron-builder البيانات إلى `seed-data`. تم إعادة البناء النظيف بهذا الترتيب، وتحققتُ من تطابق `seed-data` داخل الحزمة مع `.data` النظيف.
- **إصلاح عنوان الاقتران (2026-12-02):** صار الخادم يستبعد كروت VMware/VirtualBox/Docker/WSL وكروت VPN وعناوين link-local، ويرتّب Wi-Fi الحقيقي قبل Ethernet (`rankLanAddresses` في `src/server/lan-sync.service.ts`). فحص الدخان للحزمة الجديدة أعاد `primaryUrl` بعنوان Wi-Fi فقط (`http://10.113.201.71:3199` عند التشغيل على المنفذ 3199) بدل عنوان VMware، مع بقاء `seed-data` مطابقاً لـ`.data` النظيف.
- في هذه البيئة تعذّر استخراج أرشيف `winCodeSign-2.6.0` بسبب غياب صلاحية إنشاء روابط رمزية؛ تم تجهيز مجلد الكاش `winCodeSign-2.6.0` من ملفات مستخرجة سليمة، ثم أُعيد تشغيل خطوة التعبئة وحدها:

  ```powershell
  npx electron-builder --win --x64 --config electron-builder.json --publish never
  ```

  مع ضبط `CSC_IDENTITY_AUTO_DISCOVERY=false` و`SKIP_BUILD_ARTIFACT_CLEAN=1`. لم يُجرَّ أي تعديل على منطق التطبيق أو ملفات الاختبار أو الإعدادات.

## نتيجة فحص التشغيل (Smoke Test)

تم تشغيل الخادم المجمّع من الحزمة `release-exe/win-unpacked/resources/app/dist-server/server.cjs` على المنفذ `3199` مع توجيه `DQNAMO_DIST_DIR` إلى `release-exe/win-unpacked/resources/www`:

```powershell
$env:PORT = '3199'
$env:DQNAMO_DIST_DIR = 'release-exe\win-unpacked\resources\www'
node release-exe\win-unpacked\resources\app\dist-server\server.cjs
```

النتيجة: **نجح** — استجاب `GET /api/lan-sync/info` بالحالة `200` وبيانات `{"ok":true,...}`، واستجابت الصفحة الرئيسية `GET /` بالحالة `200` مع `<!doctype html>`، ثم أُوقفت العملية. لم يُختبر تثبيت المثبّت على جهاز نهائي؛ التحقق من تثبيت واجهة Electron التفاعلية ما زال **معلّقاً للتحقق اليدوي**.
