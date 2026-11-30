# Windows Desktop Build Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the existing Electron project produce verified Windows `Setup.exe` and `Portable.exe` installers, with no application-logic changes.

**Architecture:** The Windows app already exists as `electron/main.cjs` plus `electron-builder.json`; the only gap is undeclared packaging dependencies. First pin the build contract with a config test, then add the dependencies, then run `win:prepare` → `exe:build` and record the artifacts. The AI agent/Ollama work is explicitly out of scope.

**Tech Stack:** Electron 33.4.0, electron-builder (NSIS + portable, x64), Node/tsx tests (`node:test`), Vite-built UI, Express server bundle.

**Spec:** `docs/superpowers/specs/2026-11-30-windows-desktop-build-design.md`

## Global Constraints

- الفرع `qbpos-parity`؛ Commit محلي صغير بعد كل مهمة؛ **لا push ولا PR**.
- العربية لغة أولى؛ لا تغيير في واجهة التطبيق أو منطقه المالي في هذه الدفعة.
- **لا تعديل** `src/lib/pos-calculations.ts` أو أي اختبار قائم أو عتبة أداء أو `exchange-rate-repricing.ts`.
- **لا فتح/تعديل** `loria` أو `sgarh`؛ لا ترحيل بيانات ولا اختراع أسعار صرف.
- لا عمل على الوكيل أو Ollama أو أي نموذج ذكاء اصطناعي في هذه الخطة.
- قواعد `AGENTS.md`: كائنات `as const` ثم اشتقاق الأنواع، واجهات مسطّحة، بلا `any`، و`import type` للأنواع فقط.
- `electron-builder.json` يثبّت `electronVersion: 33.4.0` وهدفَي `nsis`/`portable` لـ`x64` و`--publish never`.
- `npm test` يلوّث `.data/*.json`؛ تُستعاد عبر `git checkout -- .data` قبل كل commit.
- `release-exe/` و`dist/` و`dist-server/` و`node_modules/` مستبعدة في `.gitignore`؛ لا تُلتزم الملفات الثنائية.
- الحالة المبدئية: HEAD `1721071`، `npm test` 345/345، `npm run lint` exit 0.
- Git CLI غير موجود على PATH في بيئة التنفيذ الحالية، لكنه موجود في `C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe`؛ يُستخدم هذا المسار صراحةً في أوامر Git، أو يُضاف إلى PATH داخل الجلسة. لا يُدّعى أي commit دون التحقق الفعلي.

## Review Focus

- **غياب تبعيات النشر**: لو لم يُعلَن `electron`/`electron-builder` سيفشل `exe:build` رغم وجود البنية → اختبار Task 1 يؤكد وجودهما في `devDependencies`.
- **انحراف إصدار Electron**: لو اختلف إصدار الحزمة عن `electronVersion: 33.4.0` قد يُنتج ملفاً غير متوافق → اختبار Task 1 يطابق النسخة بعد إزالة `^`/`~`.
- **انحراف أهداف البناء**: لو حُذف `nsis` أو `portable` أو `x64` أو أُضيف نشر سحابي → اختبارات Task 1 تتحقق من الهدفين والسكربت `--win --x64 --publish never`.
- **تسليم `dist` قديم**: لو بُني `.exe` قبل تحديث الواجهة/الخادم → Task 2 يشغّل `win:prepare` أولاً ويتحقق من وجود `electron/www/index.html` و`dist-server/server.cjs`.
- **تلوث `.data` في الـcommit**: لو أُلتزمت آثار `npm test` → خطوة `git status` و`git checkout -- .data` في نهاية كل مهمة.
- **غياب Git CLI**: لو لم يكن `git` متاحاً → فحص pre-flight في Task 1 يوقف التنفيذ ويبلّغ بدل إنشاء commit وهمي.

---

### Task 1: عقد تهيئة البناء والتبعيات

**Files:**
- Create: `src/lib/__tests__/windows-build-config.test.ts`
- Modify: `package.json` (قسم `devDependencies`)، `package-lock.json` (عبر `npm install`)

**Interfaces:**
- Consumes: `electron-builder.json` (`electronVersion`, `win.target`، `artifactName`) و`package.json` (`scripts`, `devDependencies`) ووجود `electron/main.cjs`.
- Produces: `devDependencies.electron` و`devDependencies['electron-builder']` بحيث يستطيع `npm run exe:build` تحميلهما؛ واختبار يُلتقط تلقائياً بنمط `src/lib/__tests__/*.test.ts`.

- [ ] **Step 0: Pre-flight Git**

Run (مع تعيين `$git = 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe'` إن لم يكن `git` على PATH): `git rev-parse --is-inside-work-tree` و`git status --short`
Expected: `true` وشجرة نظيفة (أو فقط التعديلات المتوقعة من مرحلة سابقة). إن لم يُوجد `git.exe`، **قف** وأبلغ المستخدم — لا commit بدون git.

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/windows-build-config.test.ts` باستخدام `node:test` و`node:assert/strict` و`node:fs` فقط، مع مساعدات `readJsonObject` و`asObject` و`asString` ترفض القيم غير المتوقعة دون `any`. الاختبارات الخمسة بالأسماء والتأكيدات التالية:

```ts
test('declares Electron and electron-builder devDependencies', () => {
  const devDeps = asObject(readJsonObject('package.json').devDependencies, 'devDependencies');
  assert.ok(devDeps.electron, 'electron must be declared');
  assert.ok(devDeps['electron-builder'], 'electron-builder must be declared');
});

test('electron dependency matches electron-builder electronVersion', () => {
  const declared = asString(asObject(readJsonObject('package.json').devDependencies, 'devDependencies').electron, 'electron');
  const configured = asString(readJsonObject('electron-builder.json').electronVersion, 'electronVersion');
  assert.equal(declared.replace(/^[\^~]/, ''), configured); // configured = '33.4.0'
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
  const scripts = asObject(readJsonObject('package.json').scripts, 'scripts');
  const command = asString(scripts['exe:build'], 'exe:build');
  assert.match(command, /electron-builder --win --x64/);
  assert.match(command, /--publish never/);
});

test('Electron main entry file exists', () => {
  assert.ok(existsSync(resolve(process.cwd(), 'electron/main.cjs')));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test src/lib/__tests__/windows-build-config.test.ts`
Expected: FAIL في الاختبار الأول (`electron must be declared`)؛ الباقي قد يمر.

- [ ] **Step 3: Add the packaging dependencies**

Run: `npm install --save-dev electron@33.4.0 electron-builder@latest`
إن احتاج `electron-builder@latest` إصداراً أعلى من Node المتاح، اختر أحدث إصدار متوافق وسجّل ذلك في الوثيقة النهائية. لا تلمس أي ملف آخر أو سكربت.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test src/lib/__tests__/windows-build-config.test.ts`
Expected: PASS (5/5).

- [ ] **Step 5: Run the full checks**

Run: `npm run lint` ثم `npm test`
Expected: lint exit 0؛ tests 346/346 (345 القائمة + الجديد). أي فشل benchmark زمني منفرد يُعاد تشغيله ولا تُعدَّل العتبة.

- [ ] **Step 6: Clean and commit**

Run: `git checkout -- .data` (إن لزم) ثم `git status --short` ثم:
```bash
git add package.json package-lock.json src/lib/__tests__/windows-build-config.test.ts
git commit -m "build(windows): declare Electron packaging dependencies with config test"
```
Expected: الcommit ينشئ محلياً على `qbpos-parity`؛ لا remote.

---

### Task 2: إنتاج ملفات الويندوز والتحقق منها وتوثيقها

**Files:**
- Create: `docs/windows-build.md`
- Generated (مُستبعدة بالـ`.gitignore`، لا تلتزم): `release-exe/D-POS-v2.6.0-Setup.exe`، `release-exe/D-POS-v2.6.0-Portable.exe`، `electron/www/`، `dist-server/server.cjs`

**Interfaces:**
- Consumes: التبعيات والاختبار من Task 1؛ سكربتات `win:prepare` و`exe:build` من `package.json`.
- Produces: ملفان قابلان للتوزيع + مستند يحوي الأمرين والحجم وSHA-256.

- [ ] **Step 1: Confirm clean starting state**

Run: `git status --short --branch`
Expected: `## qbpos-parity` بلا تعديلات معلّقة.

- [ ] **Step 2: Prepare fresh UI and server bundles**

Run: `npm run win:prepare`
Expected: exit 0؛ تتضمن `verify:rolldown` و`lint` و`test` و`build` و`server:bundle` و`exe:stage-ui`.
ثم تحقق من `Test-Path electron/www/index.html` و`Test-Path dist-server/server.cjs` — كلاهما `$true`.

- [ ] **Step 3: Build the Windows installers**

Run: `npm run exe:build`
Expected: exit 0، ورسالة `building ... D POS - Point of Sale`، بلا `publish`.

- [ ] **Step 4: Verify artifacts**

Run:
```powershell
Get-ChildItem release-exe\*.exe | Select-Object Name,Length
(Get-FileHash 'release-exe\D-POS-v2.6.0-Setup.exe' -Algorithm SHA256).Hash
(Get-FileHash 'release-exe\D-POS-v2.6.0-Portable.exe' -Algorithm SHA256).Hash
```
Expected: كلا الملفين موجودان و`Length > 0`؛ هاشان SHA-256 صالحان. إن فشل البناء، أصلح سبب البناء الظاهر فقط (مسارات/تبعيات) وأعد الخطوة 2 ثم 3؛ لا تعديل منطق التطبيق.

- [ ] **Step 5: Smoke check (best effort)**

Run: `Start-Process -FilePath 'release-exe\D-POS-v2.6.0-Portable.exe' -PassThru` ثم تحقق من خروج العملية باسم Electron/D POS. إن تعذّر تشغيل واجهة في هذه البيئة، أوقف العملية وسجّل «التحقق اليدوي من التشغيل pending» في المستند؛ **لا تدّعِ نجاح التشغيل**.

- [ ] **Step 6: Write the build document**

Create `docs/windows-build.md` يحتوي حرفياً: أمرَي `npm run win:prepare` و`npm run exe:build`، اسمي الملفين، الحجمين و hashَي SHA-256 من Step 4، المتطلبات (Windows x64، Node/npm، أول تثبيت يحتاج شبكة لتنزيل Electron)، ملاحظة أن `release-exe/` مستبعد من Git، ونتيجة Step 5 (نجح أو pending). لا يُذكر أي وكيل أو نموذج ذكاء اصطناعي في هذا المستند.

- [ ] **Step 7: Clean and commit**

Run: `git checkout -- .data` (إن لزم) ثم `git status --short`
Expected: الملف الوحيد الظاهر هو `docs/windows-build.md`. ثم:
```bash
git add docs/windows-build.md
git commit -m "docs(windows): record build commands and verified artifact hashes"
```
Expected: commit محلي، بلا push/PR.

---

## Self-Review Notes

- كل متطلب في التصميم له مهمة: التبعيات والاختبار (Task 1)، البناء والتحقق والتوثيق (Task 2).
- مسح الخطوات: كل خطوة فعل واحد قابل للتحقق؛ لا «TBD» ولا معالجة عامة للحالات.
- الاتساق: `electron@33.4.0` يطابق `electronVersion` في كل من الاختبار والوثيقة؛ أسماء الملفات مطابقة `artifactName` في `electron-builder.json`.
- Review Focus: كل سطر له إما اختبار في Task 1 أو خطوة تحقق في Task 1/2.
- النسبة: الخطة أقصر من التطبيق المقترح لأن العمل إعداد/بناء لا منطق أعمال جديد.
