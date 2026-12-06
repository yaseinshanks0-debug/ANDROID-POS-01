# بناء تطبيق أندرويد — D POS v2.6.0

تطبيق **Android** من `D POS - Point of Sale` (المعرّف `com.dqnamo.pos`، الإصدار `2.6.0`، `versionCode 260`). ينتج أمر البناء ملف APK تجريبي (debug) قابلًا للتثبيت مباشرة.

## أمر البناء

```powershell
npm run apk:build
```

ينفّذ بالترتيب: التحقق من روابط Rolldown الأصلية، بناء الواجهة (`vite build`)، مزامنة Capacitor (`cap sync android`) التي تنسخ `dist` إلى `android/app/src/main/assets/public`، ثم `node scripts/patch-android-java17.cjs`، وأخيراً `node scripts/run-gradle.mjs assembleDebug` (يستخدم `gradlew.bat` على Windows).

## متطلبات البناء

- **JDK 17** (استُخدم `jdk-17.0.20.1+1`). لا حاجة إلى JDK 21.
- **Android SDK** مع `platform-tools` و`cmdline-tools`، عبر `ANDROID_HOME`/`ANDROID_SDK_ROOT`.
- Gradle Wrapper `8.14.3` موجود في المستودع (`android/gradle/wrapper`).
- Node.js وnpm كما في بناء الويندوز.

## مشكلة Java 21 وحلّها الدائم

Capacitor `8.6` يولّد `android/app/capacitor.build.gradle` بـ`JavaVersion.VERSION_21`، وتأتي وحدات `@capacitor/*` و`@capacitor-community/sqlite` و`@capacitor-mlkit/barcode-scanning` بـ`VERSION_21` أيضًا. مع JDK 17 يفشل `assembleDebug`.

الحل المثبّت في المستودع:

| الملف | الدور |
| --- | --- |
| `scripts/patch-android-java17.cjs` | يستبدل `JavaVersion.VERSION_21` بـ`VERSION_17` في كل ملفات `build.gradle` تحت حزم `@capacitor*` وفي `android/app/capacitor.build.gradle`. Script idempotent وآمن على `npm ci` جديد. |
| `package.json` (`apk:sync`, `apk:build`) | يستدعي الـscript **بعد** `cap sync` مباشرةً، لذلك يُصلح الملف المُعاد توليده في كل بناء. |
| `android/app/build.gradle` | يفرض `JavaVersion.VERSION_17` على `:app` بعد `apply from: 'capacitor.build.gradle'` كطبقة حماية إضافية. |

تشغيل الإصلاح يدويًا عند الحاجة:

```powershell
npm run android:patch-java17
```

## الملف الناتج والتحقق

| الملف | الحجم (بايت) | SHA-256 |
| --- | ---: | --- |
| `android/app/build/outputs/apk/debug/app-debug.apk` | 39003610 (37.20 MiB) | `CAD2AD923734127F9F481B93C52D656EE61E2D95BE4C8E4941508614D2DF8CDF` |

أمر التحقق:

```powershell
Get-Item android\app\build\outputs\apk\debug\app-debug.apk | Select-Object Length,LastWriteTime
(Get-FileHash android\app\build\outputs\apk\debug\app-debug.apk -Algorithm SHA256).Hash
```

- **بناء 2026-12-06 (الأحدث):** أُعيد البناء بعد إصلاح قفز المؤشر في `AppModal` (commit `0dbe473`)، وكانت النتيجة `BUILD SUCCESSFUL in 1m 34s` (216 مهمة، 27 منفّذة). تم التحقق من أن الـAPK يحتوي الكود الجديد بفحص داخله: العلامتان `partiallyReturned` و`contains(document.activeElement)` موجودتان في `assets/public/assets/index-Ba7FcA4n.js`. كما تأكد أن `android/app/capacitor.build.gradle` صار `VERSION_17` بعد `cap sync` حقيقي. البناء السابق (قبل الإصلاح) كان `BUILD SUCCESSFUL in 5m 37s` مع `index-CEVoBtBu.js`.
- الـAPK موقّع بمفتاح **debug** (لا يصلح للنشر على Google Play)؛ للنشر يلزم بناء `assembleRelease` مع keystore إنتاجي.
- مجلد `android/app/build/` مستبعد من Git عبر `.gitignore`؛ لا يُلتزم الـAPK في المستودع.
- التحقق من التثبيت والتشغيل على جهاز أندرويد فعلي، وحذف بيانات نسختي `LOGI` و«مشروبات أندرويد» التجريبيتين، ما زال **معلّقاً للتحقق اليدوي**.
