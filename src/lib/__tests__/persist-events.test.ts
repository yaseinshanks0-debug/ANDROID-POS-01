import test from 'node:test';
import assert from 'node:assert/strict';
import {
  publishPersistResult,
  requestPersistRetry,
  subscribePersistResult,
  subscribePersistRetry,
} from '../persist-events';
import {
  buildPersistResult,
  PERSIST_ERROR_KINDS,
  PERSIST_OUTCOMES,
  type PersistResult,
} from '../persist-result';

const result: PersistResult = buildPersistResult({
  ok: false,
  outcome: PERSIST_OUTCOMES.FAILED,
  key: 'dqnamo_pos_products_v1:comp-alpha',
  bytes: 512,
  errorKind: PERSIST_ERROR_KINDS.QUOTA,
  errorMessage: 'storage full',
  at: '2026-11-25T12:00:00.000Z',
});

test('subscribePersistResult receives published results and unsubscribe stops delivery', () => {
  const received: PersistResult[] = [];
  const unsubscribe = subscribePersistResult((next) => received.push(next));

  publishPersistResult(result);
  assert.equal(received.length, 1);
  assert.equal(received[0], result);

  unsubscribe();
  publishPersistResult(result);
  assert.equal(received.length, 1);
});

test('subscribePersistRetry receives retry requests and unsubscribe stops delivery', () => {
  let calls = 0;
  const unsubscribe = subscribePersistRetry(() => {
    calls += 1;
  });

  requestPersistRetry();
  requestPersistRetry();
  assert.equal(calls, 2);

  unsubscribe();
  requestPersistRetry();
  assert.equal(calls, 2);
});
