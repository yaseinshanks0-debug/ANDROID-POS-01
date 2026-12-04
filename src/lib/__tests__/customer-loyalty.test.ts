import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getCustomerLoyaltyTier } from '../customer-loyalty';

describe('Customer loyalty tier', () => {
  it('marks a customer with no purchases as new', () => {
    const tier = getCustomerLoyaltyTier({ transactionCount: 0, totalSpent: 0 });
    assert.equal(tier.key, 'new');
    assert.equal(tier.labelAr, 'جديد');
  });

  it('marks a repeat customer as active', () => {
    const tier = getCustomerLoyaltyTier({ transactionCount: 2, totalSpent: 15000 });
    assert.equal(tier.key, 'active');
    assert.equal(tier.labelAr, 'نشط');
  });

  it('marks a frequent customer as loyal', () => {
    const tier = getCustomerLoyaltyTier({ transactionCount: 6, totalSpent: 90000 });
    assert.equal(tier.key, 'loyal');
    assert.equal(tier.labelAr, 'وفيّ');
  });

  it('marks a very frequent customer as gold', () => {
    const tier = getCustomerLoyaltyTier({ transactionCount: 12, totalSpent: 250000 });
    assert.equal(tier.key, 'gold');
    assert.equal(tier.labelAr, 'ذهبي');
  });

  it('uses spend as a fallback when transaction count is missing', () => {
    const tier = getCustomerLoyaltyTier({ totalSpent: 120000 });
    assert.equal(tier.key, 'loyal');
  });
});
