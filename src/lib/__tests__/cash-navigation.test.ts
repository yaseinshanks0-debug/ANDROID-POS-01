/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_NAV_TABS } from '../types';
import { translations } from '../translations';
import type { ExchangeRateHistoryEntry } from '../types';
import type { CashMovement } from '../cash-ledger';
import {
  receiptExchangeRateAt,
  scopeMovement,
} from '../../components/cash/useLedgerSync';

test('the cash tab and its Arabic/English labels exist', () => {
  assert.equal(APP_NAV_TABS.CASH, 'cash');
  assert.ok(translations.en.cashSafe.length > 0);
  assert.ok(translations.ar.cashSafe.length > 0);
});

function sampleMovement(): CashMovement {
  return {
    id: 'mv-original',
    companyId: 'comp-placeholder',
    kind: 'goods_receipt',
    fromAccount: 'supplier',
    toAccount: 'inventory',
    amount: 100,
    currency: 'SAR',
    exchangeRate: 3.75,
    rateSource: 'manual',
    occurredAt: '2026-05-10T08:00:00.000Z',
    descriptionAr: 'استلام بضاعة',
    descriptionEn: 'Goods receipt',
    sourceId: 'sm-original',
    createdBy: 'user-old',
    createdAt: '2026-05-10T09:00:00.000Z',
  };
}

function historyChange(
  id: string,
  currency: string,
  timestamp: string,
  previousRate: number,
  newRate: number
): ExchangeRateHistoryEntry {
  return { id, currency, previousRate, newRate, changePercent: 1, timestamp };
}

test('scopeMovement stamps the real company and user and preserves sourceId', () => {
  const result = scopeMovement(sampleMovement(), 'comp-acme', 'user-42');

  assert.equal(result.companyId, 'comp-acme');
  assert.equal(result.createdBy, 'user-42');
  assert.equal(result.sourceId, 'sm-original');
  assert.ok(!('id' in result));
  assert.ok(!('createdAt' in result));
});

test('receiptExchangeRateAt uses the current rate when no later history change exists', () => {
  assert.equal(
    receiptExchangeRateAt('2026-05-10T08:00:00.000Z', 'SAR', 'SDG', [], {
      USD: 600,
      SAR: 160,
    }),
    3.75
  );
});

test('receiptExchangeRateAt uses the earliest later previousRate, not the current rate', () => {
  assert.equal(
    receiptExchangeRateAt(
      '2026-05-10T08:00:00.000Z',
      'SAR',
      'SDG',
      [
        historyChange('h-second', 'USD', '2026-05-14T10:00:00.000Z', 610, 620),
        historyChange('h-first', 'USD', '2026-05-12T10:00:00.000Z', 600, 610),
      ],
      { USD: 620, SAR: 160 }
    ),
    3.75
  );
});

test('receiptExchangeRateAt uses the current rate when the only change precedes the movement', () => {
  assert.equal(
    receiptExchangeRateAt(
      '2026-05-10T08:00:00.000Z',
      'SAR',
      'SDG',
      [historyChange('h-earlier', 'USD', '2026-04-01T00:00:00.000Z', 590, 600)],
      { USD: 600, SAR: 160 }
    ),
    3.75
  );
});

test('receiptExchangeRateAt returns NaN for missing or non-positive rates', () => {
  const timestamp = '2026-05-10T08:00:00.000Z';

  assert.ok(
    Number.isNaN(
      receiptExchangeRateAt(timestamp, 'SAR', 'SDG', [], { SAR: 160 })
    )
  );
  assert.ok(
    Number.isNaN(
      receiptExchangeRateAt(timestamp, 'SAR', 'SDG', [], {
        USD: 0,
        SAR: 160,
      })
    )
  );
  assert.ok(
    Number.isNaN(
      receiptExchangeRateAt(timestamp, 'SAR', 'SDG', [], {
        USD: 600,
        SAR: -1,
      })
    )
  );
  assert.ok(
    Number.isNaN(
      receiptExchangeRateAt(
        timestamp,
        'SAR',
        'SDG',
        [
          historyChange(
            'h-non-positive',
            'USD',
            '2026-05-12T10:00:00.000Z',
            0,
            600
          ),
        ],
        { USD: 600, SAR: 160 }
      )
    )
  );
});
