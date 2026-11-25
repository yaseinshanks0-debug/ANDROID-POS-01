import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPersistResult,
  classifyPersistError,
  estimateSerializedBytes,
  PERSIST_ERROR_KINDS,
  PERSIST_OUTCOMES,
} from '../persist-result';
import {
  getCompanyStorageKey,
  persistCompanyScopedSlice,
  STORAGE_KEYS,
} from '../../context/pos-storage-helpers';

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

interface MockStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly removedKeys: readonly string[];
}

interface CreateMockStorageOptions {
  failKeys?: readonly string[];
}

function createMockStorage(options: CreateMockStorageOptions = {}): MockStorage & {
  failKeys: Set<string>;
} {
  const values = new Map<string, string>();
  const removedKeys: string[] = [];
  const failKeys = new Set(options.failKeys || []);
  return {
    failKeys,
    removedKeys,
    getItem(key: string): string | null {
      return values.has(key) ? values.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      if (failKeys.has(key)) {
        const error = new Error('storage full');
        error.name = 'QuotaExceededError';
        throw error;
      }
      values.set(key, String(value));
    },
    removeItem(key: string): void {
      removedKeys.push(key);
      values.delete(key);
    },
  };
}

function withMockStorage<T>(mock: MockStorage, run: () => T): T {
  const originalWindow = (globalThis as unknown as { window?: unknown }).window;
  const originalLocalStorage = (globalThis as unknown as { localStorage?: unknown }).localStorage;
  try {
    (globalThis as unknown as { window: unknown }).window = globalThis;
    (globalThis as unknown as { localStorage: unknown }).localStorage = mock;
    return run();
  } finally {
    (globalThis as unknown as { window?: unknown }).window = originalWindow;
    (globalThis as unknown as { localStorage?: unknown }).localStorage = originalLocalStorage;
  }
}

test('persistCompanyScopedSlice reports a successful company write and mirror write', () => {
  const mock = createMockStorage();
  const value = [{ id: 'prod-1', name: 'منتج' }];
  const result = withMockStorage(mock, () =>
    persistCompanyScopedSlice({
      value,
      workspaceMode: 'PRODUCTION',
      currentCompanyId: 'comp-alpha',
      prodBaseKey: STORAGE_KEYS.PRODUCTS,
      mirrorGlobalProdKey: true,
    })
  );

  assert.equal(result.outcome, PERSIST_OUTCOMES.OK);
  assert.equal(result.ok, true);
  assert.ok(result.bytes > 0);
  assert.equal(result.errorKind, PERSIST_ERROR_KINDS.NONE);
  assert.equal(
    mock.getItem(getCompanyStorageKey(STORAGE_KEYS.PRODUCTS, 'comp-alpha')),
    JSON.stringify(value)
  );
  assert.equal(mock.getItem(STORAGE_KEYS.PRODUCTS), JSON.stringify(value));
});

test('persistCompanyScopedSlice reports a quota failure and never removes existing data', () => {
  const companyKey = getCompanyStorageKey(STORAGE_KEYS.PRODUCTS, 'comp-alpha');
  const mock = createMockStorage({ failKeys: [companyKey] });
  const result = withMockStorage(mock, () =>
    persistCompanyScopedSlice({
      value: [{ id: 'prod-2' }],
      workspaceMode: 'PRODUCTION',
      currentCompanyId: 'comp-alpha',
      prodBaseKey: STORAGE_KEYS.PRODUCTS,
      mirrorGlobalProdKey: true,
    })
  );

  assert.equal(result.outcome, PERSIST_OUTCOMES.FAILED);
  assert.equal(result.ok, false);
  assert.equal(result.errorKind, PERSIST_ERROR_KINDS.QUOTA);
  assert.equal(result.key, companyKey);
  assert.equal(mock.getItem(STORAGE_KEYS.PRODUCTS), null);
  assert.equal(mock.removedKeys.length, 0);
});

test('persistCompanyScopedSlice marks a mirror-only failure as partial without losing the company write', () => {
  const mock = createMockStorage({ failKeys: [STORAGE_KEYS.CUSTOMERS] });
  const value = [{ id: 'cust-1', name: 'أحمد' }];
  const result = withMockStorage(mock, () =>
    persistCompanyScopedSlice({
      value,
      workspaceMode: 'PRODUCTION',
      currentCompanyId: 'comp-alpha',
      prodBaseKey: STORAGE_KEYS.CUSTOMERS,
      mirrorGlobalProdKey: true,
    })
  );

  assert.equal(result.outcome, PERSIST_OUTCOMES.PARTIAL);
  assert.equal(result.ok, false);
  assert.equal(result.mirrorKey, STORAGE_KEYS.CUSTOMERS);
  assert.equal(result.errorKind, PERSIST_ERROR_KINDS.QUOTA);
  assert.equal(
    mock.getItem(getCompanyStorageKey(STORAGE_KEYS.CUSTOMERS, 'comp-alpha')),
    JSON.stringify(value)
  );
});

test('persistCompanyScopedSlice reports skipped when practice mode has no practice key', () => {
  const mock = createMockStorage();
  const result = withMockStorage(mock, () =>
    persistCompanyScopedSlice({
      value: [{ id: 'exp-1' }],
      workspaceMode: 'PRACTICE',
      currentCompanyId: 'comp-alpha',
      prodBaseKey: STORAGE_KEYS.EXPENSES,
    })
  );

  assert.equal(result.outcome, PERSIST_OUTCOMES.SKIPPED);
  assert.equal(result.ok, true);
  assert.equal(result.bytes, 0);
});
