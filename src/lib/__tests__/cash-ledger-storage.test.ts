/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCashLedgerState } from '../cash-ledger';
import {
  PRACTICE_STORAGE_KEYS,
  STORAGE_KEYS,
} from '../../context/pos-storage-helpers';

test('normalizeCashLedgerState drops malformed persisted entries', () => {
  const cleaned = normalizeCashLedgerState([
    { id: 'ok', kind: 'sale_cash', fromAccount: 'customer', toAccount: 'safe', amount: 1000, exchangeRate: 400, currency: 'SDG' },
    { id: '', kind: 'sale_cash', fromAccount: 'customer', toAccount: 'safe', amount: 1000, exchangeRate: 400, currency: 'SDG' },
    { id: 'bad', kind: 'sale_cash', fromAccount: 'customer', toAccount: 'safe', amount: -1, exchangeRate: 400, currency: 'SDG' },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].id, 'ok');
  assert.equal(STORAGE_KEYS.CASH_LEDGER, 'dqnamo_pos_cash_ledger_v1');
  assert.equal(
    PRACTICE_STORAGE_KEYS.CASH_LEDGER,
    'dqnamo_pos_practice_cash_ledger_v1'
  );
});
