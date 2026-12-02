/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Router as _Router, Request, Response } from 'express';
import { Router } from 'express';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { getDataDir } from './runtime-paths.ts';
import { validateServerTransactionsBatch } from '../lib/pos-calculations.ts';
import { normalizeCategorySearchText } from '../lib/inventory-rules.ts';
import type {
  ActiveUserSession,
  AppSettings,
  BranchRecord,
  CompanyProfile,
  Currency,
  Customer,
  ExchangeRateHistoryEntry,
  ExchangeRateItem,
  POSUser,
  Product,
  StockMovement,
  Transaction,
} from '../lib/types.ts';
import type { UnmetDemandRequestRecord } from '../analytics/analytics.types.ts';

const LAN_SYNC_FILE = path.resolve(getDataDir(), 'lan-sync-state.json');

export const LAN_SYNC_PLATFORMS = {
  ANDROID: 'android',
  WINDOWS: 'windows',
  WEB: 'web',
} as const;

export type LanSyncPlatform =
  (typeof LAN_SYNC_PLATFORMS)[keyof typeof LAN_SYNC_PLATFORMS];

function toLanSyncPlatform(value: unknown): LanSyncPlatform {
  if (value === LAN_SYNC_PLATFORMS.ANDROID || value === LAN_SYNC_PLATFORMS.WINDOWS) {
    return value;
  }
  return LAN_SYNC_PLATFORMS.WEB;
}

export type ScopedProduct = Partial<Product> & {
  id: string;
  companyId?: string;
  price?: number;
  updatedAt?: string;
};
export type ScopedTransaction = Partial<Transaction> & {
  id: string;
  companyId?: string;
  createdAt?: string;
  timestamp?: string;
};
export type ScopedCustomer = Partial<Customer> & {
  id: string;
  companyId?: string;
  totalDebt?: number;
};
export type ScopedStockMovement = Partial<StockMovement> & {
  id: string;
  companyId?: string;
  date?: string;
  timestamp?: string;
};
export type ScopedCurrency = Partial<Currency> & { code: string };

export interface ConnectedLanDevice {
  deviceId: string;
  deviceName: string;
  platform: LanSyncPlatform;
  companyId: string;
  ipAddress: string;
  connectedAt: string;
  lastSeenAt: string;
  userName?: string;
}

export interface LiveSyncEventLog {
  id: string;
  timestamp: string;
  deviceId: string;
  deviceName: string;
  platform: LanSyncPlatform;
  companyId: string;
  operationType: string;
  summaryAr: string;
  summaryEn: string;
  revision: number;
}

export interface CompanyLiveSyncSnapshot {
  companyProfile?: CompanyProfile;
  products?: ScopedProduct[];
  transactions?: ScopedTransaction[];
  customers?: ScopedCustomer[];
  stockMovements?: ScopedStockMovement[];
  unmetDemandRequests?: UnmetDemandRequestRecord[];
  currencies?: ScopedCurrency[];
  exchangeRates?: Record<string, number>;
  exchangeRateItems?: ExchangeRateItem[];
  exchangeRateHistory?: ExchangeRateHistoryEntry[];
  branches?: BranchRecord[];
  users?: POSUser[];
  activeSessions?: ActiveUserSession[];
  categories?: Record<string, unknown>[];
  deletedProductIds?: string[];
  deletedCustomerIds?: string[];
  deletedCategoryNames?: string[];
  revivedCategoryNames?: string[];
  settings?: Partial<AppSettings>;
}

export interface LanSyncIncomingPayload extends CompanyLiveSyncSnapshot {
  companyId?: string;
  deviceId?: string;
  deviceName?: string;
  replaceProductsCatalog?: boolean;
  snapshot?: CompanyLiveSyncSnapshot;
}

export interface CompanyLiveSyncState {
  companyId: string;
  revision: number;
  updatedAt: string;
  lastUpdatedByDeviceId: string;
  lastUpdatedByDeviceName: string;
  deletedProductIds: string[];
  deletedCustomerIds: string[];
  deletedCategoryNames?: string[];
  companyProfile?: CompanyProfile;
  products: ScopedProduct[];
  transactions: ScopedTransaction[];
  customers: ScopedCustomer[];
  stockMovements: ScopedStockMovement[];
  unmetDemandRequests: UnmetDemandRequestRecord[];
  currencies: ScopedCurrency[];
  exchangeRates: Record<string, number>;
  exchangeRateItems: ExchangeRateItem[];
  exchangeRateHistory: ExchangeRateHistoryEntry[];
  branches: BranchRecord[];
  users: POSUser[];
  activeSessions: ActiveUserSession[];
  categories: Record<string, unknown>[];
  settings?: Partial<AppSettings>;
  snapshot?: CompanyLiveSyncSnapshot;
}

interface PersistedLanSyncStore {
  companies: Record<string, CompanyLiveSyncState>;
  recentEvents: LiveSyncEventLog[];
}

interface SseClientConnection {
  clientId: string;
  deviceId: string;
  deviceName: string;
  platform: 'android' | 'windows' | 'web';
  companyId: string;
  ipAddress: string;
  connectedAt: string;
  lastSeenAt: string;
  userName?: string;
  res: Response;
}

const activeSseClients = new Map<string, SseClientConnection>();
const heartbeatRegistry = new Map<string, ConnectedLanDevice>();

function loadPersistedStore(): PersistedLanSyncStore {
  try {
    if (fs.existsSync(LAN_SYNC_FILE)) {
      const raw = fs.readFileSync(LAN_SYNC_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          companies: parsed.companies || {},
          recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents : [],
        };
      }
    }
  } catch (err) {
    console.warn('Could not read lan-sync-state.json:', err);
  }
  return { companies: {}, recentEvents: [] };
}

let memoryStore: PersistedLanSyncStore = loadPersistedStore();

function savePersistedStore() {
  try {
    const dir = path.dirname(LAN_SYNC_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LAN_SYNC_FILE, JSON.stringify(memoryStore), 'utf-8');
  } catch (err) {
    console.warn('Could not write lan-sync-state.json:', err);
  }
}

const INTERFACE_PRIORITY = {
  WIFI: 0,
  ETHERNET: 1,
  OTHER: 2,
} as const;

const VIRTUAL_OR_VPN_INTERFACE_MARKERS = [
  'docker',
  'veth',
  'vbox',
  'virtualbox',
  'vmware',
  'wsl',
  'hyper-v',
  'vethernet',
  'loopback',
  'proton',
  'wireguard',
  'wintun',
  'openvpn',
  'nordlynx',
  'tailscale',
  'zerotier',
  'vpn',
  'tun',
  'tap',
] as const;

export interface NetworkInterfaceCandidate {
  address: string;
  family: string | number;
  internal: boolean;
}

export type NetworkInterfaceMap = Record<
  string,
  NetworkInterfaceCandidate[] | undefined
>;

export interface LanAddressEntry {
  ip: string;
  interfaceName: string;
  url: string;
  isHotspotOrWifiLikely: boolean;
}

export interface RankedLanAddresses {
  addresses: LanAddressEntry[];
  primaryUrl: string;
}

export interface LanAddressInfo {
  hostname: string;
  port: number;
  addresses: LanAddressEntry[];
  primaryUrl: string;
}

function isVirtualOrVpnInterface(interfaceName: string): boolean {
  const lowerName = interfaceName.toLowerCase();
  return VIRTUAL_OR_VPN_INTERFACE_MARKERS.some((marker) =>
    lowerName.includes(marker)
  );
}

function isLinkLocalIPv4(address: string): boolean {
  return address.startsWith('169.254.');
}

function isPrivateIPv4(address: string): boolean {
  if (address.startsWith('10.') || address.startsWith('192.168.')) {
    return true;
  }
  if (address.startsWith('172.')) {
    const secondOctet = Number(address.split('.')[1]);
    return secondOctet >= 16 && secondOctet <= 31;
  }
  return false;
}

function interfacePriority(interfaceName: string): number {
  const lowerName = interfaceName.toLowerCase();
  if (
    lowerName.includes('wi-fi') ||
    lowerName.includes('wifi') ||
    lowerName.includes('wlan')
  ) {
    return INTERFACE_PRIORITY.WIFI;
  }
  if (lowerName.includes('ethernet') || lowerName.startsWith('eth')) {
    return INTERFACE_PRIORITY.ETHERNET;
  }
  return INTERFACE_PRIORITY.OTHER;
}

function toLanAddressEntry(
  interfaceName: string,
  net: NetworkInterfaceCandidate,
  port: number
): LanAddressEntry | null {
  const family = String(net.family);
  if (family !== 'IPv4' && family !== '4') return null;
  if (net.internal) return null;
  if (isVirtualOrVpnInterface(interfaceName)) return null;
  if (isLinkLocalIPv4(net.address)) return null;

  return {
    ip: net.address,
    interfaceName,
    url: `http://${net.address}:${port}`,
    isHotspotOrWifiLikely:
      interfacePriority(interfaceName) <= INTERFACE_PRIORITY.ETHERNET ||
      isPrivateIPv4(net.address),
  };
}

/**
 * Picks pairing candidates from non-virtual IPv4 interfaces.
 *
 * Virtual adapters (VMware, VirtualBox, Docker, WSL, Hyper-V) and VPN tunnels
 * (ProtonVPN, WireGuard, OpenVPN, Tailscale...) are excluded because a phone on
 * the shop Wi-Fi cannot reach them. Physical Wi-Fi is preferred over Ethernet,
 * so the copyable URL and Code-128 barcode point at a reachable address.
 */
export function rankLanAddresses(
  interfaces: NetworkInterfaceMap,
  port: number = 3000
): RankedLanAddresses {
  const addresses: LanAddressEntry[] = [];

  for (const [interfaceName, netList] of Object.entries(interfaces)) {
    if (!netList) continue;
    for (const net of netList) {
      const entry = toLanAddressEntry(interfaceName, net, port);
      if (entry) addresses.push(entry);
    }
  }

  addresses.sort((a, b) => {
    const priorityDiff =
      interfacePriority(a.interfaceName) - interfacePriority(b.interfaceName);
    if (priorityDiff !== 0) return priorityDiff;

    const aPrivate = isPrivateIPv4(a.ip) ? 1 : 0;
    const bPrivate = isPrivateIPv4(b.ip) ? 1 : 0;
    if (aPrivate !== bPrivate) return bPrivate - aPrivate;

    if (a.isHotspotOrWifiLikely !== b.isHotspotOrWifiLikely) {
      return a.isHotspotOrWifiLikely ? -1 : 1;
    }
    return a.ip.localeCompare(b.ip);
  });

  return {
    addresses,
    primaryUrl: addresses[0]?.url || `http://192.168.1.100:${port}`,
  };
}

export function detectLocalLanAddresses(port: number = 3000): LanAddressInfo {
  const ranked = rankLanAddresses(os.networkInterfaces(), port);
  return {
    hostname: os.hostname(),
    port,
    addresses: ranked.addresses,
    primaryUrl: ranked.primaryUrl,
  };
}

function getRecordTimestampMs(item: object | undefined): number {
  if (!item || typeof item !== 'object') return 0;
  const record = item as Record<string, unknown>;
  const raw =
    record.updatedAt ||
    record.fulfilledAt ||
    record.priceUpdatedAt ||
    record.timestamp ||
    record.createdAt;
  if (!raw) return 0;
  const parsed = Date.parse(String(raw));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function mergeRecordsById<T extends object>(
  existingList: T[] = [],
  incomingList: T[] = [],
  keyField: string = 'id',
  deletedIdsSet?: Set<string>
): T[] {
  const map = new Map<string, T>();
  for (const item of existingList) {
    const id = String((item as Record<string, unknown>)?.[keyField] || '');
    if (id && (!deletedIdsSet || !deletedIdsSet.has(id))) {
      map.set(id, item);
    }
  }
  for (const item of incomingList) {
    const id = String((item as Record<string, unknown>)?.[keyField] || '');
    if (id && (!deletedIdsSet || !deletedIdsSet.has(id))) {
      const prev = map.get(id);
      if (!prev) {
        map.set(id, item);
      } else {
        const prevTs = getRecordTimestampMs(prev);
        const incTs = getRecordTimestampMs(item);
        if (prevTs > 0 && incTs > 0 && incTs < prevTs) {
          // Existing record is newer than incoming stale record
          map.set(id, { ...item, ...prev });
        } else {
          map.set(id, { ...prev, ...item });
        }
      }
    }
  }
  return Array.from(map.values());
}

function normalizeCategoryNameKey(value: unknown): string {
  return normalizeCategorySearchText(String(value ?? ''));
}

function getCategoryName(item: Record<string, unknown> | undefined): string {
  if (!item || typeof item !== 'object') return '';
  return String(item.name || item.nameAr || item.id || '').trim();
}

function isCategoryForCompany(
  item: Record<string, unknown> | undefined,
  companyId: string
): boolean {
  if (!item || typeof item !== 'object') return false;
  const ownerCompanyId = typeof item.companyId === 'string' ? item.companyId.trim() : '';
  return !ownerCompanyId || ownerCompanyId === companyId;
}

export function mergeCompanyLiveSnapshot(
  current: CompanyLiveSyncState | undefined,
  incomingRaw: LanSyncIncomingPayload,
  deviceMeta?: {
    deviceId?: string;
    deviceName?: string;
    companyId?: string;
  }
): CompanyLiveSyncState {
  const nowIso = new Date().toISOString();
  const nextRevision = (current?.revision || 0) + 1;

  const incSnap: LanSyncIncomingPayload | NonNullable<LanSyncIncomingPayload['snapshot']> =
    incomingRaw?.snapshot && typeof incomingRaw.snapshot === 'object'
      ? incomingRaw.snapshot
      : incomingRaw || {};

  const prevSnap =
    current?.snapshot && typeof current.snapshot === 'object'
      ? { ...current, ...current.snapshot }
      : current || ({} as Partial<CompanyLiveSyncState>);

  const resolvedCompanyId =
    deviceMeta?.companyId ||
    incomingRaw?.companyId ||
    current?.companyId ||
    'comp-clean-store';

  const incomingDeletedProdIds: string[] = Array.isArray(incomingRaw?.deletedProductIds)
    ? incomingRaw.deletedProductIds
    : Array.isArray(incSnap?.deletedProductIds)
    ? incSnap.deletedProductIds
    : [];

  const incomingDeletedCustIds: string[] = Array.isArray(incomingRaw?.deletedCustomerIds)
    ? incomingRaw.deletedCustomerIds
    : Array.isArray(incSnap?.deletedCustomerIds)
    ? incSnap.deletedCustomerIds
    : [];

  const deletedProductIds = Array.from(
    new Set([...(current?.deletedProductIds || []), ...incomingDeletedProdIds])
  ).slice(-500);

  const deletedCustomerIds = Array.from(
    new Set([...(current?.deletedCustomerIds || []), ...incomingDeletedCustIds])
  ).slice(-500);

  const deletedProdSet = new Set(deletedProductIds);
  const deletedCustSet = new Set(deletedCustomerIds);

  const incomingDeletedCatNames: string[] = Array.isArray(incomingRaw?.deletedCategoryNames)
    ? incomingRaw.deletedCategoryNames
    : Array.isArray(incSnap?.deletedCategoryNames)
    ? incSnap.deletedCategoryNames
    : [];

  const incomingRevivedCatNames: string[] = Array.isArray(incomingRaw?.revivedCategoryNames)
    ? incomingRaw.revivedCategoryNames
    : Array.isArray(incSnap?.revivedCategoryNames)
    ? incSnap.revivedCategoryNames
    : [];

  // Category tombstones are unioned so a stale peer cannot resurrect a category
  // the user already deleted. Only an explicit revive removes a tombstone.
  const deletedCategoryNameMap = new Map<string, string>();
  for (const name of current?.deletedCategoryNames || []) {
    const key = normalizeCategoryNameKey(name);
    if (key && !deletedCategoryNameMap.has(key)) deletedCategoryNameMap.set(key, String(name).trim());
  }
  for (const name of incomingDeletedCatNames) {
    const key = normalizeCategoryNameKey(name);
    if (key && !deletedCategoryNameMap.has(key)) deletedCategoryNameMap.set(key, String(name).trim());
  }
  for (const name of incomingRevivedCatNames) {
    const key = normalizeCategoryNameKey(name);
    if (key) deletedCategoryNameMap.delete(key);
  }
  const deletedCategoryNames = Array.from(deletedCategoryNameMap.values()).slice(-500);
  const deletedCategoryKeySet = new Set(deletedCategoryNameMap.keys());

  const mergedProducts = Array.isArray(incSnap.products)
    ? incomingRaw?.replaceProductsCatalog
      ? incSnap.products.filter((p) => p?.id && !deletedProdSet.has(p.id))
      : mergeRecordsById(prevSnap.products || [], incSnap.products, 'id', deletedProdSet)
    : (prevSnap.products || []).filter((p) => p?.id && !deletedProdSet.has(p.id));

  const rawMergedTransactions = Array.isArray(incSnap.transactions)
    ? mergeRecordsById(prevSnap.transactions || [], incSnap.transactions, 'id')
    : prevSnap.transactions || [];

  // Ensure voided status or higher debt settlement payments are never regressed by an older snapshot
  const prevTxMap = new Map<string, ScopedTransaction>();
  for (const t of prevSnap.transactions || []) {
    if (t?.id) prevTxMap.set(t.id, t);
  }
  const mergedTransactions: ScopedTransaction[] = rawMergedTransactions.map((tx) => {
    const oldTx = prevTxMap.get(tx.id);
    if (!oldTx) return { ...tx, syncStatus: 'synced' };
    const isVoided = oldTx.status === 'voided' || tx.status === 'voided';
    const oldPaid = Number(oldTx.amountPaid || 0);
    const newPaid = Number(tx.amountPaid || 0);
    const bestTx = newPaid >= oldPaid ? { ...oldTx, ...tx } : { ...tx, ...oldTx };
    return {
      ...bestTx,
      status: isVoided ? 'voided' : bestTx.status,
      syncStatus: 'synced',
    };
  });

  mergedTransactions.sort(
    (a, b) =>
      new Date(b.timestamp || b.createdAt || 0).getTime() -
      new Date(a.timestamp || a.createdAt || 0).getTime()
  );

  const mergedCustomers = Array.isArray(incSnap.customers)
    ? mergeRecordsById(prevSnap.customers || [], incSnap.customers, 'id', deletedCustSet)
    : (prevSnap.customers || []).filter((c) => c?.id && !deletedCustSet.has(c.id));

  const mergedMovements = Array.isArray(incSnap.stockMovements)
    ? mergeRecordsById(prevSnap.stockMovements || [], incSnap.stockMovements, 'id')
    : prevSnap.stockMovements || [];

  mergedMovements.sort(
    (a, b) =>
      new Date(b.timestamp || b.date || 0).getTime() -
      new Date(a.timestamp || a.date || 0).getTime()
  );

  const mergedDemand = Array.isArray(incSnap.unmetDemandRequests)
    ? mergeRecordsById(prevSnap.unmetDemandRequests || [], incSnap.unmetDemandRequests, 'id')
    : prevSnap.unmetDemandRequests || [];

  const mergedCurrencies = Array.isArray(incSnap.currencies)
    ? mergeRecordsById(prevSnap.currencies || [], incSnap.currencies, 'code')
    : prevSnap.currencies || [];

  const mergedExchangeRates = {
    ...(prevSnap.exchangeRates || {}),
    ...(incSnap.exchangeRates || {}),
  };

  const mergedExchangeRateItems = Array.isArray(incSnap.exchangeRateItems)
    ? mergeRecordsById(prevSnap.exchangeRateItems || [], incSnap.exchangeRateItems, 'id')
    : prevSnap.exchangeRateItems || [];

  const mergedExchangeRateHistory = Array.isArray(incSnap.exchangeRateHistory)
    ? mergeRecordsById(prevSnap.exchangeRateHistory || [], incSnap.exchangeRateHistory, 'id')
    : prevSnap.exchangeRateHistory || [];

  const mergedBranches = Array.isArray(incSnap.branches)
    ? mergeRecordsById(prevSnap.branches || [], incSnap.branches, 'id')
    : prevSnap.branches || [];

  const mergedUsers = Array.isArray(incSnap.users)
    ? mergeRecordsById(prevSnap.users || [], incSnap.users, 'id')
    : prevSnap.users || [];

  const mergedSessions = Array.isArray(incSnap.activeSessions)
    ? mergeRecordsById(prevSnap.activeSessions || [], incSnap.activeSessions, 'sessionId')
    : prevSnap.activeSessions || [];

  const categoryCandidates: Record<string, unknown>[] = [
    ...(Array.isArray(prevSnap.categories) ? prevSnap.categories : []),
    ...(Array.isArray(incSnap.categories) ? incSnap.categories : []),
  ];
  const mergedCategoryMap = new Map<string, Record<string, unknown>>();
  for (const category of categoryCandidates) {
    if (!isCategoryForCompany(category, resolvedCompanyId)) continue;
    const key = normalizeCategoryNameKey(getCategoryName(category));
    if (!key || deletedCategoryKeySet.has(key)) continue;
    mergedCategoryMap.set(key, category);
  }
  const mergedCategories = Array.from(mergedCategoryMap.values());

  const mergedSettings = incSnap.settings
    ? { ...(prevSnap.settings || {}), ...incSnap.settings }
    : prevSnap.settings;

  const resolvedDeviceId =
    deviceMeta?.deviceId || incomingRaw?.deviceId || current?.lastUpdatedByDeviceId || 'dev-peer';
  const resolvedDeviceName =
    deviceMeta?.deviceName || incomingRaw?.deviceName || current?.lastUpdatedByDeviceName || 'POS Device';

  const coreSnapshot = {
    companyProfile: incSnap.companyProfile || prevSnap.companyProfile,
    products: mergedProducts,
    transactions: mergedTransactions,
    customers: mergedCustomers,
    stockMovements: mergedMovements,
    unmetDemandRequests: mergedDemand,
    currencies: mergedCurrencies,
    exchangeRates: mergedExchangeRates,
    exchangeRateItems: mergedExchangeRateItems,
    exchangeRateHistory: mergedExchangeRateHistory,
    branches: mergedBranches,
    users: mergedUsers,
    activeSessions: mergedSessions,
    categories: mergedCategories,
    settings: mergedSettings,
  };

  return {
    companyId: resolvedCompanyId,
    revision: nextRevision,
    updatedAt: nowIso,
    lastUpdatedByDeviceId: resolvedDeviceId,
    lastUpdatedByDeviceName: resolvedDeviceName,
    deletedProductIds: Array.from(deletedProdSet),
    deletedCustomerIds: Array.from(deletedCustSet),
    deletedCategoryNames,
    ...coreSnapshot,
    snapshot: coreSnapshot,
  };
}

function getConnectedDevicesList(companyId?: string): ConnectedLanDevice[] {
  const now = Date.now();
  const deviceMap = new Map<string, ConnectedLanDevice>();

  // 1. Active SSE streams
  for (const client of activeSseClients.values()) {
    if (!companyId || !client.companyId || client.companyId === companyId) {
      deviceMap.set(client.deviceId, {
        deviceId: client.deviceId,
        deviceName: client.deviceName,
        platform: client.platform,
        companyId: client.companyId,
        ipAddress: client.ipAddress,
        connectedAt: client.connectedAt,
        lastSeenAt: client.lastSeenAt,
        userName: client.userName,
      });
    }
  }

  // 2. Recent HTTP heartbeat/push clients (within last 45 seconds)
  for (const [devId, dev] of heartbeatRegistry.entries()) {
    if (now - new Date(dev.lastSeenAt).getTime() > 45000) {
      heartbeatRegistry.delete(devId);
      continue;
    }
    if (!companyId || !dev.companyId || dev.companyId === companyId) {
      if (!deviceMap.has(devId)) {
        deviceMap.set(devId, dev);
      }
    }
  }

  return Array.from(deviceMap.values());
}

function broadcastSseEvent(
  eventType: string,
  payload: Record<string, unknown>,
  targetCompanyId?: string
) {
  const enrichedPayload = { type: eventType, ...payload };
  const serialized = `data: ${JSON.stringify(enrichedPayload)}\n\n`;
  for (const [clientId, client] of activeSseClients.entries()) {
    if (
      targetCompanyId &&
      client.companyId &&
      client.companyId !== targetCompanyId
    ) {
      continue;
    }
    try {
      client.res.write(serialized);
    } catch {
      activeSseClients.delete(clientId);
    }
  }
}

export const lanSyncRouter = Router();

// 1. GET /api/lan-sync/info — Returns local Wi-Fi IPs, hostname, connected devices, and recent events
lanSyncRouter.get('/info', (req: Request, res: Response) => {
  const port = parseInt(process.env.PORT || '3000', 10);
  const companyId = String(req.query.companyId || req.headers['x-company-id'] || '').trim();
  const deviceId = String(req.query.deviceId || req.headers['x-device-id'] || '').trim();
  const deviceName = String(req.query.deviceName || '').trim();
  const platform = toLanSyncPlatform(req.query.platform);

  if (deviceId) {
    const nowIso = new Date().toISOString();
    const existing = heartbeatRegistry.get(deviceId);
    heartbeatRegistry.set(deviceId, {
      deviceId,
      deviceName: deviceName || existing?.deviceName || 'POS Terminal',
      platform,
      companyId: companyId || existing?.companyId || 'comp-clean-store',
      ipAddress: String(req.ip || req.socket.remoteAddress || '').replace('::ffff:', ''),
      connectedAt: existing?.connectedAt || nowIso,
      lastSeenAt: nowIso,
    });
  }

  const netInfo = detectLocalLanAddresses(port);
  const companyState = companyId ? memoryStore.companies[companyId] : undefined;

  res.json({
    ok: true,
    serverTime: new Date().toISOString(),
    ...netInfo,
    revision: companyState?.revision || 0,
    connectedDevices: getConnectedDevicesList(companyId || undefined),
    recentEvents: memoryStore.recentEvents
      .filter((e) => !companyId || e.companyId === companyId)
      .slice(0, 20),
  });
});

// 2. GET /api/lan-sync/stream — Real-Time Server-Sent Events (SSE) stream for instant bidirectional updates
lanSyncRouter.get('/stream', (req: Request, res: Response) => {
  const companyId = String(req.query.companyId || 'comp-clean-store').trim();
  const deviceId = String(req.query.deviceId || `dev-${Date.now().toString(36)}`).trim();
  const deviceName = String(req.query.deviceName || 'POS Device').trim();
  const platform = (String(req.query.platform || 'web') as 'android' | 'windows' | 'web');
  const userName = String(req.query.userName || '').trim() || undefined;
  const ipAddress = String(req.ip || req.socket.remoteAddress || '').replace('::ffff:', '');
  const nowIso = new Date().toISOString();

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders?.();

  const clientId = `${deviceId}-${Date.now().toString(36)}`;
  const connection: SseClientConnection = {
    clientId,
    deviceId,
    deviceName,
    platform,
    companyId,
    ipAddress,
    connectedAt: nowIso,
    lastSeenAt: nowIso,
    userName,
    res,
  };

  activeSseClients.set(clientId, connection);
  heartbeatRegistry.set(deviceId, {
    deviceId,
    deviceName,
    platform,
    companyId,
    ipAddress,
    connectedAt: nowIso,
    lastSeenAt: nowIso,
    userName,
  });

  // Send immediate init payload with current authoritative company state + connected devices
  const currentCompanyState = memoryStore.companies[companyId] || null;
  const initPayload = {
    type: 'init',
    companyId,
    revision: currentCompanyState?.revision || 0,
    state: currentCompanyState,
    connectedDevices: getConnectedDevicesList(companyId),
    recentEvents: memoryStore.recentEvents
      .filter((e) => e.companyId === companyId)
      .slice(0, 20),
  };
  res.write(`data: ${JSON.stringify(initPayload)}\n\n`);

  // Notify all peers of updated presence
  broadcastSseEvent(
    'presence',
    {
      companyId,
      connectedDevices: getConnectedDevicesList(companyId),
    },
    companyId
  );

  // Keep-alive ping every 15 seconds so Wi-Fi routers never drop the connection
  const keepAliveTimer = setInterval(() => {
    try {
      connection.lastSeenAt = new Date().toISOString();
      res.write(`event: ping\ndata: {"ts":"${connection.lastSeenAt}"}\n\n`);
    } catch {
      clearInterval(keepAliveTimer);
      activeSseClients.delete(clientId);
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(keepAliveTimer);
    activeSseClients.delete(clientId);
    broadcastSseEvent(
      'presence',
      {
        companyId,
        connectedDevices: getConnectedDevicesList(companyId),
      },
      companyId
    );
  });
});

// 3. GET /api/lan-sync/state — Pull full company state on reconnect or polling fallback
lanSyncRouter.get('/state', (req: Request, res: Response) => {
  const companyId = String(
    req.query.companyId || req.headers['x-company-id'] || 'comp-clean-store'
  ).trim();
  const sinceRevision = Number(req.query.sinceRevision || 0);
  const deviceId = String(req.query.deviceId || req.headers['x-device-id'] || '').trim();
  const deviceName = String(req.query.deviceName || '').trim();
  const platform = (String(req.query.platform || 'web') as 'android' | 'windows' | 'web');

  if (deviceId) {
    const nowIso = new Date().toISOString();
    const prev = heartbeatRegistry.get(deviceId);
    heartbeatRegistry.set(deviceId, {
      deviceId,
      deviceName: deviceName || prev?.deviceName || 'POS Device',
      platform,
      companyId,
      ipAddress: String(req.ip || req.socket.remoteAddress || '').replace('::ffff:', ''),
      connectedAt: prev?.connectedAt || nowIso,
      lastSeenAt: nowIso,
    });
  }

  const companyState = memoryStore.companies[companyId] || null;
  const hasNewerRevision = Boolean(companyState && companyState.revision > sinceRevision);

  res.json({
    ok: true,
    companyId,
    revision: companyState?.revision || 0,
    hasNewerRevision,
    hasUpdates: hasNewerRevision,
    state: hasNewerRevision ? companyState : null,
    connectedDevices: getConnectedDevicesList(companyId),
    recentEvents: memoryStore.recentEvents
      .filter((e) => e.companyId === companyId)
      .slice(0, 20),
  });
});

// 4. POST /api/lan-sync/push — Push live state changes from Windows or Android and broadcast to all peers immediately
lanSyncRouter.post('/push', (req: Request, res: Response) => {
  try {
    const {
      companyId: rawCompanyId,
      deviceId: rawDeviceId,
      deviceName: rawDeviceName,
      platform: rawPlatform,
      userName,
      operationType = 'STATE_SYNC',
      summaryAr = 'تحديث فوري للبيانات',
      summaryEn = 'Live data update',
      replaceProductsCatalog = false,
      deletedProductIds = [],
      deletedCustomerIds = [],
      snapshot,
    } = req.body || {};

    const companyId = String(
      rawCompanyId || req.headers['x-company-id'] || 'comp-clean-store'
    ).trim();
    const deviceId = String(
      rawDeviceId || req.headers['x-device-id'] || `dev-${Date.now().toString(36)}`
    ).trim();
    const deviceName = String(rawDeviceName || 'POS Device').trim();
    const platform = (rawPlatform || 'web') as 'android' | 'windows' | 'web';
    const ipAddress = String(req.ip || req.socket.remoteAddress || '').replace('::ffff:', '');
    const nowIso = new Date().toISOString();

    if (!snapshot || typeof snapshot !== 'object') {
      return res.status(400).json({ ok: false, error: 'Missing snapshot payload' });
    }

    if (Array.isArray(snapshot.transactions)) {
      const txCheck = validateServerTransactionsBatch(snapshot.transactions);
      if (!txCheck.valid) {
        return res.status(400).json({
          ok: false,
          errorCode: txCheck.errorCode || 'BANK_TRANSFER_REFERENCE_REQUIRED',
          error: txCheck.error,
          errorAr: txCheck.errorAr,
          invalidTransactionId: txCheck.invalidTransactionId,
        });
      }
    }

    const prevDevice = heartbeatRegistry.get(deviceId);
    heartbeatRegistry.set(deviceId, {
      deviceId,
      deviceName,
      platform,
      companyId,
      ipAddress,
      connectedAt: prevDevice?.connectedAt || nowIso,
      lastSeenAt: nowIso,
      userName,
    });

    const mergedState = mergeCompanyLiveSnapshot(memoryStore.companies[companyId], {
      companyId,
      deviceId,
      deviceName,
      replaceProductsCatalog,
      deletedProductIds,
      deletedCustomerIds,
      snapshot,
    });

    memoryStore.companies[companyId] = mergedState;

    const eventEntry: LiveSyncEventLog = {
      id: `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowIso,
      deviceId,
      deviceName,
      platform,
      companyId,
      operationType,
      summaryAr,
      summaryEn,
      revision: mergedState.revision,
    };

    memoryStore.recentEvents = [
      eventEntry,
      ...memoryStore.recentEvents.filter((e) => e.id !== eventEntry.id),
    ].slice(0, 40);

    savePersistedStore();

    const connectedDevices = getConnectedDevicesList(companyId);

    // Broadcast immediately to all connected SSE clients (Windows & Android)
    broadcastSseEvent(
      'sync_update',
      {
        companyId,
        revision: mergedState.revision,
        sourceDeviceId: deviceId,
        sourceDeviceName: deviceName,
        sourcePlatform: platform,
        event: eventEntry,
        state: mergedState,
        connectedDevices,
      },
      companyId
    );

    res.json({
      ok: true,
      companyId,
      revision: mergedState.revision,
      state: mergedState,
      event: eventEntry,
      connectedDevices,
    });
  } catch (err: unknown) {
    res.status(500).json({
      ok: false,
      error:
        err instanceof Error && err.message
          ? err.message
          : 'Failed to process live LAN sync push',
    });
  }
});
