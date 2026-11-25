import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSIST_ERROR_KINDS, PERSIST_OUTCOMES } from '../persist-result';
import { persistStorageValue } from '../../context/pos-storage-helpers';

interface MockStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function createMockStorage(failKeys: readonly string[] = []): MockStorage {
  const values = new Map<string, string>();
  const failing = new Set(failKeys);
  return {
    getItem(key: string): string | null {
      return values.has(key) ? values.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      if (failing.has(key)) {
        const error = new Error('storage full');
        error.name = 'QuotaExceededError';
        throw error;
      }
      values.set(key, value);
    },
  };
}

function withMockStorage<T>(mock: MockStorage, run: () => T): T {
  const scope = globalThis as unknown as {
    window?: unknown;
    localStorage?: unknown;
  };
  const originalWindow = scope.window;
  const originalLocalStorage = scope.localStorage;
  try {
    scope.window = globalThis;
    scope.localStorage = mock;
    return run();
  } finally {
    scope.window = originalWindow;
    scope.localStorage = originalLocalStorage;
  }
}

test('persistStorageValue reports a quota failure instead of swallowing it', () => {
  const key = 'dqnamo_pos_companies_v1';
  const result = withMockStorage(createMockStorage([key]), () =>
    persistStorageValue(key, [{ id: 'comp-alpha' }])
  );

  assert.ok(result, 'persistStorageValue must return a diagnostic result');
  assert.equal(result.outcome, PERSIST_OUTCOMES.FAILED);
  assert.equal(result.errorKind, PERSIST_ERROR_KINDS.QUOTA);
  assert.equal(result.key, key);
  assert.ok(result.bytes > 0);
});

test('persistStorageValue reports the byte count of a successful metadata write', () => {
  const result = withMockStorage(createMockStorage(), () =>
    persistStorageValue('dqnamo_pos_branches_v1', [{ id: 'br-main' }])
  );

  assert.ok(result, 'persistStorageValue must return a diagnostic result');
  assert.equal(result.outcome, PERSIST_OUTCOMES.OK);
  assert.equal(result.key, 'dqnamo_pos_branches_v1');
  assert.equal(result.bytes, 18);
});
