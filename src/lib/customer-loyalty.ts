/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const CUSTOMER_LOYALTY_TIER_KEYS = {
  NEW: 'new',
  ACTIVE: 'active',
  LOYAL: 'loyal',
  GOLD: 'gold',
} as const;

export type CustomerLoyaltyTierKey =
  (typeof CUSTOMER_LOYALTY_TIER_KEYS)[keyof typeof CUSTOMER_LOYALTY_TIER_KEYS];

export interface CustomerLoyaltyInput {
  transactionCount?: number;
  totalSpent?: number;
}

export interface CustomerLoyaltyTier {
  key: CustomerLoyaltyTierKey;
  labelAr: string;
  labelEn: string;
  badgeClassName: string;
  dotClassName: string;
}

const CUSTOMER_LOYALTY_TIERS: Readonly<Record<CustomerLoyaltyTierKey, CustomerLoyaltyTier>> = {
  [CUSTOMER_LOYALTY_TIER_KEYS.NEW]: {
    key: CUSTOMER_LOYALTY_TIER_KEYS.NEW,
    labelAr: 'جديد',
    labelEn: 'New',
    badgeClassName: 'bg-neutral-800/80 text-neutral-300 border-neutral-700',
    dotClassName: 'bg-neutral-400',
  },
  [CUSTOMER_LOYALTY_TIER_KEYS.ACTIVE]: {
    key: CUSTOMER_LOYALTY_TIER_KEYS.ACTIVE,
    labelAr: 'نشط',
    labelEn: 'Active',
    badgeClassName: 'bg-sky-500/10 text-sky-300 border-sky-500/30',
    dotClassName: 'bg-sky-400',
  },
  [CUSTOMER_LOYALTY_TIER_KEYS.LOYAL]: {
    key: CUSTOMER_LOYALTY_TIER_KEYS.LOYAL,
    labelAr: 'وفيّ',
    labelEn: 'Loyal',
    badgeClassName: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    dotClassName: 'bg-emerald-400',
  },
  [CUSTOMER_LOYALTY_TIER_KEYS.GOLD]: {
    key: CUSTOMER_LOYALTY_TIER_KEYS.GOLD,
    labelAr: 'ذهبي',
    labelEn: 'Gold',
    badgeClassName: 'bg-amber-500/10 text-amber-300 border-amber-500/40',
    dotClassName: 'bg-amber-400',
  },
};

const GOLD_MIN_TRANSACTIONS = 10;
const GOLD_MIN_SPENT = 200000;
const LOYAL_MIN_TRANSACTIONS = 5;
const LOYAL_MIN_SPENT = 75000;
const ACTIVE_MIN_TRANSACTIONS = 2;
const ACTIVE_MIN_SPENT = 10000;

function normalizeCount(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

function normalizeAmount(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

export function getCustomerLoyaltyTier(input: CustomerLoyaltyInput): CustomerLoyaltyTier {
  const transactionCount = normalizeCount(input.transactionCount);
  const totalSpent = normalizeAmount(input.totalSpent);

  if (transactionCount >= GOLD_MIN_TRANSACTIONS || totalSpent >= GOLD_MIN_SPENT) {
    return CUSTOMER_LOYALTY_TIERS[CUSTOMER_LOYALTY_TIER_KEYS.GOLD];
  }

  if (transactionCount >= LOYAL_MIN_TRANSACTIONS || totalSpent >= LOYAL_MIN_SPENT) {
    return CUSTOMER_LOYALTY_TIERS[CUSTOMER_LOYALTY_TIER_KEYS.LOYAL];
  }

  if (transactionCount >= ACTIVE_MIN_TRANSACTIONS || totalSpent >= ACTIVE_MIN_SPENT) {
    return CUSTOMER_LOYALTY_TIERS[CUSTOMER_LOYALTY_TIER_KEYS.ACTIVE];
  }

  return CUSTOMER_LOYALTY_TIERS[CUSTOMER_LOYALTY_TIER_KEYS.NEW];
}
