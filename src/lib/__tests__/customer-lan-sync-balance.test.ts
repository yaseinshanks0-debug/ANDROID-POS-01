import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeCompanyLiveSnapshot,
  type CompanyLiveSyncState,
  type ScopedCustomer,
} from '../../server/lan-sync.service';

type TestCustomer = ScopedCustomer & { updatedAt?: string };

const sharedCreatedAt = '2026-12-02T14:17:57.469Z';

function makeCustomer(overrides: Partial<TestCustomer>): TestCustomer {
  return {
    id: 'cust-1',
    name: 'ا.فائزة',
    phone: '0912345678',
    createdAt: sharedCreatedAt,
    totalSpent: 70000,
    totalDebt: 70000,
    transactionCount: 1,
    loyaltyPoints: 70000,
    ...overrides,
  };
}

function makeState(customers: TestCustomer[]): CompanyLiveSyncState {
  return {
    companyId: 'comp-clean-store',
    revision: 66,
    updatedAt: '2026-12-02T14:19:29.413Z',
    lastUpdatedByDeviceId: 'windows-394yvu',
    lastUpdatedByDeviceName: 'Windows POS',
    deletedProductIds: [],
    deletedCustomerIds: [],
    deletedCategoryNames: [],
    products: [],
    transactions: [],
    customers,
    stockMovements: [],
    unmetDemandRequests: [],
    currencies: [],
    exchangeRates: { SDG: 1 },
    exchangeRateItems: [],
    exchangeRateHistory: [],
    branches: [],
    users: [],
    activeSessions: [],
    categories: [],
  };
}

describe('Customer balances across live LAN sync', () => {
  it('keeps the second debt sale when a stale device pushes the older balance', () => {
    const current = makeState([
      makeCustomer({
        totalSpent: 72000,
        totalDebt: 72000,
        transactionCount: 2,
        loyaltyPoints: 72000,
      }),
    ]);

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        customers: [
          makeCustomer({
            totalSpent: 70000,
            totalDebt: 70000,
            transactionCount: 1,
            loyaltyPoints: 70000,
          }),
        ],
      },
      { deviceId: 'android-ggh30e', deviceName: 'Android POS' }
    );

    const customer = merged.customers.find((record) => record.id === 'cust-1');
    assert.equal(customer?.totalDebt, 72000);
    assert.equal(customer?.totalSpent, 72000);
    assert.equal(customer?.transactionCount, 2);
    assert.equal(customer?.loyaltyPoints, 72000);
  });

  it('accepts an incoming customer record that carries a newer update timestamp', () => {
    const current = makeState([
      makeCustomer({
        totalSpent: 70000,
        totalDebt: 70000,
        transactionCount: 1,
        loyaltyPoints: 70000,
        updatedAt: '2026-12-02T14:17:57.469Z',
      }),
    ]);

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        customers: [
          makeCustomer({
            totalSpent: 72000,
            totalDebt: 72000,
            transactionCount: 2,
            loyaltyPoints: 72000,
            updatedAt: '2026-12-02T14:19:28.710Z',
          }),
        ],
      },
      { deviceId: 'windows-394yvu', deviceName: 'Windows POS' }
    );

    const customer = merged.customers.find((record) => record.id === 'cust-1');
    assert.equal(customer?.totalDebt, 72000);
    assert.equal(customer?.transactionCount, 2);
  });

  it('accepts a sale from a legacy device that advances the transaction count', () => {
    const current = makeState([
      makeCustomer({
        totalSpent: 70000,
        totalDebt: 70000,
        transactionCount: 1,
        loyaltyPoints: 70000,
        updatedAt: '2026-12-02T14:17:57.469Z',
      }),
    ]);

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        customers: [
          makeCustomer({
            totalSpent: 72000,
            totalDebt: 72000,
            transactionCount: 2,
            loyaltyPoints: 72000,
          }),
        ],
      },
      { deviceId: 'android-ggh30e', deviceName: 'Android POS' }
    );

    const customer = merged.customers.find((record) => record.id === 'cust-1');
    assert.equal(customer?.totalDebt, 72000);
    assert.equal(customer?.transactionCount, 2);
  });

  it('accepts a legacy debt settlement that lowers the balance at the same count', () => {
    const current = makeState([
      makeCustomer({
        totalSpent: 72000,
        totalDebt: 72000,
        transactionCount: 2,
        loyaltyPoints: 72000,
        updatedAt: '2026-12-02T14:19:28.710Z',
      }),
    ]);

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        customers: [
          makeCustomer({
            totalSpent: 72000,
            totalDebt: 50000,
            transactionCount: 2,
            loyaltyPoints: 72000,
          }),
        ],
      },
      { deviceId: 'android-ggh30e', deviceName: 'Android POS' }
    );

    const customer = merged.customers.find((record) => record.id === 'cust-1');
    assert.equal(customer?.totalDebt, 50000);
    assert.equal(customer?.transactionCount, 2);
  });

  it('keeps the more advanced ledger when both legacy records lack timestamps', () => {
    const current = makeState([
      makeCustomer({
        totalSpent: 70000,
        totalDebt: 70000,
        transactionCount: 1,
        loyaltyPoints: 70000,
      }),
    ]);

    const merged = mergeCompanyLiveSnapshot(
      current,
      {
        customers: [
          makeCustomer({
            totalSpent: 72000,
            totalDebt: 72000,
            transactionCount: 2,
            loyaltyPoints: 72000,
          }),
        ],
      },
      { deviceId: 'android-ggh30e', deviceName: 'Android POS' }
    );

    const customer = merged.customers.find((record) => record.id === 'cust-1');
    assert.equal(customer?.totalDebt, 72000);
    assert.equal(customer?.transactionCount, 2);
  });
});
