/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Product,
  Transaction,
  Customer,
  StockMovement,
  AppSettings,
  Currency,
  ExchangeRateItem,
  ExchangeRateHistoryEntry,
  POSUser,
  ActiveUserSession,
  CompanyProfile,
  BranchRecord,
  ExpenseRecord,
  WorkspaceMode,
} from '../lib/types';
import {
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  INITIAL_TRANSACTIONS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_USERS,
  INITIAL_UNMET_DEMAND_REQUESTS,
} from '../lib/initial-data';
import { UnmetDemandRequestRecord } from '../analytics/analytics.types';
import {
  getProductSerialNumber,
  mergeAndDeduplicateCategories,
  normalizeCategorySearchText,
} from '../lib/inventory-rules';
import {
  buildPersistResult,
  classifyPersistError,
  estimateSerializedBytes,
  PERSIST_ERROR_KINDS,
  PERSIST_OUTCOMES,
  type PersistResult,
} from '../lib/persist-result';
import {
  EXCHANGE_RATES_STORAGE_KEY,
  EXCHANGE_RATE_ITEMS_STORAGE_KEY,
  CURRENCIES_STORAGE_KEY,
  DEFAULT_EXCHANGE_RATES_MAP,
  DEFAULT_CURRENCIES_LIST,
} from '../lib/exchange-rate-storage';

export interface ProductionSnapshot {
  products: Product[];
  transactions: Transaction[];
  expenses: ExpenseRecord[];
  customers: Customer[];
  stockMovements: StockMovement[];
  users: POSUser[];
  settings: AppSettings;
  currencies: Currency[];
  exchangeRates: Record<string, number>;
  exchangeRateItems: ExchangeRateItem[];
  exchangeRateHistory: ExchangeRateHistoryEntry[];
  unmetDemandRequests: UnmetDemandRequestRecord[];
  currentUserId: string;
}

export const STORAGE_KEYS = {
  PRODUCTS: 'dqnamo_pos_products_v1',
  TRANSACTIONS: 'dqnamo_pos_transactions_v1',
  CUSTOMERS: 'dqnamo_pos_customers_v1',
  MOVEMENTS: 'dqnamo_pos_movements_v1',
  SETTINGS: 'dqnamo_pos_settings_v1',
  CURRENCIES: CURRENCIES_STORAGE_KEY,
  EXCHANGE_RATES: EXCHANGE_RATES_STORAGE_KEY,
  EXCHANGE_RATE_ITEMS: EXCHANGE_RATE_ITEMS_STORAGE_KEY,
  RATE_HISTORY: 'dqnamo_pos_rate_history_v1',
  USERS: 'dqnamo_pos_users_v1',
  ACTIVE_SESSIONS: 'dqnamo_pos_active_sessions_v1',
  CURRENT_USER_ID: 'dqnamo_pos_current_user_id_v1',
  UNMET_DEMAND_REQUESTS: 'dqnamo_pos_unmet_demand_v1',
  WORKSPACE_MODE: 'dqnamo_pos_workspace_mode_v1',
  CURRENT_COMPANY_ID: 'dqnamo_pos_current_company_id_v1',
  COMPANIES: 'dqnamo_pos_companies_v1',
  BRANCHES: 'dqnamo_pos_branches_v1',
  ACTIVE_BRANCH_ID: 'dqnamo_pos_active_branch_id_v1',
  EXPENSES: 'pos_expenses',
  SESSION_TOKEN: 'dqnamo_pos_session_token_v1',
  CASH_LEDGER: 'dqnamo_pos_cash_ledger_v1',
};

export const PRACTICE_STORAGE_KEYS = {
  PRODUCTS: 'dqnamo_pos_practice_products_v1',
  TRANSACTIONS: 'dqnamo_pos_practice_transactions_v1',
  CUSTOMERS: 'dqnamo_pos_practice_customers_v1',
  MOVEMENTS: 'dqnamo_pos_practice_movements_v1',
  SETTINGS: 'dqnamo_pos_practice_settings_v1',
  USERS: 'dqnamo_pos_practice_users_v1',
  UNMET_DEMAND_REQUESTS: 'dqnamo_pos_practice_unmet_demand_v1',
  EXPENSES: 'dqnamo_pos_practice_expenses_v1',
  CASH_LEDGER: 'dqnamo_pos_practice_cash_ledger_v1',
};

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  id: 'comp-default',
  legalName: '',
  displayName: 'New Store (Offline)',
  displayNameAr: 'متجر جديد (أوفلاين)',
  businessType: '',
  country: 'Sudan',
  city: 'Khartoum',
  address: '',
  phone: '',
  email: '',
  taxNumber: '',
  defaultLanguage: 'ar',
  timezone: 'Africa/Khartoum',
  fiscalYearStartMonth: 1,
  baseCurrency: 'SDG',
  secondaryCurrencies: [],
  exchangeRatePolicy: 'manual_daily',
  isDemoPractice: false,
  onboardingCompleted: false,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
};

export const PRACTICE_COMPANY_PROFILE: CompanyProfile = {
  id: 'comp-demo-practice',
  legalName: 'Al-Noor Retail Training Sandbox LLC',
  displayName: 'Al-Noor Retail Training Co. (Practice)',
  displayNameAr: 'شركة النور للتدريب التجريبي (بيئة معزولة)',
  businessType: 'Retail & Wholesale Training Sandbox',
  country: 'Sudan',
  city: 'Khartoum',
  address: 'Practice Sandbox Avenue — Isolated Demo Environment',
  phone: '+249 90 000 0000',
  email: 'training@practice.local',
  taxNumber: 'PRACTICE-DEMO-000',
  defaultLanguage: 'ar',
  timezone: 'Africa/Khartoum',
  fiscalYearStartMonth: 1,
  baseCurrency: 'SDG',
  secondaryCurrencies: ['USD', 'SAR', 'AED', 'EGP'],
  exchangeRatePolicy: 'manual_daily',
  isDemoPractice: true,
  onboardingCompleted: true,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
};

export const DEFAULT_BRANCHES_LIST: BranchRecord[] = [
  {
    id: 'branch-main',
    companyId: 'comp-default',
    code: 'KRT-MAIN',
    name: 'Khartoum Main Branch',
    nameAr: 'فرع الخرطوم الرئيسي',
    city: 'Khartoum',
    address: '104 Nile Avenue, Khartoum',
    phone: '+249 91 230 0000',
    isMainBranch: true,
    isActive: true,
  },
  {
    id: 'branch-omdurman',
    companyId: 'comp-default',
    code: 'OMD-02',
    name: 'Omdurman Souq Branch',
    nameAr: 'فرع سوق أمدرمان',
    city: 'Omdurman',
    address: 'Al-Arbaeen Street, Omdurman',
    phone: '+249 91 230 0002',
    isMainBranch: false,
    isActive: true,
  },
  {
    id: 'branch-bahri',
    companyId: 'comp-default',
    code: 'BHR-03',
    name: 'Bahri Industrial Branch',
    nameAr: 'فرع بحري الصناعات',
    city: 'Bahri',
    address: 'Industrial Area Block 4, Bahri',
    phone: '+249 91 230 0003',
    isMainBranch: false,
    isActive: true,
  },
];

export function enrichProductWithSeedMetadata(p: Product, idx: number): Product {
  const seedMatch = INITIAL_PRODUCTS.find((sp) => sp.id === p.id || sp.sku === p.sku);
  const serialNumber = getProductSerialNumber(
    p,
    seedMatch?.serialNumber ? seedMatch.serialNumber - 1 : idx
  );
  const description = p.description ?? p.customFields?.description ?? seedMatch?.description;
  const descriptionAr = p.descriptionAr ?? p.customFields?.descriptionAr ?? seedMatch?.descriptionAr;
  const createdAt =
    p.createdAt ?? p.customFields?.createdAt ?? seedMatch?.createdAt ?? p.updatedAt;
  const previousCostPrice =
    p.previousCostPrice ?? p.customFields?.previousCostPrice ?? seedMatch?.previousCostPrice;
  const previousSellingPrice =
    p.previousSellingPrice ??
    p.customFields?.previousSellingPrice ??
    seedMatch?.previousSellingPrice;
  const priceUpdatedAt =
    p.priceUpdatedAt ?? p.customFields?.priceUpdatedAt ?? seedMatch?.priceUpdatedAt;
  const priceHistory =
    p.priceHistory && p.priceHistory.length > 0
      ? p.priceHistory
      : p.customFields?.priceHistory && p.customFields.priceHistory.length > 0
      ? p.customFields.priceHistory
      : seedMatch?.priceHistory;
  const modificationHistory =
    p.modificationHistory && p.modificationHistory.length > 0
      ? p.modificationHistory
      : p.customFields?.modificationHistory && p.customFields.modificationHistory.length > 0
      ? p.customFields.modificationHistory
      : seedMatch?.modificationHistory;

  return {
    ...p,
    serialNumber,
    description,
    descriptionAr,
    createdAt,
    previousCostPrice,
    previousSellingPrice,
    priceUpdatedAt,
    priceHistory,
    modificationHistory,
    customFields: {
      ...(p.customFields || {}),
      serialNumber,
      description,
      descriptionAr,
      createdAt,
      previousCostPrice,
      previousSellingPrice,
      priceUpdatedAt,
      priceHistory,
      modificationHistory,
    },
  };
}

export const CLEAN_PRODUCTION_MIGRATION_KEY = 'dqnamo_pos_clean_prod_v5';

export const DEMO_SEED_PRODUCT_IDS = new Set(INITIAL_PRODUCTS.map((p) => p.id));
export const DEMO_SEED_SKUS = new Set(INITIAL_PRODUCTS.map((p) => p.sku));
export const DEMO_SEED_TX_IDS = new Set(INITIAL_TRANSACTIONS.map((t) => t.id));
export const DEMO_SEED_CUSTOMER_IDS = new Set(INITIAL_CUSTOMERS.map((c) => c.id));
export const DEMO_SEED_MOVEMENT_IDS = new Set(INITIAL_STOCK_MOVEMENTS.map((m) => m.id));
export const DEMO_SEED_USER_IDS = new Set(INITIAL_USERS.map((u) => u.id));
export const DEMO_SEED_DEMAND_IDS = new Set(
  (INITIAL_UNMET_DEMAND_REQUESTS as UnmetDemandRequestRecord[]).map((d) => d.id)
);

export function getCompanyStorageKey(baseKey: string, companyId: string): string {
  const cleanId = (companyId || 'comp-default').trim();
  return `${baseKey}_${cleanId}`;
}

export const CATEGORY_DELETED_STORAGE_KEY = 'dqnamo_pos_deleted_categories_v1';
export const CATEGORY_REVIVED_STORAGE_KEY = 'dqnamo_pos_revived_categories_v1';

interface StructuredCategoryEntry {
  id?: string;
  companyId?: string;
  name?: string;
  nameAr?: string;
  slug?: string;
}

function readCategoryJsonArray(raw: string | null): unknown[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readCategoryNameValue(item: unknown): string {
  if (typeof item === 'string') return item.trim();
  if (item && typeof item === 'object') {
    const entry = item as StructuredCategoryEntry;
    return String(entry.name || entry.nameAr || '').trim();
  }
  return '';
}

function readCategoryCompanyValue(item: unknown): string {
  if (item && typeof item === 'object') {
    const entry = item as StructuredCategoryEntry;
    return typeof entry.companyId === 'string' ? entry.companyId.trim() : '';
  }
  return '';
}

function dedupeCategoryNames(names: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const rawName of names) {
    const name = String(rawName || '').trim();
    const key = normalizeCategorySearchText(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }
  return result;
}

function readSavedCategoryEntries(companyId: string, raw: string | null): string[] {
  const names: string[] = [];
  for (const item of readCategoryJsonArray(raw)) {
    const ownerCompanyId = readCategoryCompanyValue(item);
    if (ownerCompanyId && ownerCompanyId !== companyId) continue;
    names.push(readCategoryNameValue(item));
  }
  return dedupeCategoryNames(names);
}

/**
 * Reads the saved category list for one company only.
 * The legacy shared `pos_categories` key is used as a fallback, but entries that
 * explicitly belong to another company are ignored so categories do not leak
 * between stores. The canonical per-company key always wins when present.
 */
export function readSavedCategoryNames(companyId: string): string[] {
  if (typeof localStorage === 'undefined') return [];
  const cleanId = (companyId || 'comp-default').trim();
  try {
    const scopedKey = getCompanyStorageKey('pos_categories', cleanId);
    const legacyScopedKey = `pos_categories__${cleanId}`;
    const scopedRaw = localStorage.getItem(scopedKey) ?? localStorage.getItem(legacyScopedKey);
    if (scopedRaw !== null) return readSavedCategoryEntries(cleanId, scopedRaw);
    return readSavedCategoryEntries(cleanId, localStorage.getItem('pos_categories'));
  } catch {
    return [];
  }
}

export function writeSavedCategoryNames(companyId: string, names: string[]): void {
  if (typeof localStorage === 'undefined') return;
  const cleanId = (companyId || 'comp-default').trim();
  const structured = dedupeCategoryNames(names).map((catName, idx) => {
    const slug = catName.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g, '-');
    return {
      id: `cat-${idx + 1}-${slug}`,
      companyId: cleanId,
      name: catName,
      nameAr: catName,
      slug,
    };
  });
  try {
    localStorage.setItem(
      getCompanyStorageKey('pos_categories', cleanId),
      JSON.stringify(structured)
    );
    // Remove the old double-underscore key so reads stay deterministic.
    localStorage.removeItem(`pos_categories__${cleanId}`);
  } catch {}
}

function readCategoryNameList(storageKey: string, companyId: string): string[] {
  if (typeof localStorage === 'undefined') return [];
  const cleanId = (companyId || 'comp-default').trim();
  try {
    const raw = localStorage.getItem(getCompanyStorageKey(storageKey, cleanId));
    return dedupeCategoryNames(readCategoryJsonArray(raw).map(readCategoryNameValue));
  } catch {
    return [];
  }
}

function writeCategoryNameList(storageKey: string, companyId: string, names: string[]): void {
  if (typeof localStorage === 'undefined') return;
  const cleanId = (companyId || 'comp-default').trim();
  try {
    localStorage.setItem(
      getCompanyStorageKey(storageKey, cleanId),
      JSON.stringify(dedupeCategoryNames(names))
    );
  } catch {}
}

export function readDeletedCategoryNames(companyId: string): string[] {
  return readCategoryNameList(CATEGORY_DELETED_STORAGE_KEY, companyId);
}

export function writeDeletedCategoryNames(companyId: string, names: string[]): void {
  writeCategoryNameList(CATEGORY_DELETED_STORAGE_KEY, companyId, names);
}

export function readRevivedCategoryNames(companyId: string): string[] {
  return readCategoryNameList(CATEGORY_REVIVED_STORAGE_KEY, companyId);
}

export function writeRevivedCategoryNames(companyId: string, names: string[]): void {
  writeCategoryNameList(CATEGORY_REVIVED_STORAGE_KEY, companyId, names);
}

export function markCategoryDeleted(companyId: string, categoryName: string): string[] {
  const name = String(categoryName || '').trim();
  if (!name) return readDeletedCategoryNames(companyId);
  const next = dedupeCategoryNames([...readDeletedCategoryNames(companyId), name]);
  writeDeletedCategoryNames(companyId, next);

  const targetKey = normalizeCategorySearchText(name);
  const revived = readRevivedCategoryNames(companyId).filter(
    (entry) => normalizeCategorySearchText(entry) !== targetKey
  );
  writeRevivedCategoryNames(companyId, revived);
  return next;
}

export function reviveCategoryName(companyId: string, categoryName: string): void {
  const name = String(categoryName || '').trim();
  if (!name) return;
  const targetKey = normalizeCategorySearchText(name);
  const revived = dedupeCategoryNames([...readRevivedCategoryNames(companyId), name]);
  writeRevivedCategoryNames(companyId, revived);

  const deleted = readDeletedCategoryNames(companyId).filter(
    (entry) => normalizeCategorySearchText(entry) !== targetKey
  );
  writeDeletedCategoryNames(companyId, deleted);
}

export const PRODUCT_DELETE_STORAGE_KEY = 'dqnamo_pos_deleted_products_v1';

function dedupeProductIds(ids: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const rawId of ids) {
    const id = String(rawId || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

/**
 * Deleted product ids are persisted per company so an offline deletion is not
 * undone by a stale catalogue arriving after an app restart.
 */
export function readDeletedProductIds(companyId: string): string[] {
  if (typeof localStorage === 'undefined') return [];
  const cleanId = (companyId || 'comp-default').trim();
  try {
    const raw = localStorage.getItem(getCompanyStorageKey(PRODUCT_DELETE_STORAGE_KEY, cleanId));
    return dedupeProductIds(
      readCategoryJsonArray(raw).map((item) => (typeof item === 'string' ? item : ''))
    );
  } catch {
    return [];
  }
}

export function writeDeletedProductIds(companyId: string, ids: string[]): void {
  if (typeof localStorage === 'undefined') return;
  const cleanId = (companyId || 'comp-default').trim();
  try {
    localStorage.setItem(
      getCompanyStorageKey(PRODUCT_DELETE_STORAGE_KEY, cleanId),
      JSON.stringify(dedupeProductIds(ids).slice(-500))
    );
  } catch {}
}

export function markProductDeleted(companyId: string, productId: string): string[] {
  const id = String(productId || '').trim();
  if (!id) return readDeletedProductIds(companyId);
  const next = dedupeProductIds([...readDeletedProductIds(companyId), id]);
  writeDeletedProductIds(companyId, next);
  return next;
}

export function filterOutDemoProducts(list: Product[]): Product[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (p) =>
      p &&
      !DEMO_SEED_PRODUCT_IDS.has(p.id) &&
      !DEMO_SEED_SKUS.has(p.sku) &&
      !String(p.sku || '').startsWith('PERF-SKU-')
  );
}

export function filterOutDemoUsers(list: POSUser[]): POSUser[] {
  if (!Array.isArray(list)) return [];
  return list.filter((u) => u && !DEMO_SEED_USER_IDS.has(u.id));
}

let hasCompletedCleanProductionMigrationInSession = false;

export function resetCleanProductionMigrationSessionGuard(): void {
  hasCompletedCleanProductionMigrationInSession = false;
}

export function ensureCleanProductionMigration(): boolean {
  if (hasCompletedCleanProductionMigrationInSession) return false;
  if (typeof localStorage === 'undefined') return false;
  try {
    if (localStorage.getItem(CLEAN_PRODUCTION_MIGRATION_KEY) === 'true') {
      hasCompletedCleanProductionMigrationInSession = true;
      return false;
    }
    localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
    localStorage.removeItem(STORAGE_KEYS.MOVEMENTS);
    localStorage.removeItem(STORAGE_KEYS.CURRENCIES);
    localStorage.removeItem(STORAGE_KEYS.EXCHANGE_RATES);
    localStorage.removeItem(STORAGE_KEYS.EXCHANGE_RATE_ITEMS);
    localStorage.removeItem(STORAGE_KEYS.RATE_HISTORY);
    localStorage.removeItem(STORAGE_KEYS.UNMET_DEMAND_REQUESTS);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSIONS);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);

    const keysToPurge: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith(STORAGE_KEYS.CURRENCIES) ||
          k.startsWith(STORAGE_KEYS.EXCHANGE_RATES) ||
          k.startsWith(STORAGE_KEYS.EXCHANGE_RATE_ITEMS) ||
          k.startsWith(STORAGE_KEYS.RATE_HISTORY) ||
          k.startsWith('dqnamo_pos_exchange_rate_inputs_v1'))
      ) {
        keysToPurge.push(k);
      }
    }
    for (const k of keysToPurge) {
      localStorage.removeItem(k);
    }

    const savedCompanies = localStorage.getItem(STORAGE_KEYS.COMPANIES);
    if (savedCompanies) {
      const parsed = JSON.parse(savedCompanies);
      if (Array.isArray(parsed)) {
        const userCompanies = parsed.filter(
          (c: CompanyProfile) => c && !c.isDemoPractice && c.id !== 'comp-default'
        );
        localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(userCompanies));
      }
    }
    localStorage.setItem(CLEAN_PRODUCTION_MIGRATION_KEY, 'true');
    hasCompletedCleanProductionMigrationInSession = true;
    return true;
  } catch {
    return false;
  }
}

export function buildPracticeExchangeRateItems(): ExchangeRateItem[] {
  const nowIso = new Date().toISOString();
  return DEFAULT_CURRENCIES_LIST.filter((c) => !c.isBase).map((c) => {
    const r = DEFAULT_EXCHANGE_RATES_MAP[c.code] || 100;
    return {
      id: `prac-rate-${c.code.toLowerCase()}-sdg`,
      sourceCurrency: c.code,
      targetCurrency: 'SDG',
      rate: r,
      inverseRate: Math.round((1 / r) * 1000000) / 1000000,
      effectiveFrom: nowIso,
      expiryDate: null,
      isActive: true,
      sourceSymbol: c.symbol,
      targetSymbol: 'ج.س',
      sourceName: c.name,
      targetName: 'Sudanese Pound',
    };
  });
}

export function createEmptyCompanyOperationalState() {
  return {
    products: [] as Product[],
    transactions: [] as Transaction[],
    expenses: [] as ExpenseRecord[],
    customers: [] as Customer[],
    stockMovements: [] as StockMovement[],
    unmetDemandRequests: [] as UnmetDemandRequestRecord[],
    currencies: [] as Currency[],
    exchangeRates: { SDG: 1 } as Record<string, number>,
    exchangeRateItems: [] as ExchangeRateItem[],
    exchangeRateHistory: [] as ExchangeRateHistoryEntry[],
    users: [] as POSUser[],
    activeSessions: [] as ActiveUserSession[],
  };
}

export function loadCompanyOperationalState(
  companyId: string,
  workspaceMode: WorkspaceMode = 'PRODUCTION'
) {
  if (workspaceMode === 'PRACTICE') {
    return createEmptyCompanyOperationalState();
  }

  let products: Product[] = [];
  let transactions: Transaction[] = [];
  let expenses: ExpenseRecord[] = [];
  let customers: Customer[] = [];
  let stockMovements: StockMovement[] = [];
  let unmetDemandRequests: UnmetDemandRequestRecord[] = [];
  let currencies: Currency[] = [];
  let exchangeRates: Record<string, number> = { SDG: 1 };
  let exchangeRateItems: ExchangeRateItem[] = [];
  let exchangeRateHistory: ExchangeRateHistoryEntry[] = [];
  let users: POSUser[] = [];
  let activeSessions: ActiveUserSession[] = [];

  let isRestoredCompany = false;
  try {
    isRestoredCompany =
      localStorage.getItem(getCompanyStorageKey('pos_backup_restored', companyId)) === 'true' ||
      localStorage.getItem('pos_backup_restored_global') === 'true';
  } catch {}

  try {
    const rawProds = localStorage.getItem(getCompanyStorageKey(STORAGE_KEYS.PRODUCTS, companyId));
    if (rawProds) {
      const parsedProds = JSON.parse(rawProds);
      products = isRestoredCompany
        ? Array.isArray(parsedProds)
          ? parsedProds
          : []
        : filterOutDemoProducts(parsedProds);
    }
  } catch {}

  try {
    const rawTxs = localStorage.getItem(getCompanyStorageKey(STORAGE_KEYS.TRANSACTIONS, companyId));
    if (rawTxs) {
      const parsed: Transaction[] = JSON.parse(rawTxs);
      transactions = Array.isArray(parsed)
        ? isRestoredCompany
          ? parsed
          : parsed.filter((t) => t && !DEMO_SEED_TX_IDS.has(t.id))
        : [];
    }
  } catch {}

  try {
    const rawCusts = localStorage.getItem(getCompanyStorageKey(STORAGE_KEYS.CUSTOMERS, companyId));
    if (rawCusts) {
      const parsed: Customer[] = JSON.parse(rawCusts);
      customers = Array.isArray(parsed)
        ? isRestoredCompany
          ? parsed
          : parsed.filter((c) => c && !DEMO_SEED_CUSTOMER_IDS.has(c.id))
        : [];
    }
  } catch {}

  try {
    const rawMovs = localStorage.getItem(getCompanyStorageKey(STORAGE_KEYS.MOVEMENTS, companyId));
    if (rawMovs) {
      const parsed: StockMovement[] = JSON.parse(rawMovs);
      stockMovements = Array.isArray(parsed)
        ? isRestoredCompany
          ? parsed
          : parsed.filter((m) => m && !DEMO_SEED_MOVEMENT_IDS.has(m.id))
        : [];
    }
  } catch {}

  try {
    const rawDemand = localStorage.getItem(
      getCompanyStorageKey(STORAGE_KEYS.UNMET_DEMAND_REQUESTS, companyId)
    );
    if (rawDemand) {
      const parsed: UnmetDemandRequestRecord[] = JSON.parse(rawDemand);
      unmetDemandRequests = Array.isArray(parsed)
        ? isRestoredCompany
          ? parsed
          : parsed.filter((d) => d && !DEMO_SEED_DEMAND_IDS.has(d.id))
        : [];
    }
  } catch {}

  try {
    const rawCur = localStorage.getItem(getCompanyStorageKey(STORAGE_KEYS.CURRENCIES, companyId));
    if (rawCur) {
      const parsed: Currency[] = JSON.parse(rawCur);
      if (Array.isArray(parsed)) {
        currencies = parsed;
      }
    }
  } catch {}

  try {
    const rawRates = localStorage.getItem(
      getCompanyStorageKey(STORAGE_KEYS.EXCHANGE_RATES, companyId)
    );
    if (rawRates) {
      const parsed = JSON.parse(rawRates);
      if (parsed && typeof parsed === 'object') {
        exchangeRates = { ...parsed, SDG: 1 };
      }
    }
  } catch {}

  try {
    const rawItems = localStorage.getItem(
      getCompanyStorageKey(STORAGE_KEYS.EXCHANGE_RATE_ITEMS, companyId)
    );
    if (rawItems) {
      const parsed = JSON.parse(rawItems);
      if (Array.isArray(parsed)) {
        exchangeRateItems = parsed;
      }
    }
  } catch {}

  try {
    const rawHist = localStorage.getItem(
      getCompanyStorageKey(STORAGE_KEYS.RATE_HISTORY, companyId)
    );
    if (rawHist) {
      const parsed = JSON.parse(rawHist);
      if (Array.isArray(parsed)) {
        exchangeRateHistory = parsed;
      }
    }
  } catch {}

  try {
    const rawUsers = localStorage.getItem(getCompanyStorageKey(STORAGE_KEYS.USERS, companyId));
    if (rawUsers) {
      users = filterOutDemoUsers(JSON.parse(rawUsers));
    }
  } catch {}

  try {
    const rawSessions = localStorage.getItem(
      getCompanyStorageKey(STORAGE_KEYS.ACTIVE_SESSIONS, companyId)
    );
    if (rawSessions) {
      const parsed: ActiveUserSession[] = JSON.parse(rawSessions);
      const validUserIds = new Set(users.map((u) => u.id));
      activeSessions = Array.isArray(parsed)
        ? parsed.filter((s) => s && validUserIds.has(s.userId) && !DEMO_SEED_USER_IDS.has(s.userId))
        : [];
    }
  } catch {}

  try {
    const rawExpenses = localStorage.getItem(
      getCompanyStorageKey(STORAGE_KEYS.EXPENSES, companyId)
    );
    if (rawExpenses) {
      const parsed: ExpenseRecord[] = JSON.parse(rawExpenses);
      if (Array.isArray(parsed)) {
        expenses = parsed.filter((e) => e && e.id && e.title);
      }
    }
  } catch {}

  return {
    products,
    transactions,
    expenses,
    customers,
    stockMovements,
    unmetDemandRequests,
    currencies,
    exchangeRates,
    exchangeRateItems,
    exchangeRateHistory,
    users,
    activeSessions,
  };
}

export interface PersistCompanyScopedSliceParams<T> {
  value: T;
  workspaceMode: WorkspaceMode;
  currentCompanyId: string;
  prodBaseKey: string;
  practiceKey?: string;
  mirrorGlobalProdKey?: boolean;
}

/**
 * Serializes `value` once and persists it to the appropriate company-scoped or practice-mode
 * localStorage keys without redundant `JSON.stringify` allocations.
 */
function describePersistError(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return undefined;
}

export function persistCompanyScopedSlice<T>({
  value,
  workspaceMode,
  currentCompanyId,
  prodBaseKey,
  practiceKey,
  mirrorGlobalProdKey = true,
}: PersistCompanyScopedSliceParams<T>): PersistResult {
  const at = new Date().toISOString();

  if (workspaceMode === 'PRACTICE') {
    if (!practiceKey) {
      return buildPersistResult({
        ok: true,
        outcome: PERSIST_OUTCOMES.SKIPPED,
        key: prodBaseKey,
        bytes: 0,
        errorKind: PERSIST_ERROR_KINDS.NONE,
        at,
      });
    }

    let practiceSerialized: string;
    try {
      practiceSerialized = JSON.stringify(value) ?? '';
    } catch (error) {
      return buildPersistResult({
        ok: false,
        outcome: PERSIST_OUTCOMES.FAILED,
        key: practiceKey,
        bytes: 0,
        errorKind: classifyPersistError(error),
        errorMessage: describePersistError(error),
        at,
      });
    }

    try {
      localStorage.setItem(practiceKey, practiceSerialized);
    } catch (error) {
      return buildPersistResult({
        ok: false,
        outcome: PERSIST_OUTCOMES.FAILED,
        key: practiceKey,
        bytes: estimateSerializedBytes(practiceSerialized),
        errorKind: classifyPersistError(error),
        errorMessage: describePersistError(error),
        at,
      });
    }

    return buildPersistResult({
      ok: true,
      outcome: PERSIST_OUTCOMES.OK,
      key: practiceKey,
      bytes: estimateSerializedBytes(practiceSerialized),
      errorKind: PERSIST_ERROR_KINDS.NONE,
      at,
    });
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(value) ?? '';
  } catch (error) {
    return buildPersistResult({
      ok: false,
      outcome: PERSIST_OUTCOMES.FAILED,
      key: prodBaseKey,
      bytes: 0,
      errorKind: classifyPersistError(error),
      errorMessage: describePersistError(error),
      at,
    });
  }

  const primaryKey = getCompanyStorageKey(prodBaseKey, currentCompanyId);
  try {
    localStorage.setItem(primaryKey, serialized);
  } catch (error) {
    return buildPersistResult({
      ok: false,
      outcome: PERSIST_OUTCOMES.FAILED,
      key: primaryKey,
      bytes: estimateSerializedBytes(serialized),
      errorKind: classifyPersistError(error),
      errorMessage: describePersistError(error),
      at,
    });
  }

  if (mirrorGlobalProdKey) {
    try {
      localStorage.setItem(prodBaseKey, serialized);
    } catch (error) {
      return buildPersistResult({
        ok: false,
        outcome: PERSIST_OUTCOMES.PARTIAL,
        key: primaryKey,
        mirrorKey: prodBaseKey,
        bytes: estimateSerializedBytes(serialized),
        errorKind: classifyPersistError(error),
        errorMessage: describePersistError(error),
        at,
      });
    }
  }

  return buildPersistResult({
    ok: true,
    outcome: PERSIST_OUTCOMES.OK,
    key: primaryKey,
    bytes: estimateSerializedBytes(serialized),
    errorKind: PERSIST_ERROR_KINDS.NONE,
    at,
  });
}

export function persistStorageValue<T>(
  key: string,
  value: T,
  options?: { rawString?: boolean; enabled?: boolean }
): PersistResult {
  const at = new Date().toISOString();

  if (options?.enabled === false) {
    return buildPersistResult({
      ok: true,
      outcome: PERSIST_OUTCOMES.SKIPPED,
      key,
      bytes: 0,
      errorKind: PERSIST_ERROR_KINDS.NONE,
      at,
    });
  }

  let serialized: string;
  try {
    serialized = options?.rawString ? String(value) : JSON.stringify(value) ?? '';
  } catch (error) {
    return buildPersistResult({
      ok: false,
      outcome: PERSIST_OUTCOMES.FAILED,
      key,
      bytes: 0,
      errorKind: classifyPersistError(error),
      errorMessage: describePersistError(error),
      at,
    });
  }

  try {
    localStorage.setItem(key, serialized);
  } catch (error) {
    return buildPersistResult({
      ok: false,
      outcome: PERSIST_OUTCOMES.FAILED,
      key,
      bytes: estimateSerializedBytes(serialized),
      errorKind: classifyPersistError(error),
      errorMessage: describePersistError(error),
      at,
    });
  }

  return buildPersistResult({
    ok: true,
    outcome: PERSIST_OUTCOMES.OK,
    key,
    bytes: estimateSerializedBytes(serialized),
    errorKind: PERSIST_ERROR_KINDS.NONE,
    at,
  });
}

export interface CrossTabStorageSyncHandlers {
  setProducts: (next: Product[]) => void;
  setTransactions: (next: Transaction[]) => void;
  setCustomers: (next: Customer[]) => void;
  setExpenses?: (next: ExpenseRecord[]) => void;
  setStockMovements?: (next: StockMovement[]) => void;
  setUsers: (next: POSUser[]) => void;
  setActiveSessions: (next: ActiveUserSession[]) => void;
  setUnmetDemandRequests: (next: UnmetDemandRequestRecord[]) => void;
}

/**
 * Applies a browser cross-tab `storage` event (`e.key`, `e.newValue`) to the matching
 * state slice setter when in `PRODUCTION` mode, including `customers`, `expenses`, and `stockMovements`.
 */
export function applyCrossTabStorageEvent(
  event: { key: string | null; newValue: string | null },
  workspaceMode: WorkspaceMode,
  currentCompanyId: string,
  handlers: CrossTabStorageSyncHandlers
): boolean {
  if (!event.key || !event.newValue || workspaceMode === 'PRACTICE') {
    return false;
  }

  try {
    const parsed = JSON.parse(event.newValue);
    if (!Array.isArray(parsed)) return false;

    if (event.key === getCompanyStorageKey(STORAGE_KEYS.PRODUCTS, currentCompanyId)) {
      handlers.setProducts(parsed);
      return true;
    }
    if (event.key === getCompanyStorageKey(STORAGE_KEYS.TRANSACTIONS, currentCompanyId)) {
      handlers.setTransactions(parsed);
      return true;
    }
    if (event.key === getCompanyStorageKey(STORAGE_KEYS.CUSTOMERS, currentCompanyId)) {
      handlers.setCustomers(parsed);
      return true;
    }
    if (
      handlers.setExpenses &&
      event.key === getCompanyStorageKey(STORAGE_KEYS.EXPENSES, currentCompanyId)
    ) {
      handlers.setExpenses(parsed);
      return true;
    }
    if (
      handlers.setStockMovements &&
      event.key === getCompanyStorageKey(STORAGE_KEYS.MOVEMENTS, currentCompanyId)
    ) {
      handlers.setStockMovements(parsed);
      return true;
    }
    if (
      event.key === getCompanyStorageKey(STORAGE_KEYS.USERS, currentCompanyId) ||
      event.key === STORAGE_KEYS.USERS
    ) {
      handlers.setUsers(parsed);
      return true;
    }
    if (
      event.key === getCompanyStorageKey(STORAGE_KEYS.ACTIVE_SESSIONS, currentCompanyId) ||
      event.key === STORAGE_KEYS.ACTIVE_SESSIONS
    ) {
      handlers.setActiveSessions(parsed);
      return true;
    }
    if (
      event.key === getCompanyStorageKey(STORAGE_KEYS.UNMET_DEMAND_REQUESTS, currentCompanyId)
    ) {
      handlers.setUnmetDemandRequests(parsed);
      return true;
    }
  } catch {}

  return false;
}
