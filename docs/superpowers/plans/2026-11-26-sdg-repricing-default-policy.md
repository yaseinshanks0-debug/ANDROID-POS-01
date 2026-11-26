# SDG Repricing Default Policy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make newly created companies start with `sdgPriceAdjustmentPolicy = 'proportional'` as the approved design requires.

**Architecture:** A single default-value change in `INITIAL_SETTINGS`; a new focused test file pins the default without modifying any existing test. Persisted per-company settings still override the default through the existing spread order in `POSContext.tsx`.

**Tech Stack:** TypeScript, Node test runner via `tsx --test`, local Git on branch `qbpos-parity`.

**Spec:** `docs/superpowers/specs/2026-11-26-sdg-repricing-default-policy-design.md`

## Global Constraints

- Arabic first for user-facing copy; no new user-facing copy in this task.
- No change to `src/lib/exchange-rate-repricing.ts` or its existing tests.
- No migration or rewrite of saved company settings.
- No invented exchange rates or fallback rates.
- No change to `src/lib/pos-calculations.ts`, any pre-existing test assertion, or any performance threshold.
- Local commit only on `qbpos-parity`; no push, no PR.
- `npm test` dirties `.data/*.json`; restore them before staging.

## Review Focus

- Fresh company: `INITIAL_SETTINGS.sdgPriceAdjustmentPolicy` must be `'proportional'` — pinned by the new test.
- Existing company with saved settings: its stored policy must win over the new default — covered by the unchanged `...parsed` spread order in `POSContext.tsx:782-785`; reviewer checks statically.
- Rate decrease under the new default: prices must scale down — already covered by `exchange-rate-repricing.test.ts` proportional case; no new test needed.
- Foreign-priced products must remain untouched — already covered by the existing repricing test; no new code path.
- No rate invention on missing/invalid rates — already covered by the existing repricing tests; no new code path.

---

### Task 1: Default proportional repricing policy

**Files:**
- Create: `src/lib/__tests__/sdg-repricing-default-policy.test.ts`
- Modify: `src/lib/initial-data.ts:182`
- Commit alongside: `docs/superpowers/specs/2026-11-26-sdg-repricing-default-policy-design.md` and this plan file (documentation of the approved decision; not feature code)

**Interfaces:**
- Consumes: `INITIAL_SETTINGS` from `src/lib/initial-data.ts`, typed as `AppSettings` with optional `sdgPriceAdjustmentPolicy?: SdgPriceAdjustmentPolicy` from `src/lib/types.ts`.
- Produces: fresh-company default policy `'proportional'`; no new function or exported symbol.

- [ ] **Step 1: Write the failing test**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SETTINGS } from '../initial-data';

test('fresh companies default to proportional SDG repricing', () => {
  assert.equal(INITIAL_SETTINGS.sdgPriceAdjustmentPolicy, 'proportional');
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `npx tsx --test src/lib/__tests__/sdg-repricing-default-policy.test.ts`
Expected: FAIL with actual `'increase_only'` versus expected `'proportional'`.

- [ ] **Step 3: Change the default**

In `src/lib/initial-data.ts:182`, change only `sdgPriceAdjustmentPolicy: 'increase_only'` to `sdgPriceAdjustmentPolicy: 'proportional'`. Do not touch `autoAdjustSdgPricesOnRateIncrease` or any rate value.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `npx tsx --test src/lib/__tests__/sdg-repricing-default-policy.test.ts`
Expected: PASS.

- [ ] **Step 5: Full verification**

Run `npm run lint` (exit 0), then `npm test` once (all tests pass). Restore dirtied `.data/*.json` with `git checkout --` before staging. If Benchmark 3 alone flakes, re-run once; never edit a threshold.

- [ ] **Step 6: Commit**

```bash
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' add src/lib/initial-data.ts src/lib/__tests__/sdg-repricing-default-policy.test.ts docs/superpowers/specs/2026-11-26-sdg-repricing-default-policy-design.md docs/superpowers/plans/2026-11-26-sdg-repricing-default-policy.md
& 'C:\Users\yasein\AppData\Local\Temp\opencode\mingit\cmd\git.exe' commit -m "fix(settings): default SDG repricing to proportional"
```
