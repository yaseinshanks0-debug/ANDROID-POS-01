import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPersistResult,
  classifyPersistError,
  estimateSerializedBytes,
  PERSIST_ERROR_KINDS,
  PERSIST_OUTCOMES,
} from '../persist-result';

test('classifyPersistError detects quota failures without unsafe casts', () => {
  const quotaByName = new Error('storage full');
  quotaByName.name = 'QuotaExceededError';
  const quotaByWebKitCode = Object.assign(new Error('storage full'), { code: 22 });
  const quotaByGeckoCode = Object.assign(new Error('storage full'), { code: 1014 });

  assert.equal(classifyPersistError(quotaByName), PERSIST_ERROR_KINDS.QUOTA);
  assert.equal(classifyPersistError(quotaByWebKitCode), PERSIST_ERROR_KINDS.QUOTA);
  assert.equal(classifyPersistError(quotaByGeckoCode), PERSIST_ERROR_KINDS.QUOTA);
  assert.equal(classifyPersistError(new Error('network')), PERSIST_ERROR_KINDS.UNKNOWN);
  assert.equal(classifyPersistError(undefined), PERSIST_ERROR_KINDS.UNKNOWN);
  assert.equal(classifyPersistError(null), PERSIST_ERROR_KINDS.UNKNOWN);
});

test('estimateSerializedBytes counts UTF-8 bytes instead of string length', () => {
  assert.equal(estimateSerializedBytes('أحمد'), 8);
  assert.equal(estimateSerializedBytes('abc'), 3);
  assert.equal(estimateSerializedBytes(''), 0);
});

test('buildPersistResult preserves the flat persistence diagnostic contract', () => {
  const result = buildPersistResult({
    ok: true,
    outcome: PERSIST_OUTCOMES.OK,
    key: 'dqnamo_pos_products_v1:comp-alpha',
    bytes: 128,
    errorKind: PERSIST_ERROR_KINDS.NONE,
    at: '2026-11-25T12:00:00.000Z',
  });

  assert.equal(result.ok, true);
  assert.equal(result.outcome, PERSIST_OUTCOMES.OK);
  assert.equal(result.key, 'dqnamo_pos_products_v1:comp-alpha');
  assert.equal(result.bytes, 128);
  assert.equal(result.errorKind, PERSIST_ERROR_KINDS.NONE);
  assert.equal(result.errorMessage, undefined);
  assert.equal(result.at, '2026-11-25T12:00:00.000Z');
});
