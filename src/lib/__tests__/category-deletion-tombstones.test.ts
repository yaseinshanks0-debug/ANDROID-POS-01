import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planCategoryDeletion } from '../inventory-rules';
import { mergeCompanyLiveSnapshot } from '../../server/lan-sync.service';
import {
  markCategoryDeleted,
  markProductDeleted,
  readDeletedCategoryNames,
  readDeletedProductIds,
  readRevivedCategoryNames,
  readSavedCategoryNames,
  reviveCategoryName,
  writeSavedCategoryNames,
} from '../../context/pos-storage-helpers';
import { getCompanyStorageKey } from '../../context/pos-storage-helpers';

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mockStorage;
  return store;
}

function emptyCompanyState(companyId: string) {
  return {
    companyId,
    revision: 1,
    updatedAt: '2026-12-02T10:00:00.000Z',
    lastUpdatedByDeviceId: 'win-1',
    lastUpdatedByDeviceName: 'Windows',
    deletedProductIds: [] as string[],
    deletedCustomerIds: [] as string[],
    products: [
      { id: 'keep-1', name: 'Keep', category: 'Perfume', stock: 1 },
    ],
    transactions: [],
    customers: [],
    stockMovements: [],
    unmetDemandRequests: [],
    currencies: [],
    exchangeRates: { SDG: 1 },
    exchangeRateItems: [],
    exchangeRateHistory: [],
    branches: [],
    users: [],
    activeSessions: [],
    categories: [] as Record<string, unknown>[],
  };
}

describe('Category deletion safety', () => {
  it('blocks deleting a category that is still used by products and reports the count', () => {
    const plan = planCategoryDeletion(
      ['مشروبات أندرويد', 'Perfume', 'مشروبات اندرويد'],
      ['مشروبات أندرويد', 'Perfume'],
      'مشروبات أندرويد'
    );

    assert.equal(plan.allowed, false);
    assert.equal(plan.usageCount, 2);
    assert.deepEqual(plan.nextCategories, ['Perfume']);
  });

  it('allows deleting an unused saved category and returns the remaining categories', () => {
    const plan = planCategoryDeletion(['Perfume'], ['Perfume', 'مشروبات أندرويد'], 'مشروبات أندرويد');

    assert.equal(plan.allowed, true);
    assert.equal(plan.usageCount, 0);
    assert.deepEqual(plan.nextCategories, ['Perfume']);
  });
});

describe('Category tombstones (offline-first)', () => {
  it('records a deleted category tombstone and clears it when the category is explicitly revived', () => {
    installMockLocalStorage();
    const companyId = 'comp-clean-store';

    markCategoryDeleted(companyId, 'مشروبات أندرويد');
    markCategoryDeleted(companyId, 'مشروبات اندرويد');
    assert.deepEqual(readDeletedCategoryNames(companyId), ['مشروبات أندرويد']);

    reviveCategoryName(companyId, 'مشروبات اندرويد');
    assert.deepEqual(readDeletedCategoryNames(companyId), []);
    assert.deepEqual(readRevivedCategoryNames(companyId), ['مشروبات اندرويد']);
  });

  it('keeps saved categories isolated per company and filters foreign-company entries from the legacy base key', () => {
    const store = installMockLocalStorage();

    writeSavedCategoryNames('comp-a', ['Perfume', 'مشروبات أندرويد']);
    writeSavedCategoryNames('comp-b', ['Bakery']);

    assert.deepEqual(readSavedCategoryNames('comp-a'), ['Perfume', 'مشروبات أندرويد']);
    assert.deepEqual(readSavedCategoryNames('comp-b'), ['Bakery']);

    store.clear();
    localStorage.setItem(
      'pos_categories',
      JSON.stringify([
        { id: 'cat-1', companyId: 'comp-a', name: 'Perfume' },
        { id: 'cat-2', companyId: 'comp-b', name: 'Bakery' },
        { id: 'cat-3', name: 'Legacy Shared' },
      ])
    );

    assert.deepEqual(readSavedCategoryNames('comp-a'), ['Perfume', 'Legacy Shared']);
    assert.deepEqual(readSavedCategoryNames('comp-b'), ['Bakery', 'Legacy Shared']);
    assert.ok(store.has(getCompanyStorageKey('pos_categories', 'comp-a')) === false);
  });
});

describe('Product tombstones survive an app restart (offline-first)', () => {
  it('persists deleted product ids per company and never duplicates them', () => {
    installMockLocalStorage();

    markProductDeleted('comp-a', 'prod-logi');
    markProductDeleted('comp-a', 'prod-logi');
    markProductDeleted('comp-b', 'prod-other');

    assert.deepEqual(readDeletedProductIds('comp-a'), ['prod-logi']);
    assert.deepEqual(readDeletedProductIds('comp-b'), ['prod-other']);
    assert.deepEqual(readDeletedProductIds('comp-c'), []);
  });
});

describe('LAN sync tombstones survive stale peer pushes', () => {
  it('keeps a deleted product deleted when another device pushes a stale catalog containing it', () => {
    const current = {
      ...emptyCompanyState('comp-clean-store'),
      deletedProductIds: ['prod-logi'],
    };

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        products: [
          { id: 'keep-1', name: 'Keep', category: 'Perfume', stock: 1 },
          { id: 'prod-logi', name: 'LOGI', category: 'مشروبات أندرويد', stock: 0 },
        ],
      },
      { deviceId: 'android-1', deviceName: 'Android', companyId: 'comp-clean-store' }
    );

    assert.deepEqual(merged.deletedProductIds, ['prod-logi']);
    assert.deepEqual(
      merged.products.map((product) => product.id),
      ['keep-1']
    );
  });

  it('keeps a deleted category deleted when another device pushes a stale category list', () => {
    const current = {
      ...emptyCompanyState('comp-clean-store'),
      categories: [{ id: 'cat-android-1', name: 'مشروبات أندرويد' }],
      deletedCategoryNames: ['مشروبات أندرويد'],
    };

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        categories: [
          { id: 'cat-android-1', name: 'مشروبات أندرويد' },
          { id: 'cat-perfume', name: 'Perfume' },
        ],
      },
      { deviceId: 'android-1', deviceName: 'Android', companyId: 'comp-clean-store' }
    );

    assert.deepEqual(merged.deletedCategoryNames, ['مشروبات أندرويد']);
    const names = merged.categories.map((category) => String(category.name || ''));
    assert.deepEqual(names, ['Perfume']);
  });

  it('allows an explicitly revived category to come back', () => {
    const current = {
      ...emptyCompanyState('comp-clean-store'),
      categories: [] as Record<string, unknown>[],
      deletedCategoryNames: ['مشروبات أندرويد'],
    };

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        categories: [{ id: 'cat-android-1', name: 'مشروبات أندرويد' }],
        revivedCategoryNames: ['مشروبات أندرويد'],
      },
      { deviceId: 'win-1', deviceName: 'Windows', companyId: 'comp-clean-store' }
    );

    assert.deepEqual(merged.deletedCategoryNames, []);
    assert.deepEqual(
      merged.categories.map((category) => String(category.name || '')),
      ['مشروبات أندرويد']
    );
  });

  it('does not merge categories that belong to a different company', () => {
    const merged = mergeCompanyLiveSnapshot(
      emptyCompanyState('comp-clean-store'),
      {
        categories: [
          { id: 'cat-mine', companyId: 'comp-clean-store', name: 'Perfume' },
          { id: 'cat-foreign', companyId: 'comp-mio7v', name: 'Coffee & Drinks' },
        ],
      },
      { deviceId: 'win-1', deviceName: 'Windows', companyId: 'comp-clean-store' }
    );

    assert.deepEqual(
      merged.categories.map((category) => String(category.name || '')),
      ['Perfume']
    );
  });
});
