/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const DEBT_COMPARISON_EPSILON = 0.0001;

export interface CustomerMergeRecord {
  id?: string;
  updatedAt?: string;
  createdAt?: string;
  transactionCount?: number;
  totalSpent?: number;
  totalDebt?: number;
}

function parseTimestampMs(value: string | undefined): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function hasUpdateTimestamp(record: CustomerMergeRecord): boolean {
  return parseTimestampMs(record.updatedAt) > 0;
}

function isLegacyLedgerNewer(
  existing: CustomerMergeRecord,
  incoming: CustomerMergeRecord
): boolean {
  const existingCount = Number(existing.transactionCount || 0);
  const incomingCount = Number(incoming.transactionCount || 0);
  if (incomingCount !== existingCount) {
    return incomingCount > existingCount;
  }

  const existingSpent = Number(existing.totalSpent || 0);
  const incomingSpent = Number(incoming.totalSpent || 0);
  if (Math.abs(incomingSpent - existingSpent) > DEBT_COMPARISON_EPSILON) {
    return incomingSpent > existingSpent;
  }

  const existingDebt = Number(existing.totalDebt || 0);
  const incomingDebt = Number(incoming.totalDebt || 0);
  return incomingDebt < existingDebt - DEBT_COMPARISON_EPSILON;
}

/**
 * Customer balances are cumulative ledger values, so a stale LAN snapshot must
 * never be allowed to erase a newer sale or debt settlement. Newer clients stamp
 * `updatedAt`; older clients without it fall back to ledger progression.
 */
export function pickFresherCustomerRecord<T extends CustomerMergeRecord>(
  existing: T,
  incoming: T
): T {
  const existingHasStamp = hasUpdateTimestamp(existing);
  const incomingHasStamp = hasUpdateTimestamp(incoming);

  if (existingHasStamp && incomingHasStamp) {
    const existingUpdatedAt = parseTimestampMs(existing.updatedAt);
    const incomingUpdatedAt = parseTimestampMs(incoming.updatedAt);
    return incomingUpdatedAt > existingUpdatedAt
      ? { ...existing, ...incoming }
      : { ...incoming, ...existing };
  }

  if (incomingHasStamp && !existingHasStamp) {
    return { ...existing, ...incoming };
  }

  if (existingHasStamp && !incomingHasStamp) {
    return isLegacyLedgerNewer(existing, incoming)
      ? { ...existing, ...incoming }
      : { ...incoming, ...existing };
  }

  return isLegacyLedgerNewer(existing, incoming)
    ? { ...existing, ...incoming }
    : { ...incoming, ...existing };
}

export function mergeCustomerRecordLists<T extends CustomerMergeRecord>(
  existingList: T[] = [],
  incomingList: T[] = [],
  deletedIdsSet?: Set<string>
): T[] {
  const byId = new Map<string, T>();

  for (const record of existingList) {
    const id = String(record?.id || '').trim();
    if (id && (!deletedIdsSet || !deletedIdsSet.has(id))) {
      byId.set(id, record);
    }
  }

  for (const record of incomingList) {
    const id = String(record?.id || '').trim();
    if (!id || (deletedIdsSet && deletedIdsSet.has(id))) continue;
    const existing = byId.get(id);
    byId.set(id, existing ? pickFresherCustomerRecord(existing, record) : record);
  }

  return Array.from(byId.values());
}
