import test from 'node:test';
import assert from 'node:assert/strict';
import { applyActiveBranchScope } from '../transaction-branch-scope';

test('applyActiveBranchScope stamps the active branch and does not mutate the draft', () => {
  const draft = { id: 'TXN-1', amount: 100 };
  const scoped = applyActiveBranchScope(draft, 'br-comp-main');

  assert.equal(scoped.branchId, 'br-comp-main');
  assert.equal(scoped.id, 'TXN-1');
  assert.equal('branchId' in draft, false);
});

test('applyActiveBranchScope overwrites a draft branch with the active branch', () => {
  const scoped = applyActiveBranchScope(
    { id: 'TXN-2', branchId: 'br-old' },
    'br-comp-active'
  );
  assert.equal(scoped.branchId, 'br-comp-active');
});
