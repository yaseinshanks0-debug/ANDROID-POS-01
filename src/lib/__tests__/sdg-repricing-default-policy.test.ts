import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SETTINGS } from '../initial-data';

test('fresh companies default to proportional SDG repricing', () => {
  assert.equal(INITIAL_SETTINGS.sdgPriceAdjustmentPolicy, 'proportional');
});
