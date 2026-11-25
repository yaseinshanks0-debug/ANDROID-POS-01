import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPersistResult,
  clearPersistStatus,
  INITIAL_PERSIST_STATUS,
  PERSIST_ERROR_KINDS,
  PERSIST_OUTCOMES,
  PERSIST_STATUS_ACTIONS,
  reducePersistStatus,
} from '../persist-result';

const staleFailure = buildPersistResult({
  ok: false,
  outcome: PERSIST_OUTCOMES.FAILED,
  key: 'dqnamo_pos_products_v1_comp-alpha',
  bytes: 64,
  errorKind: PERSIST_ERROR_KINDS.QUOTA,
  errorMessage: 'storage full',
  at: '2026-11-25T10:00:00.000Z',
});

test('clearPersistStatus removes a failed result left by a previous company', () => {
  const stale = reducePersistStatus(INITIAL_PERSIST_STATUS, {
    type: PERSIST_STATUS_ACTIONS.RESULT,
    result: staleFailure,
  });

  const cleared = clearPersistStatus(stale);

  assert.deepEqual(cleared, INITIAL_PERSIST_STATUS);
});
