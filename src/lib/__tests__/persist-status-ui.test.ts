import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPersistResult,
  buildPersistStatusMessage,
  INITIAL_PERSIST_STATUS,
  PERSIST_ERROR_KINDS,
  PERSIST_OUTCOMES,
  PERSIST_STATUS_ACTIONS,
  reducePersistStatus,
  type PersistResult,
} from '../persist-result';

const failed: PersistResult = buildPersistResult({
  ok: false,
  outcome: PERSIST_OUTCOMES.FAILED,
  key: 'dqnamo_pos_products_v1:comp-alpha',
  bytes: 64,
  errorKind: PERSIST_ERROR_KINDS.QUOTA,
  errorMessage: 'storage full',
  at: '2026-11-25T10:00:00.000Z',
});

const partial: PersistResult = buildPersistResult({
  ok: false,
  outcome: PERSIST_OUTCOMES.PARTIAL,
  key: 'dqnamo_pos_products_v1:comp-alpha',
  mirrorKey: 'dqnamo_pos_products_v1',
  bytes: 128,
  errorKind: PERSIST_ERROR_KINDS.QUOTA,
  at: '2026-11-25T11:00:00.000Z',
});

const ok: PersistResult = buildPersistResult({
  ok: true,
  outcome: PERSIST_OUTCOMES.OK,
  key: 'dqnamo_pos_products_v1:comp-alpha',
  bytes: 256,
  errorKind: PERSIST_ERROR_KINDS.NONE,
  at: '2026-11-25T12:00:00.000Z',
});

test('reducePersistStatus stores the latest result per key and counts retries', () => {
  const withFailure = reducePersistStatus(INITIAL_PERSIST_STATUS, {
    type: PERSIST_STATUS_ACTIONS.RESULT,
    result: failed,
  });
  assert.equal(withFailure.lastResultByKey[failed.key], failed);
  assert.equal(withFailure.retryToken, 0);

  const withSuccess = reducePersistStatus(withFailure, {
    type: PERSIST_STATUS_ACTIONS.RESULT,
    result: ok,
  });
  assert.equal(withSuccess.lastResultByKey[failed.key], ok);
  assert.equal(Object.keys(withSuccess.lastResultByKey).length, 1);

  const withRetry = reducePersistStatus(withSuccess, {
    type: PERSIST_STATUS_ACTIONS.RETRY,
  });
  assert.equal(withRetry.retryToken, 1);
  assert.equal(withRetry.lastResultByKey[failed.key], ok);
});

test('buildPersistStatusMessage explains quota failure in Arabic', () => {
  const state = reducePersistStatus(INITIAL_PERSIST_STATUS, {
    type: PERSIST_STATUS_ACTIONS.RESULT,
    result: failed,
  });
  const message = buildPersistStatusMessage(state, true);
  assert.match(message || '', /السعة/);
  assert.match(message || '', /dqnamo_pos_products_v1:comp-alpha/);
});

test('buildPersistStatusMessage explains mirror-only failure without claiming data loss', () => {
  const state = reducePersistStatus(INITIAL_PERSIST_STATUS, {
    type: PERSIST_STATUS_ACTIONS.RESULT,
    result: partial,
  });
  const message = buildPersistStatusMessage(state, true);
  assert.match(message || '', /النسخة العامة/);
  assert.doesNotMatch(message || '', /فقدان/);
});

test('buildPersistStatusMessage shows the last successful byte count', () => {
  const state = reducePersistStatus(INITIAL_PERSIST_STATUS, {
    type: PERSIST_STATUS_ACTIONS.RESULT,
    result: ok,
  });
  assert.match(buildPersistStatusMessage(state, true) || '', /آخر حفظ ناجح/);
  assert.match(buildPersistStatusMessage(state, true) || '', /256/);
  assert.match(buildPersistStatusMessage(state, false) || '', /Last successful save/);
});

test('buildPersistStatusMessage stays silent for the initial state', () => {
  assert.equal(buildPersistStatusMessage(INITIAL_PERSIST_STATUS, true), null);
});
