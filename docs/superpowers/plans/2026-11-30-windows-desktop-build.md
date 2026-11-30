# Windows Desktop Build Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the existing Electron project produce verified Windows `Setup.exe` and `Portable.exe` installers locally, without changing application logic or the cloud dependency manifest.

**Architecture:** The Windows app already exists (`electron/main.cjs`, `electron-builder.json`) and the CI workflow already knows how to package it: build the frontend first, then install packager binaries with `npm install --no-save`, then run `npx electron-builder`. The root manifest deliberately excludes Electron binaries to keep the cloud bundle small. This plan adds a local one-command script that follows the same pattern, pins the config with a test, builds, and records the artifacts. The AI agent/Ollama work is out of scope.

**Tech Stack:** Electron 33.4.0, electron-builder 25.1.8 (NSIS + portable, x64), Node/tsx tests (`node:test`), Vite-built UI, Express server bundle.

**Spec:** `docs/superpowers/specs/2026-11-30-windows-desktop-build-design.md`

## Global Constraints

- الفرع `qbpos-parity`؛ Commit محلي صغير بعد كل مهمة؛ **لا push ولا PR**.
- العربية لغة أولى؛ لا تغيير في واجهة التطبيق أو منطقه المالي في هذه الدفعة.
- **لا تعديل** `src/lib/pos-calculations.ts` أو أي اختبار قائم أو عتبة أداء أو `exchange-rate-repricing.ts`.
- **لا فتح/تعديل** `loria` أو `sgarh`؛ لا ترحيل بيانات ولا اختراع أسعار صرف.
- لا عمل على الوكيل أو Ollama أو أي نموذج ذكاء اصطناعي في هذه الخطة.
- قواعد `AGENTS.md`: كائنات `as const` ثم اشتقاق الأنواع، واجهات مسطّحة، بلا `any`، و`import type` للأنواع فقط.
- **الجذر `package.json` يجب أن يبقى خالياً من `electron` و`electron-builder`** — انظر `src/lib/__tests__/apk-exe-packaging-integrity.test.ts:20-29` (سقف حزمة السحابة 250MB). التبعيات تُثبَّت مؤقتاً بـ`--no-save` بعد بناء الواجهة فقط.
- `electron-builder.json` يثبّت `electronVersion: 33.4.0` وهدفَي `nsis`/`portable` لـ`x64` و`--publish never`.
- `npm test` يلوّث `.data/*.json`؛ تُستعاد عبر `git checkout -- .data` قبل كل commit.
- `release-exe/` و`dist/` و`dist-server/` و`node_modules/` مستبعدة في `.gitignore`؛ لا تُلتزم الملفات الثنائية.
- الحالة المبدئية: HEAD `73500f5`، `npm test` 345/345، `npm run lint` exit 0.
- Git CLI غير موجود على PATH في بيئة التنفيذ الحالية، لكنه موجود في `C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe`؛ يُستخدم هذا المسار صراحةً في أوامر Git.

## Review Focus

- **انتهاك سقف حزمة السحابة**: لو أُضيف `electron`/`electron-builder` إلى `package.json` لفشل اختبار سلامة موجود → اختبار Task 1 يؤكد غيابهما ويؤكد أن التثبيت يتم بـ`--no-save`.
- **انحراف إصدار Electron/electron-builder**: لو اختلفت النسخ عن `33.4.0` و`25.1.8` → اختبار Task 1 يطابق السكربت والـconfig.
- **انحراف أهداف البناء**: لو حُذف `nsis` أو `portable` أو `x64` أو أُضيف نشر سحابي → اختبارات Task 1 تتحقق من الهدفين والسكربت.
- **تسليم `dist` قديم**: لو بُني `.exe` قبل تحديث الواجهة/الخادم → Task 2 يشغّل `win:build-local` الذي يبدأ بـ`win:prepare` ويتحقق من وجود `electron/www/index.html` و`dist-server/server.cjs`.
- **تلوث `.data` في الـcommit**: لو أُلتزمت آثار `npm test` → خطوة `git status` و`git checkout -- .data` في نهاية كل مهمة.
- **غياب Git CLI**: فحص pre-flight في Task 1 يوقف التنفيذ ويبلّغ بدل إنشاء commit وهمي.

---

### Task 1: عقد بناء الويندوز وسكربت التثبيت المؤقت

**Files:**
- Create: `src/lib/__tests__/windows-build-config.test.ts`
- Modify: `package.json` (قسم `scripts` فقط — سكربت `win:build-local` جديد)

**Interfaces:**
- Consumes: `electron-builder.json` (`electronVersion`, `win.target`) و`package.json` (`scripts`) و`.github/workflows/build-windows-exe.yml` (نمط التثبيت المؤقت) ووجود `electron/main.cjs`.
- Produces: سكربت `win:build-local` يبني الواجهة والخادم ثم يثبّت حزم التغليف بـ`--no-save` ثم يستدعي electron-builder؛ واختبار يُلتقط تلقائياً بنمط `src/lib/__tests__/*.test.ts`.

- [ ] **Step 0: Restore baseline and check Git**

Run (مع `$git = 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe'`): `git checkout -- package.json package-lock.json` ثم `git rev-parse --is-inside-work-tree` و`git status --short`
Expected: `true`؛ لا تعديلات في `package.json`/`package-lock.json`؛ أي محاولة سابقة لإضافة التبعيات مُلغاة.

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/windows-build-config.test.ts` باستخدام `node:test` و`node:assert/strict` و`node:fs` فقط، مع مساعدات `readJsonObject` و`asObject` و`asString` ترفض القيم غير المتوقعة دون `any`. الاختبارات الستة بالأسماء والتأكيدات التالية:

```ts
test('root manifest keeps desktop packaging binaries out of the cloud bundle', () => {
  const devDeps = asObject(readJsonObject('package.json').devDependencies, 'devDependencies');
  const deps = asObject(readJsonObject('package.json').dependencies, 'dependencies');
  assert.equal(Boolean(devDeps.electron || deps.electron), false);
  assert.equal(Boolean(devDeps['electron-builder'] || deps['electron-builder']), false);
});

test('electron-builder.json pins Electron 33.4.0', () => {
  assert.equal(asString(readJsonObject('electron-builder.json').electronVersion, 'electronVersion'), '33.4.0');
});

test('electron-builder targets NSIS and portable for x64', () => {
  const win = asObject(readJsonObject('electron-builder.json').win, 'win');
  const targets = win.target;
  assert.ok(Array.isArray(targets), 'win.target must be an array');
  const names = targets.map((entry: unknown) => asString(asObject(entry, 'target').target, 'target')).sort();
  assert.deepEqual(names, ['nsis', 'portable']);
  const arches = targets.flatMap((entry: unknown) => {
    const arch = asObject(entry, 'target').arch;
    assert.ok(Array.isArray(arch), 'target.arch must be an array');
    return arch.map((value: unknown) => asString(value, 'arch'));
  });
  assert.ok(arches.includes('x64'));
});

test('exe:build script targets Windows x64 without publishing', () => {
  const command = asString(asObject(readJsonObject('package.json').scripts, 'scripts')['exe:build'], 'exe:build');
  assert.match(command, /electron-builder --win --x64/);
  assert.match(command, /--publish never/);
});

test('win:build-local script prepares, installs packagers with --no-save, then builds', () => {
  const command = asString(asObject(readJsonObject('package.json').scripts, 'scripts')['win:build-local'], 'win:build-local');
  assert.match(command, /npm run win:prepare/);
  assert.match(command, /npm install --no-save/);
  assert.match(command, /electron@33\.4\.0/);
  assert.match(command, /electron-builder@25\.1\.8/);
  assert.match(command, /npx electron-builder --win --x64 --config electron-builder\.json --publish never/);
});

test('Electron main entry file exists', () => {
  assert.ok(existsSync(resolve(process.cwd(), 'electron/main.cjs')));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test src/lib/__tests__/windows-build-config.test.ts`
Expected: FAIL فقط في `win:build-local script ...` (`win:build-local must be a string`)؛ الباقي يمر.

- [ ] **Step 3: Add the local build script**

أضف إلى `scripts` في `package.json` سكربتاً واحداً بالقيمة الحرفية التالية (بلا تعديل أي سكربت آخر، وبلا تعديل التبعيات أو الـlockfile):

```json
"win:build-local": "npm run win:prepare && npm install --no-save --legacy-peer-deps --no-audit --no-fund electron@33.4.0 electron-builder@25.1.8 && npx electron-builder --win --x64 --config electron-builder.json --publish never"
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test src/lib/__tests__/windows-build-config.test.ts`
Expected: PASS (6/6).

- [ ] **Step 5: Run the full checks**

Run: `npm run lint` ثم `npm test`
Expected: lint exit 0؛ tests 351/351 (345 القائمة + 6 الجديدة بحسب عدّاد node:test). أي فشل benchmark زمني منفرد يُعاد تشغيله ولا تُعدَّل العتبة. **يجب ألا يفشل `apk-exe-packaging-integrity.test.ts`.**

- [ ] **Step 6: Clean and commit**

Run: `git checkout -- .data` (إن لزم) ثم `git status --short` ثم:
```bash
git add package.json src/lib/__tests__/windows-build-config.test.ts
git commit -m "build(windows): add local no-save EXE build script and config test"
```
Expected: `package-lock.json` غير معدّل؛ الcommit محلي على `qbpos-parity`؛ لا remote.

---

### Task 2: إنتاج ملفات الويندوز والتحقق منها وتوثيقها

**Files:**
- Create: `docs/windows-build.md`
- Generated (مُستبعدة بالـ`.gitignore`، لا تلتزم): `release-exe/D-POS-v2.6.0-Setup.exe`، `release-exe/D-POS-v2.6.0-Portable.exe`، `electron/www/`، `dist-server/server.cjs`

**Interfaces:**
- Consumes: سكربت `win:build-local` من Task 1.
- Produces: ملفان قابلان للتوزيع + مستند يحوي الأمر والحجم وSHA-256.

- [ ] **Step 1: Confirm clean starting state**

Run: `git status --short --branch`
Expected: `## qbpos-parity` بلا تعديلات معلّقة.

- [ ] **Step 2: Build the Windows installers**

Run: `npm run win:build-local`
Expected: exit 0؛ يبدأ بـ`win:prepare` (verify + lint + test + build + server:bundle + stage UI)، ثم يثبّت `electron@33.4.0` و`electron-builder@25.1.8` بـ`--no-save`، ثم electron-builder بلا publish. بعده تحقق من `Test-Path electron/www/index.html` و`Test-Path dist-server/server.cjs` — كلاهما `$true`.
إن تعذّر تنزيل حزم Electron من CDN، أعد المحاولة مرة واحدة مع `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` و`ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/` كما في `.github/workflows/build-windows-exe.yml`. لا تعديل منطق التطبيق.
إن افتقدت الحزمة ملفات `dist`/`electron/www`، كرّر خطوة `.gitignore` من الـworkflow (إزالة سطري `dist` و`electron/www` مؤقتاً) ثم استعد `.gitignore` قبل الcommit.

- [ ] **Step 3: Verify artifacts**

Run:
```powershell
Get-ChildItem release-exe\*.exe | Select-Object Name,Length
(Get-FileHash 'release-exe\D-POS-v2.6.0-Setup.exe' -Algorithm SHA256).Hash
(Get-FileHash 'release-exe\D-POS-v2.6.0-Portable.exe' -Algorithm SHA256).Hash
```
Expected: كلا الملفين موجودان و`Length > 0`؛ هاشان SHA-256 صالحان.

- [ ] **Step 4: Headless packaged-server smoke (best effort)**

شغّل الخادم المجمّع داخل `release-exe/win-unpacked/resources/app/dist-server/server.cjs` على منفذ 3199 مع `DQNAMO_DIST_DIR` يشير إلى `release-exe/win-unpacked/resources/www`، ثم تحقق من `/api/lan-sync/info` وصفحة HTML، ثم أوقف العملية. إن تعذّر ذلك في هذه البيئة، سجّل «التحقق اليدوي من التشغيل pending»؛ **لا تدّعِ نجاح التشغيل**.

- [ ] **Step 5: Write the build document**

Create `docs/windows-build.md` يحتوي حرفياً: أمر `npm run win:build-local`، اسمي الملفين، الحجمين و hashَي SHA-256 من Step 3، المتطلبات (Windows x64، Node/npm، أول بناء يحتاج شبكة لتنزيل Electron)، ملاحظة أن `release-exe/` مستبعد من Git وأن التبعيات تُثبَّت بـ`--no-save` دون تغيير `package.json`، ونتيجة Step 4. لا يُذكر أي وكيل أو نموذج ذكاء اصطناعي في هذا المستند.

- [ ] **Step 6: Clean and commit**

Run: `git checkout -- .data` (إن لزم) ثم `git status --short`
Expected: الملف الوحيد الظاهر هو `docs/windows-build.md` (و`.gitignore` مستعاد إن عُدّل). ثم:
```bash
git add docs/windows-build.md
git commit -m "docs(windows): record build commands and verified artifact hashes"
```
Expected: commit محلي، بلا push/PR.

---

## Self-Review Notes

- كل متطلب في التصميم له مهمة: عقد البناء والسكربت (Task 1)، البناء والتحقق والتوثيق (Task 2).
- التصحيح بعد escalation: لا تُضاف تبعيات إلى الجذر؛ السكربت يتبع نمط workflow القائم ويحفظ اختبار السلامة القائم.
- الاتساق: `electron@33.4.0` و`electron-builder@25.1.8` في السكربت والاختبار والوثيقة؛ أسماء الملفات مطابقة `artifactName`.
- Review Focus: كل سطر له اختبار في Task 1 أو خطوة تحقق في Task 2.
- النسبة: الخطة أقصر من التطبيق لأن العمل إعداد/بناء لا منطق أعمال جديد.
