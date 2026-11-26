/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_NAV_TABS } from '../types';
import { translations } from '../translations';

test('the cash tab and its Arabic/English labels exist', () => {
  assert.equal(APP_NAV_TABS.CASH, 'cash');
  assert.ok(translations.en.cashSafe.length > 0);
  assert.ok(translations.ar.cashSafe.length > 0);
});
