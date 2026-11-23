/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { sql, relations } from 'drizzle-orm';
import {
  pgTable,
  text,
  timestamp,
  integer,
  numeric,
  boolean,
  jsonb,
  serial,
  index,
  uniqueIndex,
  check,
  unique,
} from 'drizzle-orm/pg-core';
import type { ProductCustomFields } from '../lib/types';

/** QBPOS document statuses (SaleDocType / receiving / time-card lifecycles). */
export const QBPOS_DOCUMENT_STATUS = {
  open: 'open',
  ordered: 'ordered',
  committed: 'committed',
  received: 'received',
  held: 'held',
  active: 'active',
  completed: 'completed',
  cancelled: 'cancelled',
} as const;
export type QbposDocumentStatus = (typeof QBPOS_DOCUMENT_STATUS)[keyof typeof QBPOS_DOCUMENT_STATUS];

export interface CustomFieldValidationRules {
  min?: number;
  max?: number;
  pattern?: string;
  [key: string]: unknown;
}

// 0. Companies / Tenants (Phase 11 Additive Table)
export const companies = pgTable(
  'companies',
  {
    id: text('id').primaryKey(), // e.g. 'comp-default', 'comp-demo-practice', or UUID
    code: text('code').notNull().unique(),
    legalName: text('legal_name').notNull(),
    displayName: text('display_name').notNull(),
    displayNameAr: text('display_name_ar'),
    businessType: text('business_type').default('retail').notNull(),
    logoUrl: text('logo_url'),
    country: text('country').default('Sudan').notNull(),
    city: text('city'),
    address: text('address'),
    addressAr: text('address_ar'),
    phone: text('phone'),
    email: text('email'),
    taxNumber: text('tax_number'),
    defaultLanguage: text('default_language').default('ar').notNull(),
    defaultTimezone: text('default_timezone').default('Africa/Khartoum').notNull(),
    baseCurrency: text('base_currency').default('SDG').notNull(),
    currencyDisplayFormat: text('currency_display_format').default('symbol_amount').notNull(),
    fiscalYearStartMonth: integer('fiscal_year_start_month').default(1).notNull(),
    rateUpdatePolicy: text('rate_update_policy').default('admin_or_manager').notNull(),
    isDemo: boolean('is_demo').default(false).notNull(),
    setupCompleted: boolean('setup_completed').default(true).notNull(),
    ownerUserId: text('owner_user_id'),
    idempotencyKey: text('idempotency_key'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('companies_code_idx').on(table.code),
    index('companies_demo_idx').on(table.isDemo),
  ]
);

// 0b. Authenticated Sessions (Phase 11 Additive Table)
export const authSessions = pgTable(
  'auth_sessions',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: text('user_id').notNull(),
    companyId: text('company_id').default('comp-default').notNull(),
    workspaceMode: text('workspace_mode').default('PRODUCTION').notNull(), // 'PRODUCTION' | 'PRACTICE'
    activeBranchId: text('active_branch_id'),
    terminalName: text('terminal_name'),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    isRevoked: boolean('is_revoked').default(false).notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    lastActiveAt: timestamp('last_active_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('auth_sessions_token_hash_idx').on(table.tokenHash),
    index('auth_sessions_user_idx').on(table.userId),
    index('auth_sessions_company_idx').on(table.companyId),
  ]
);

// 1. Branches & Stores
export const branches = pgTable('branches', {
  id: text('id').primaryKey(),
  companyId: text('company_id').default('comp-default').notNull(),
  name: text('name').notNull(),
  nameAr: text('name_ar'),
  code: text('code').notNull().unique(),
  city: text('city'),
  address: text('address'),
  phone: text('phone'),
  managerUserId: text('manager_user_id'),
  // QBPOS StoreInfo / StoresPrefs fields.
  storeCode: text('store_code'),
  storeNumber: text('store_number'),
  heading1: text('heading_1'),
  heading2: text('heading_2'),
  heading3: text('heading_3'),
  heading4: text('heading_4'),
  heading5: text('heading_5'),
  heading6: text('heading_6'),
  isHeadquarters: boolean('is_headquarters').default(false).notNull(),
  isMain: boolean('is_main').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Roles & Permissions (RBAC)
export const roles = pgTable('roles', {
  id: text('id').primaryKey(), // 'COMPANY_OWNER', 'admin', 'manager', 'cashier', etc.
  companyId: text('company_id').default('comp-default').notNull(),
  code: text('code'),
  name: text('name').notNull(),
  nameAr: text('name_ar'),
  description: text('description'),
  descriptionAr: text('description_ar'),
  isSystem: boolean('is_system').default(false).notNull(),
  permissions: jsonb('permissions').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. System Users & Cashiers
export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    username: text('username').notNull().unique(),
    name: text('name').notNull(),
    nameAr: text('name_ar'),
    email: text('email'),
    firebaseUid: text('firebase_uid'),
    emailVerified: boolean('email_verified').default(false).notNull(),
    phone: text('phone'),
    roleId: text('role_id').references(() => roles.id).notNull(),
    branchId: text('branch_id').references(() => branches.id),
    assignedBranchIds: jsonb('assigned_branch_ids').$type<string[]>().default([]).notNull(),
    customPermissions: jsonb('custom_permissions').$type<string[]>().default([]).notNull(),
    pinCode: text('pin_code'),
    pinHash: text('pin_hash'),
    pinSalt: text('pin_salt'),
    passwordHash: text('password_hash'),
    passwordSalt: text('password_salt'),
    mustChangePassword: boolean('must_change_password').default(false).notNull(),
    tourProgressJson: jsonb('tour_progress_json').$type<Record<string, unknown>>().default({}),
    // QBPOS Employee fields (entity map: users / partial).
    employeeCode: text('employee_code'),
    commissionEligible: boolean('commission_eligible').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    lastLoginAt: timestamp('last_login_at'),
    deactivatedAt: timestamp('deactivated_at'),
    deactivatedBy: text('deactivated_by'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('users_company_idx').on(table.companyId),
    index('users_branch_idx').on(table.branchId),
    index('users_email_idx').on(table.email),
    uniqueIndex('users_firebase_uid_idx').on(table.firebaseUid),
  ]
);

// 4. Categories
export const categories = pgTable(
  'categories',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    name: text('name').notNull(),
    nameAr: text('name_ar'),
    slug: text('slug').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('categories_company_idx').on(table.companyId)]
);

// 5. Products & Barcodes
export const products = pgTable(
  'products',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    name: text('name').notNull(),
    nameAr: text('name_ar'),
    sku: text('sku').notNull().unique(),
    barcode: text('barcode').unique(),
    categoryId: text('category_id').references(() => categories.id),
    categoryName: text('category_name').default('General').notNull(),
    categoryNameAr: text('category_name_ar'),
    costPrice: numeric('cost_price', { precision: 12, scale: 2 }).notNull().default('0.00'),
    sellingPrice: numeric('selling_price', { precision: 12, scale: 2 }).notNull().default('0.00'),
    stock: integer('stock').notNull().default(0),
    minStockAlert: integer('min_stock_alert').notNull().default(5),
    // QBPOS InventoryItem fields (entity map: products / partial).
    taxCode: text('tax_code'),
    taxPercent: numeric('tax_percent', { precision: 5, scale: 2 }).default('0.00'),
    msrp: numeric('msrp', { precision: 12, scale: 2 }),
    priceLevel1: numeric('price_level_1', { precision: 12, scale: 2 }),
    priceLevel2: numeric('price_level_2', { precision: 12, scale: 2 }),
    priceLevel3: numeric('price_level_3', { precision: 12, scale: 2 }),
    priceLevel4: numeric('price_level_4', { precision: 12, scale: 2 }),
    alu: text('alu'),
    attribute: text('attribute'),
    size: text('size'),
    manufacturer: text('manufacturer'),
    serialTracking: boolean('serial_tracking').default(false).notNull(),
    commissionEligible: boolean('commission_eligible').default(false).notNull(),
    rewardsEligible: boolean('rewards_eligible').default(false).notNull(),
    reorderPoint: integer('reorder_point').default(0).notNull(),
    onOrderQty: integer('on_order_qty').default(0).notNull(),
    heldQty: integer('held_qty').default(0).notNull(),
    availableQty: integer('available_qty').default(0).notNull(),
    marginPercent: numeric('margin_percent', { precision: 7, scale: 3 }),
    markupPercent: numeric('markup_percent', { precision: 7, scale: 3 }),
    lastReceivedDate: timestamp('last_received_date'),
    lastSaleDate: timestamp('last_sale_date'),
    unorderable: boolean('unorderable').default(false).notNull(),
    emoji: text('emoji').default('📦'),
    colorHex: text('color_hex').default('#d97706'),
    baseUomId: text('base_uom_id'),
    defaultSellingUomId: text('default_selling_uom_id'),
    imageUrl: text('image_url'),
    customFields: jsonb('custom_fields').$type<ProductCustomFields>().default({}),
    catalogLifecycleStatus: text('catalog_lifecycle_status').default('ACTIVE').notNull(), // 'ACTIVE' | 'TEMPORARILY_PAUSED' | 'DISCONTINUED'
    discontinuedAt: timestamp('discontinued_at'),
    discontinuedReason: text('discontinued_reason'),
    replacementProductId: text('replacement_product_id'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('product_company_idx').on(table.companyId),
    index('product_category_idx').on(table.categoryId),
    index('product_lifecycle_idx').on(table.companyId, table.catalogLifecycleStatus),
    uniqueIndex('product_sku_idx').on(table.sku),
    uniqueIndex('product_barcode_idx').on(table.barcode),
    check(
      'product_catalog_lifecycle_chk',
      sql`${table.catalogLifecycleStatus} IN ('ACTIVE', 'TEMPORARILY_PAUSED', 'DISCONTINUED')`
    ),
  ]
);

// 6. Suppliers & Vendors
export const suppliers = pgTable(
  'suppliers',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    name: text('name').notNull(),
    // QBPOS Vendor fields (entity map: suppliers / partial).
    vendorCode: text('vendor_code'),
    contactName: text('contact_name'),
    phone: text('phone').notNull(),
    email: text('email'),
    address: text('address'),
    street: text('street'),
    city: text('city'),
    state: text('state'),
    zip: text('zip'),
    terms: text('terms'),
    taxId: text('tax_id'),
    taxNumber: text('tax_number'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('suppliers_company_idx').on(table.companyId)]
);

// 7. Purchase Orders & Inbound Stock
export const purchases = pgTable(
  'purchases',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    purchaseNumber: text('purchase_number').notNull().unique(),
    supplierId: text('supplier_id').references(() => suppliers.id),
    branchId: text('branch_id').references(() => branches.id),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
    status: text('status').notNull().default('received'), // 'ordered', 'received', 'cancelled'
    notes: text('notes'),
    // QBPOS Voucher fields (entity map: purchases / partial).
    voucherStatus: text('voucher_status').default('received').notNull(),
    freight: numeric('freight', { precision: 12, scale: 2 }).default('0.00').notNull(),
    fees: numeric('fees', { precision: 12, scale: 2 }).default('0.00').notNull(),
    memoLinkage: text('memo_linkage'),
    invoiceDate: timestamp('invoice_date').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('purchases_company_idx').on(table.companyId),
    index('purchases_invoice_date_idx').on(table.invoiceDate),
  ]
);

export const purchaseItems = pgTable('purchase_items', {
  id: text('id').primaryKey(),
  purchaseId: text('purchase_id').references(() => purchases.id, { onDelete: 'cascade' }).notNull(),
  productId: text('product_id').references(() => products.id).notNull(),
  quantity: integer('quantity').notNull(),
  unitCost: numeric('unit_cost', { precision: 12, scale: 2 }).notNull(),
  totalCost: numeric('total_cost', { precision: 12, scale: 2 }).notNull(),
});

// 8. Inventory Levels (Multi-Branch) & Stock Movements
export const stockMovements = pgTable(
  'stock_movements',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    productId: text('product_id').references(() => products.id).notNull(),
    productName: text('product_name').notNull(),
    branchId: text('branch_id').references(() => branches.id),
    type: text('type').notNull(), // 'sale', 'restock', 'damage', 'loss', 'audit', 'transfer'
    quantityChange: integer('quantity_change').notNull(),
    previousStock: integer('previous_stock').notNull(),
    newStock: integer('new_stock').notNull(),
    reason: text('reason').notNull(),
    referenceId: text('reference_id'),
    // QBPOS Slip / QtyMemo / CostMemo fields.
    documentType: text('document_type').default('QtyMemo').notNull(),
    slipNumber: text('slip_number'),
    costBefore: numeric('cost_before', { precision: 12, scale: 2 }),
    costAfter: numeric('cost_after', { precision: 12, scale: 2 }),
    userId: text('user_id').references(() => users.id),
    timestamp: timestamp('timestamp').defaultNow().notNull(),
  },
  (table) => [
    index('movement_company_idx').on(table.companyId),
    index('movement_product_idx').on(table.productId),
    index('movement_timestamp_idx').on(table.timestamp),
  ]
);

// 9. Customers & Loyalty
export const customers = pgTable(
  'customers',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    notes: text('notes'),
    // QBPOS Customer fields (entity map: customers / partial).
    firstName: text('first_name'),
    lastName: text('last_name'),
    company: text('company'),
    billToStreet: text('bill_to_street'),
    billToCity: text('bill_to_city'),
    billToState: text('bill_to_state'),
    billToZip: text('bill_to_zip'),
    phone2: text('phone_2'),
    phone3: text('phone_3'),
    phone4: text('phone_4'),
    taxCode: text('tax_code'),
    priceLevel: text('price_level'),
    creditLimit: numeric('credit_limit', { precision: 12, scale: 2 }).default('0.00').notNull(),
    accountBalance: numeric('account_balance', { precision: 12, scale: 2 }).default('0.00').notNull(),
    rewardsBalance: integer('rewards_balance').default(0).notNull(),
    acceptChecks: boolean('accept_checks').default(false).notNull(),
    totalSpent: numeric('total_spent', { precision: 12, scale: 2 }).default('0.00').notNull(),
    transactionCount: integer('transaction_count').default(0).notNull(),
    loyaltyPoints: integer('loyalty_points').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('customer_company_idx').on(table.companyId),
    index('customer_phone_idx').on(table.phone),
  ]
);

// 10. Sales / Invoices
export const sales = pgTable(
  'sales',
  {
    id: text('id').primaryKey(), // Internal UUID
    companyId: text('company_id').default('comp-default').notNull(),
    transactionId: text('transaction_id').notNull().unique(), // e.g. TXN-20261029-4821
    idempotencyKey: text('idempotency_key').notNull().unique(),
    branchId: text('branch_id').references(() => branches.id),
    customerId: text('customer_id').references(() => customers.id),
    customerName: text('customer_name').default('Walk-in Customer'),
    cashierName: text('cashier_name').default('Main Terminal').notNull(),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull(),
    taxRatePercent: numeric('tax_rate_percent', { precision: 5, scale: 2 }).notNull(),
    taxAmount: numeric('tax_amount', { precision: 12, scale: 2 }).notNull(),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
    grandTotal: numeric('grand_total', { precision: 12, scale: 2 }).notNull(),
    paymentMethod: text('payment_method').notNull(), // 'cash', 'card', 'qr_nfc'
    amountTendered: numeric('amount_tendered', { precision: 12, scale: 2 }).notNull(),
    changeDue: numeric('change_due', { precision: 12, scale: 2 }).default('0.00').notNull(),
    // QBPOS Receipt fields (entity map: sales / partial).
    receiptType: text('receipt_type').default('SalesReceipt').notNull(),
    taxLocation: text('tax_location'),
    shipping: numeric('shipping', { precision: 12, scale: 2 }).default('0.00').notNull(),
    shippingTaxCode: text('shipping_tax_code'),
    shippingTaxPercent: numeric('shipping_tax_percent', { precision: 5, scale: 2 }).default('0.00').notNull(),
    shippingAmount: numeric('shipping_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
    taxableSales: numeric('taxable_sales', { precision: 12, scale: 2 }).default('0.00').notNull(),
    totalSavings: numeric('total_savings', { precision: 12, scale: 2 }).default('0.00').notNull(),
    totalMSRPSavings: numeric('total_msrp_savings', { precision: 12, scale: 2 }).default('0.00').notNull(),
    promoCode: text('promo_code'),
    tenderTip: numeric('tender_tip', { precision: 12, scale: 2 }).default('0.00').notNull(),
    comments: text('comments'),
    status: text('status').notNull().default('completed'), // 'completed', 'voided'
    syncStatus: text('sync_status').notNull().default('synced'),
    timestamp: timestamp('timestamp').defaultNow().notNull(),
  },
  (table) => [
    index('sale_company_idx').on(table.companyId),
    uniqueIndex('sale_tx_idx').on(table.transactionId),
    index('sale_timestamp_idx').on(table.timestamp),
    index('sale_customer_idx').on(table.customerId),
  ]
);

export const saleItems = pgTable('sale_items', {
  id: text('id').primaryKey(),
  saleId: text('sale_id').references(() => sales.id, { onDelete: 'cascade' }).notNull(),
  productId: text('product_id').references(() => products.id).notNull(),
  productName: text('product_name').notNull(),
  sku: text('sku').notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
  discountPercent: numeric('discount_percent', { precision: 5, scale: 2 }).default('0.00').notNull(),
  total: numeric('total', { precision: 12, scale: 2 }).notNull(),
  // QBPOS ReceiptItem fields (entity map: sale_items / partial).
  originalPrice: numeric('original_price', { precision: 12, scale: 2 }),
  priceLevel: text('price_level'),
  extCost: numeric('ext_cost', { precision: 12, scale: 2 }).default('0.00').notNull(),
  extDiscount: numeric('ext_discount', { precision: 12, scale: 2 }).default('0.00').notNull(),
  extTax: numeric('ext_tax', { precision: 12, scale: 2 }).default('0.00').notNull(),
  unitDiscount: numeric('unit_discount', { precision: 12, scale: 2 }).default('0.00').notNull(),
  realDiscountPercent: numeric('real_discount_percent', { precision: 5, scale: 2 }).default('0.00').notNull(),
  commissionPercent: numeric('commission_percent', { precision: 5, scale: 2 }).default('0.00').notNull(),
  commissionAmount: numeric('commission_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
  taxCode: text('tax_code'),
  returnedFlag: boolean('returned_flag').default(false).notNull(),
  kitFlag: boolean('kit_flag').default(false).notNull(),
});

// 11. Payments
export const payments = pgTable('payments', {
  id: text('id').primaryKey(),
  saleId: text('sale_id').references(() => sales.id, { onDelete: 'cascade' }).notNull(),
  method: text('method').notNull(), // 'cash', 'card', 'qr_nfc'
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  amountTendered: numeric('amount_tendered', { precision: 12, scale: 2 }).notNull(),
  changeDue: numeric('change_due', { precision: 12, scale: 2 }).default('0.00').notNull(),
  reference: text('reference'),
  // QBPOS TenderItem fields: cash/check/credit/debit/gift/giftCard/account/deposit
  // are represented by `method`; tip and card metadata are additional.
  tipAmount: numeric('tip_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
  cardType: text('card_type'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12. Returns & Voids
export const returns = pgTable('returns', {
  id: text('id').primaryKey(),
  companyId: text('company_id').default('comp-default').notNull(),
  saleId: text('sale_id').references(() => sales.id).notNull(),
  reason: text('reason').notNull(),
  refundTotal: numeric('refund_total', { precision: 12, scale: 2 }).notNull(),
  userId: text('user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const returnItems = pgTable('return_items', {
  id: text('id').primaryKey(),
  returnId: text('return_id').references(() => returns.id, { onDelete: 'cascade' }).notNull(),
  productId: text('product_id').references(() => products.id).notNull(),
  quantity: integer('quantity').notNull(),
  refundAmount: numeric('refund_amount', { precision: 12, scale: 2 }).notNull(),
});

// 13. Inter-Branch Transfers
export const branchTransfers = pgTable('branch_transfers', {
  id: text('id').primaryKey(),
  companyId: text('company_id').default('comp-default').notNull(),
  transferNumber: text('transfer_number').notNull().unique(),
  fromBranchId: text('from_branch_id').references(() => branches.id).notNull(),
  toBranchId: text('to_branch_id').references(() => branches.id).notNull(),
  status: text('status').notNull().default('pending'), // 'pending', 'in_transit', 'completed', 'cancelled'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const branchTransferItems = pgTable('branch_transfer_items', {
  id: text('id').primaryKey(),
  transferId: text('transfer_id').references(() => branchTransfers.id, { onDelete: 'cascade' }).notNull(),
  productId: text('product_id').references(() => products.id).notNull(),
  quantity: integer('quantity').notNull(),
});

// 14. Store Configuration & Tax Policies
export const storeSettings = pgTable('store_settings', {
  id: text('id').primaryKey(), // usually 'default'
  companyId: text('company_id').default('comp-default').notNull(),
  storeName: text('store_name').notNull(),
  storeNameAr: text('store_name_ar'),
  businessType: text('business_type').default('retail'),
  country: text('country').default('Sudan'),
  city: text('city'),
  address: text('address'),
  addressAr: text('address_ar'),
  taxNumber: text('tax_number'),
  phone: text('phone'),
  email: text('email'),
  defaultLanguage: text('default_language').default('ar'),
  defaultTimezone: text('default_timezone').default('Africa/Khartoum'),
  fiscalYearStartMonth: integer('fiscal_year_start_month').default(1),
  receiptFooter: text('receipt_footer'),
  receiptFooterAr: text('receipt_footer_ar'),
  currency: text('currency').default('SDG').notNull(),
  taxRatePercent: numeric('tax_rate_percent', { precision: 5, scale: 2 }).default('8.50').notNull(),
  isTaxInclusive: boolean('is_tax_inclusive').default(false).notNull(),
  // QBPOS Preferences groups — company-scoped configuration, never code constants.
  taxes: jsonb('taxes').$type<Record<string, unknown>>().default({}),
  priceLevels: jsonb('price_levels').$type<Record<string, unknown>[]>().default([]),
  general: jsonb('general').$type<Record<string, unknown>>().default({}),
  sales: jsonb('sales').$type<Record<string, unknown>>().default({}),
  merchant: jsonb('merchant').$type<Record<string, unknown>>().default({}),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 15. Audit Logs
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    userId: text('user_id').references(() => users.id),
    action: text('action').notNull(), // 'PRODUCT_CREATED', 'SALE_COMPLETED', 'STOCK_ADJUSTED', etc.
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    details: jsonb('details'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('audit_company_idx').on(table.companyId),
    index('audit_created_idx').on(table.createdAt),
    index('audit_action_idx').on(table.action),
  ]
);

// 16. Currencies (Base SDG + Foreign Currencies)
export const currencies = pgTable('currencies', {
  code: text('code').primaryKey(), // ISO 4217, e.g. 'SDG', 'USD', 'SAR', 'AED', 'EUR', 'GBP'
  name: text('name').notNull(),
  nameAr: text('name_ar'),
  symbol: text('symbol').notNull(),
  decimalPlaces: integer('decimal_places').default(2).notNull(),
  isBase: boolean('is_base').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 17. Multi-Currency Exchange Rates
export const exchangeRates = pgTable(
  'exchange_rates',
  {
    id: text('id').primaryKey(),
    sourceCurrency: text('source_currency')
      .references(() => currencies.code)
      .notNull(),
    targetCurrency: text('target_currency')
      .references(() => currencies.code)
      .notNull(),
    rate: numeric('rate', { precision: 16, scale: 6 }).notNull(),
    effectiveFrom: timestamp('effective_from').defaultNow().notNull(),
    expiryDate: timestamp('expiry_date'),
    isActive: boolean('is_active').default(true).notNull(),
    createdBy: text('created_by'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('exchange_rate_pair_idx').on(table.sourceCurrency, table.targetCurrency, table.effectiveFrom),
    check('exchange_rate_positive', sql`${table.rate} > 0`),
  ]
);

// 18. Units of Measure (UOM)
export const unitsOfMeasure = pgTable('units_of_measure', {
  id: text('id').primaryKey(), // e.g. 'uom-pcs', 'uom-box', 'uom-kg'
  code: text('code').notNull().unique(), // 'PCS', 'BOX', 'CTN', 'KG', 'G', 'LTR', 'ML'
  name: text('name').notNull(),
  nameAr: text('name_ar'),
  dimension: text('dimension').default('count').notNull(), // 'count', 'weight', 'volume', 'length'
  isBaseUnit: boolean('is_base_unit').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 19. Product Unit Conversions & Packaging Factors
export const productUnitConversions = pgTable(
  'product_unit_conversions',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    uomId: text('uom_id')
      .references(() => unitsOfMeasure.id, { onDelete: 'restrict' })
      .notNull(),
    conversionFactor: numeric('conversion_factor', { precision: 12, scale: 4 }).notNull(), // e.g. 1 Box = 12 Pieces
    isDefaultSelling: boolean('is_default_selling').default(false).notNull(),
    isDefaultPurchasing: boolean('is_default_purchasing').default(false).notNull(),
    sellingPrice: numeric('selling_price', { precision: 12, scale: 2 }), // Optional override price for this UOM
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('product_uom_unique_idx').on(table.productId, table.uomId),
    check('conversion_factor_positive', sql`${table.conversionFactor} > 0`),
  ]
);

// 20. Multi-Barcodes per Product
export const productBarcodes = pgTable(
  'product_barcodes',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    barcode: text('barcode').notNull().unique(),
    barcodeType: text('barcode_type').default('CODE128').notNull(), // 'EAN13', 'UPC', 'CODE128', 'QR', 'CUSTOM'
    uomId: text('uom_id').references(() => unitsOfMeasure.id, { onDelete: 'set null' }),
    isPrimary: boolean('is_primary').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('product_barcodes_prod_idx').on(table.productId),
    uniqueIndex('product_barcodes_code_idx').on(table.barcode),
  ]
);

// 21. Dynamic Custom Field Definitions
export const customFieldDefinitions = pgTable('custom_field_definitions', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(), // e.g. 'expiry_date', 'batch_number', 'manufacturer', 'warranty_months'
  label: text('label').notNull(),
  labelAr: text('label_ar'),
  dataType: text('data_type').notNull(), // 'text', 'number', 'date', 'boolean', 'dropdown'
  description: text('description'),
  isRequired: boolean('is_required').default(false).notNull(),
  defaultValue: text('default_value'),
  options: jsonb('options').$type<string[]>(),
  validationRules: jsonb('validation_rules').$type<CustomFieldValidationRules>(),
  isSearchable: boolean('is_searchable').default(false).notNull(),
  showOnReceipt: boolean('show_on_receipt').default(false).notNull(),
  showInList: boolean('show_in_list').default(true).notNull(),
  displayOrder: integer('display_order').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 22. Normalized Product Custom Field Values
export const productCustomFieldValues = pgTable(
  'product_custom_field_values',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => customFieldDefinitions.id, { onDelete: 'cascade' })
      .notNull(),
    valueText: text('value_text'),
    valueNumber: numeric('value_number', { precision: 14, scale: 4 }),
    valueBoolean: boolean('value_boolean'),
    valueDate: timestamp('value_date'),
    valueJson: jsonb('value_json'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('product_field_val_unique_idx').on(table.productId, table.fieldId),
    index('product_field_val_field_idx').on(table.fieldId),
    index('product_field_val_prod_idx').on(table.productId),
  ]
);

// 23. Customer Demand Intelligence — Unmet Demand Requests (Phase 10 Additive Table)
export const unmetDemandRequests = pgTable(
  'unmet_demand_requests',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    dedupeFingerprint: text('dedupe_fingerprint').notNull(),
    productId: text('product_id').references(() => products.id, { onDelete: 'set null' }),
    isRegisteredProduct: boolean('is_registered_product').default(true).notNull(),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    productNameArSnapshot: text('product_name_ar_snapshot'),
    skuSnapshot: text('sku_snapshot'),
    barcode: text('barcode'),
    categorySnapshot: text('category_snapshot').default('General').notNull(),
    branchId: text('branch_id').references(() => branches.id, { onDelete: 'set null' }),
    terminalName: text('terminal_name'),
    requestedTimestamp: timestamp('requested_timestamp').defaultNow().notNull(),
    requestedQuantity: integer('requested_quantity').default(1).notNull(),
    saleUnitMode: text('sale_unit_mode').default('unit').notNull(),
    requestedBaseUnits: integer('requested_base_units').default(1).notNull(),
    availableStockAtRequest: integer('available_stock_at_request'),
    availabilityStatus: text('availability_status').notNull(), // 'OUT_OF_STOCK' | 'LOW_STOCK' | 'EXPIRED' | 'DISCONTINUED' | 'NOT_STOCKED' | 'TEMPORARILY_UNAVAILABLE'
    unavailabilityReason: text('unavailability_reason').notNull(), // 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK' | 'EXPIRED_STOCK' | 'DISCONTINUED' | 'NOT_IN_CATALOG' | 'TEMPORARILY_UNAVAILABLE' | 'PRICE_OR_PACK_MISMATCH' | 'OTHER' | legacy 'EXPIRED' | 'NOT_STOCKED'
    confirmedPurchaseIntent: boolean('confirmed_purchase_intent').default(false).notNull(),
    fulfillmentStatus: text('fulfillment_status').default('unfulfilled').notNull(), // 'unfulfilled' | 'partially_fulfilled' | 'fulfilled_later' | 'cancelled'
    fulfilledBaseUnits: integer('fulfilled_base_units').default(0).notNull(),
    remainingUnfulfilledBaseUnits: integer('remaining_unfulfilled_base_units').default(1).notNull(),
    expiredUnitsObserved: integer('expired_units_observed'),
    expiredBatchNumber: text('expired_batch_number'),
    expiredBatchDate: timestamp('expired_batch_date'),
    substituteProductId: text('substitute_product_id').references(() => products.id, { onDelete: 'set null' }),
    lastFulfilledAt: timestamp('last_fulfilled_at'),
    customerId: text('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    customerReference: text('customer_reference'),
    unitSellingPriceSnapshot: numeric('unit_selling_price_snapshot', { precision: 12, scale: 2 }),
    unitCostPriceSnapshot: numeric('unit_cost_price_snapshot', { precision: 12, scale: 2 }),
    currencySnapshot: text('currency_snapshot').default('SDG').notNull(),
    exchangeRateSnapshot: numeric('exchange_rate_snapshot', { precision: 16, scale: 6 }).default('1.000000').notNull(),
    notes: text('notes'),
    recordedByUserId: text('recorded_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    recordedByName: text('recorded_by_name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('unmet_demand_company_idx').on(table.companyId),
    index('unmet_demand_company_branch_time_idx').on(table.companyId, table.branchId, table.requestedTimestamp),
    index('unmet_demand_fulfillment_status_idx').on(table.companyId, table.fulfillmentStatus),
    uniqueIndex('unmet_demand_idempotency_idx').on(table.idempotencyKey),
    index('unmet_demand_timestamp_idx').on(table.requestedTimestamp),
    index('unmet_demand_product_time_idx').on(table.productId, table.requestedTimestamp),
    index('unmet_demand_branch_time_idx').on(table.branchId, table.requestedTimestamp),
    index('unmet_demand_reason_idx').on(table.unavailabilityReason),
    index('unmet_demand_dedupe_idx').on(table.dedupeFingerprint, table.requestedTimestamp),
    check('unmet_demand_qty_positive_chk', sql`${table.requestedQuantity} > 0 AND ${table.requestedQuantity} <= 10000`),
    check('unmet_demand_base_units_positive_chk', sql`${table.requestedBaseUnits} > 0`),
    check(
      'unmet_demand_fulfilled_bounds_chk',
      sql`${table.fulfilledBaseUnits} >= 0 AND ${table.fulfilledBaseUnits} <= ${table.requestedBaseUnits} AND ${table.remainingUnfulfilledBaseUnits} = (${table.requestedBaseUnits} - ${table.fulfilledBaseUnits})`
    ),
    check(
      'unmet_demand_availability_status_chk',
      sql`${table.availabilityStatus} IN ('OUT_OF_STOCK', 'LOW_STOCK', 'EXPIRED', 'DISCONTINUED', 'NOT_STOCKED', 'TEMPORARILY_UNAVAILABLE')`
    ),
    check(
      'unmet_demand_fulfillment_status_chk',
      sql`${table.fulfillmentStatus} IN ('unfulfilled', 'partially_fulfilled', 'fulfilled_later', 'cancelled')`
    ),
    check(
      'unmet_demand_reason_valid_chk',
      sql`${table.unavailabilityReason} IN ('OUT_OF_STOCK', 'INSUFFICIENT_STOCK', 'EXPIRED_STOCK', 'DISCONTINUED', 'NOT_IN_CATALOG', 'TEMPORARILY_UNAVAILABLE', 'PRICE_OR_PACK_MISMATCH', 'OTHER', 'EXPIRED', 'NOT_STOCKED')`
    ),
  ]
);

// 23b. Customer Demand Intelligence — Sale-Linked Demand Fulfillments (Phase 13 Additive Table)
export const unmetDemandFulfillments = pgTable(
  'unmet_demand_fulfillments',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    requestId: text('request_id')
      .references(() => unmetDemandRequests.id, { onDelete: 'restrict' })
      .notNull(),
    saleId: text('sale_id').references(() => sales.id, { onDelete: 'set null' }),
    saleTransactionId: text('sale_transaction_id').notNull(),
    saleItemId: text('sale_item_id').references(() => saleItems.id, { onDelete: 'set null' }),
    saleLineIndex: integer('sale_line_index').default(0).notNull(),
    branchId: text('branch_id').references(() => branches.id, { onDelete: 'set null' }),
    productId: text('product_id')
      .references(() => products.id, { onDelete: 'set null' })
      .notNull(),
    fulfilledBaseUnits: integer('fulfilled_base_units').notNull(),
    status: text('status').default('active').notNull(), // 'active' | 'reversed_by_void' | 'reversed_by_return'
    fulfilledAt: timestamp('fulfilled_at').defaultNow().notNull(),
    reversedAt: timestamp('reversed_at'),
    reversalReferenceId: text('reversal_reference_id'),
    recordedByUserId: text('recorded_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('unmet_fulfill_company_idx').on(table.companyId),
    index('unmet_fulfill_request_idx').on(table.requestId, table.status),
    index('unmet_fulfill_sale_tx_idx').on(table.saleTransactionId),
    uniqueIndex('unmet_fulfill_req_sale_line_idx').on(
      table.requestId,
      table.saleTransactionId,
      table.saleLineIndex
    ),
    check('unmet_fulfill_units_positive_chk', sql`${table.fulfilledBaseUnits} > 0`),
    check(
      'unmet_fulfill_status_chk',
      sql`${table.status} IN ('active', 'reversed_by_void', 'reversed_by_return')`
    ),
  ]
);

// 24. Intelligence Lifecycle Items (Phase 9.5 Additive Table)
export const intelligenceLifecycleItems = pgTable(
  'intelligence_lifecycle_items',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    itemStream: text('item_stream').notNull(), // 'smart_alert' | 'replenishment' | 'branch_transfer' | 'bi_insight'
    category: text('category').notNull(),
    severity: text('severity').notNull(), // 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO'
    priority: integer('priority').default(50).notNull(),
    confidenceLevel: text('confidence_level').default('HIGH').notNull(),
    scopeType: text('scope_type').default('BRANCH').notNull(), // 'GLOBAL' | 'BRANCH'
    branchId: text('branch_id').references(() => branches.id, { onDelete: 'set null' }),
    productId: text('product_id').references(() => products.id, { onDelete: 'set null' }),
    titleEn: text('title_en').notNull(),
    titleAr: text('title_ar').notNull(),
    summaryEn: text('summary_en').notNull(),
    summaryAr: text('summary_ar').notNull(),
    explanationEn: text('explanation_en').notNull(),
    explanationAr: text('explanation_ar').notNull(),
    recommendationEn: text('recommendation_en').notNull(),
    recommendationAr: text('recommendation_ar').notNull(),
    evidenceJson: jsonb('evidence_json').$type<Record<string, unknown>>().default({}).notNull(),
    status: text('status').default('ACTIVE').notNull(), // 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'DISMISSED'
    conditionHash: text('condition_hash').notNull(),
    firstDetectedAt: timestamp('first_detected_at').defaultNow().notNull(),
    lastEvaluatedAt: timestamp('last_evaluated_at').defaultNow().notNull(),
    acknowledgedAt: timestamp('acknowledged_at'),
    acknowledgedByUserId: text('acknowledged_by_user_id'),
    acknowledgedByName: text('acknowledged_by_name'),
    acknowledgedByRole: text('acknowledged_by_role'),
    acknowledgmentNote: text('acknowledgment_note'),
    resolvedAt: timestamp('resolved_at'),
    resolvedByUserId: text('resolved_by_user_id'),
    resolvedByName: text('resolved_by_name'),
    resolvedByRole: text('resolved_by_role'),
    resolutionNote: text('resolution_note'),
    resolutionActionType: text('resolution_action_type'),
    dismissedAt: timestamp('dismissed_at'),
    dismissedByUserId: text('dismissed_by_user_id'),
    dismissedByName: text('dismissed_by_name'),
    dismissedByRole: text('dismissed_by_role'),
    dismissReason: text('dismiss_reason'),
    reopenedCount: integer('reopened_count').default(0).notNull(),
    lastReopenedAt: timestamp('last_reopened_at'),
    lastReopenedByUserId: text('last_reopened_by_user_id'),
    lastReopenedByName: text('last_reopened_by_name'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('intel_lifecycle_dedupe_key_idx').on(table.dedupeKey),
    index('intel_lifecycle_status_idx').on(table.status),
    index('intel_lifecycle_branch_idx').on(table.branchId),
    index('intel_lifecycle_category_idx').on(table.category),
    index('intel_lifecycle_severity_idx').on(table.severity),
    index('intel_lifecycle_updated_idx').on(table.updatedAt),
    check(
      'intel_lifecycle_status_chk',
      sql`${table.status} IN ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED')`
    ),
  ]
);

// 25. Intelligence Lifecycle Audit Events (Phase 9.5 Append-Only Table)
export const intelligenceLifecycleEvents = pgTable(
  'intelligence_lifecycle_events',
  {
    id: text('id').primaryKey(),
    lifecycleItemId: text('lifecycle_item_id')
      .references(() => intelligenceLifecycleItems.id, { onDelete: 'cascade' })
      .notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    eventType: text('event_type').notNull(), // 'CREATED' | 'ACKNOWLEDGED' | 'RESOLVED' | 'DISMISSED' | 'REOPENED' | 'AUTO_RECURRED'
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    performedByUserId: text('performed_by_user_id'),
    performedByName: text('performed_by_name').notNull(),
    performedByRole: text('performed_by_role').notNull(),
    note: text('note'),
    actionType: text('action_type'),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('intel_lifecycle_evt_item_idx').on(table.lifecycleItemId, table.createdAt),
    index('intel_lifecycle_evt_dedupe_idx').on(table.dedupeKey, table.createdAt),
    index('intel_lifecycle_evt_created_idx').on(table.createdAt),
  ]
);

// 26. Operational Expenses (Phase 12 Additive Table for Full Backup/Merge Parity)
export const expenses = pgTable(
  'expenses',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    branchId: text('branch_id').references(() => branches.id, { onDelete: 'set null' }),
    category: text('category').notNull(),
    description: text('description').notNull(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    currency: text('currency').default('SDG').notNull(),
    exchangeRate: numeric('exchange_rate', { precision: 16, scale: 6 }).default('1.000000').notNull(),
    paymentMethod: text('payment_method').default('cash').notNull(),
    reference: text('reference'),
    date: timestamp('date').defaultNow().notNull(),
    createdBy: text('created_by'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('expenses_company_idx').on(table.companyId),
    index('expenses_branch_idx').on(table.branchId),
    index('expenses_date_idx').on(table.date),
  ]
);

// 27. Chart of Accounts (Phase 12 Additive Table for Full Backup/Merge Parity)
export const accounts = pgTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    nameAr: text('name_ar'),
    type: text('type').notNull(), // 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
    currency: text('currency').default('SDG').notNull(),
    balance: numeric('balance', { precision: 14, scale: 2 }).default('0.00').notNull(),
    parentAccountId: text('parent_account_id'),
    isActive: boolean('is_active').default(true).notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('accounts_company_idx').on(table.companyId),
    index('accounts_code_idx').on(table.companyId, table.code),
  ]
);

// 28. Double-Entry Journal Entries (Phase 12 Additive Table for Full Backup/Merge Parity)
export const journalEntries = pgTable(
  'journal_entries',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    entryNumber: text('entry_number').notNull(),
    date: timestamp('date').defaultNow().notNull(),
    description: text('description').notNull(),
    referenceType: text('reference_type'),
    referenceId: text('reference_id'),
    currency: text('currency').default('SDG').notNull(),
    exchangeRate: numeric('exchange_rate', { precision: 16, scale: 6 }).default('1.000000').notNull(),
    linesJson: jsonb('lines_json')
      .$type<
        Array<{
          accountId: string;
          accountCode?: string;
          accountName?: string;
          debit: number;
          credit: number;
          memo?: string;
        }>
      >()
      .default([])
      .notNull(),
    status: text('status').default('posted').notNull(), // 'draft' | 'posted' | 'voided'
    createdBy: text('created_by'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('journal_entries_company_idx').on(table.companyId),
    index('journal_entries_date_idx').on(table.date),
  ]
);

// Relations
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  stockMovements: many(stockMovements),
  saleItems: many(saleItems),
  barcodes: many(productBarcodes),
  unitConversions: many(productUnitConversions),
  customFieldValues: many(productCustomFieldValues),
  unmetDemandRequests: many(unmetDemandRequests),
}));

export const unmetDemandRequestsRelations = relations(unmetDemandRequests, ({ one, many }) => ({
  product: one(products, {
    fields: [unmetDemandRequests.productId],
    references: [products.id],
  }),
  substituteProduct: one(products, {
    fields: [unmetDemandRequests.substituteProductId],
    references: [products.id],
    relationName: 'substituteProductRequests',
  }),
  branch: one(branches, {
    fields: [unmetDemandRequests.branchId],
    references: [branches.id],
  }),
  customer: one(customers, {
    fields: [unmetDemandRequests.customerId],
    references: [customers.id],
  }),
  recordedBy: one(users, {
    fields: [unmetDemandRequests.recordedByUserId],
    references: [users.id],
  }),
  fulfillments: many(unmetDemandFulfillments),
}));

export const unmetDemandFulfillmentsRelations = relations(unmetDemandFulfillments, ({ one }) => ({
  request: one(unmetDemandRequests, {
    fields: [unmetDemandFulfillments.requestId],
    references: [unmetDemandRequests.id],
  }),
  sale: one(sales, {
    fields: [unmetDemandFulfillments.saleId],
    references: [sales.id],
  }),
  saleItem: one(saleItems, {
    fields: [unmetDemandFulfillments.saleItemId],
    references: [saleItems.id],
  }),
  branch: one(branches, {
    fields: [unmetDemandFulfillments.branchId],
    references: [branches.id],
  }),
  product: one(products, {
    fields: [unmetDemandFulfillments.productId],
    references: [products.id],
  }),
  recordedBy: one(users, {
    fields: [unmetDemandFulfillments.recordedByUserId],
    references: [users.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const currenciesRelations = relations(currencies, ({ many }) => ({
  exchangeRatesFrom: many(exchangeRates, { relationName: 'ratesFrom' }),
  exchangeRatesTo: many(exchangeRates, { relationName: 'ratesTo' }),
}));

export const exchangeRatesRelations = relations(exchangeRates, ({ one }) => ({
  source: one(currencies, {
    fields: [exchangeRates.sourceCurrency],
    references: [currencies.code],
    relationName: 'ratesFrom',
  }),
  target: one(currencies, {
    fields: [exchangeRates.targetCurrency],
    references: [currencies.code],
    relationName: 'ratesTo',
  }),
}));

export const unitsOfMeasureRelations = relations(unitsOfMeasure, ({ many }) => ({
  productConversions: many(productUnitConversions),
  productBarcodes: many(productBarcodes),
}));

export const productUnitConversionsRelations = relations(productUnitConversions, ({ one }) => ({
  product: one(products, {
    fields: [productUnitConversions.productId],
    references: [products.id],
  }),
  uom: one(unitsOfMeasure, {
    fields: [productUnitConversions.uomId],
    references: [unitsOfMeasure.id],
  }),
}));

export const productBarcodesRelations = relations(productBarcodes, ({ one }) => ({
  product: one(products, {
    fields: [productBarcodes.productId],
    references: [products.id],
  }),
  uom: one(unitsOfMeasure, {
    fields: [productBarcodes.uomId],
    references: [unitsOfMeasure.id],
  }),
}));

export const customFieldDefinitionsRelations = relations(customFieldDefinitions, ({ many }) => ({
  values: many(productCustomFieldValues),
}));

export const productCustomFieldValuesRelations = relations(productCustomFieldValues, ({ one }) => ({
  product: one(products, {
    fields: [productCustomFieldValues.productId],
    references: [products.id],
  }),
  definition: one(customFieldDefinitions, {
    fields: [productCustomFieldValues.fieldId],
    references: [customFieldDefinitions.id],
  }),
}));

export const salesRelations = relations(sales, ({ one, many }) => ({
  customer: one(customers, {
    fields: [sales.customerId],
    references: [customers.id],
  }),
  items: many(saleItems),
  payments: many(payments),
  returns: many(returns),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, {
    fields: [saleItems.saleId],
    references: [sales.id],
  }),
  product: one(products, {
    fields: [saleItems.productId],
    references: [products.id],
  }),
}));

// Additive Table: Company Staff Invitations (Email Auth + Link/ShortCode/QR)
export const companyInvitations = pgTable(
  'company_invitations',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    branchId: text('branch_id').references(() => branches.id),
    roleId: text('role_id')
      .references(() => roles.id)
      .notNull(),
    invitedEmail: text('invited_email').notNull(),
    invitedName: text('invited_name'),
    tokenHash: text('token_hash').notNull(),
    shortCode: text('short_code').notNull(),
    status: text('status').default('PENDING').notNull(),
    invitedByUserId: text('invited_by_user_id')
      .references(() => users.id)
      .notNull(),
    acceptedByUserId: text('accepted_by_user_id').references(() => users.id),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    acceptedAt: timestamp('accepted_at'),
    revokedAt: timestamp('revoked_at'),
  },
  (table) => [
    uniqueIndex('company_invitations_token_hash_idx').on(table.tokenHash),
    uniqueIndex('company_invitations_short_code_idx').on(table.shortCode),
    index('company_invitations_company_status_idx').on(table.companyId, table.status),
    index('company_invitations_email_status_idx').on(table.invitedEmail, table.status),
    check(
      'company_invitations_status_chk',
      sql`${table.status} IN ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED')`
    ),
  ]
);

// ---------------------------------------------------------------------------
// QBPOS parity tables (entity map rows with Required action = "add table").
// All statuses use QBPOS_DOCUMENT_STATUS values; company-specific numbers stay
// in storeSettings and are never hardcoded here.
// ---------------------------------------------------------------------------

/** QBPOS PO / POItem — ordered quantity is distinct from received quantity. */
export const purchaseOrders = pgTable(
  'purchase_orders',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    orderNumber: text('order_number').notNull(),
    supplierId: text('supplier_id').references(() => suppliers.id),
    branchId: text('branch_id').references(() => branches.id),
    status: text('status').default(QBPOS_DOCUMENT_STATUS.ordered).notNull(),
    orderDate: timestamp('order_date').defaultNow().notNull(),
    expectedDate: timestamp('expected_date'),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('purchase_orders_company_idx').on(table.companyId),
    uniqueIndex('purchase_orders_number_idx').on(table.companyId, table.orderNumber),
  ]
);

export const purchaseOrderItems = pgTable('purchase_order_items', {
  id: text('id').primaryKey(),
  orderId: text('order_id')
    .references(() => purchaseOrders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: text('product_id')
    .references(() => products.id)
    .notNull(),
  quantityOrdered: integer('quantity_ordered').notNull(),
  quantityReceived: integer('quantity_received').default(0).notNull(),
  unitCost: numeric('unit_cost', { precision: 12, scale: 2 }).notNull(),
  totalCost: numeric('total_cost', { precision: 12, scale: 2 }).notNull(),
});

/** QBPOS SO / SOItem — committed quantity and deposit tracking. */
export const salesOrders = pgTable(
  'sales_orders',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    orderNumber: text('order_number').notNull(),
    customerId: text('customer_id').references(() => customers.id),
    branchId: text('branch_id').references(() => branches.id),
    status: text('status').default(QBPOS_DOCUMENT_STATUS.open).notNull(),
    orderDate: timestamp('order_date').defaultNow().notNull(),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
    depositAmount: numeric('deposit_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('sales_orders_company_idx').on(table.companyId),
    uniqueIndex('sales_orders_number_idx').on(table.companyId, table.orderNumber),
  ]
);

export const salesOrderItems = pgTable('sales_order_items', {
  id: text('id').primaryKey(),
  orderId: text('order_id')
    .references(() => salesOrders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: text('product_id')
    .references(() => products.id)
    .notNull(),
  quantity: integer('quantity').notNull(),
  quantityCommitted: integer('quantity_committed').default(0).notNull(),
  unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
  total: numeric('total', { precision: 12, scale: 2 }).notNull(),
});

/** QBPOS Layaway — payment schedule with held inventory. */
export const layaways = pgTable(
  'layaways',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    saleId: text('sale_id').references(() => sales.id),
    customerId: text('customer_id').references(() => customers.id),
    status: text('status').default(QBPOS_DOCUMENT_STATUS.held).notNull(),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
    balanceDue: numeric('balance_due', { precision: 12, scale: 2 }).default('0.00').notNull(),
    dueDate: timestamp('due_date'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('layaways_company_idx').on(table.companyId)]
);

/** QBPOS WorkOrder (SaleDocType.WorkOrder = 7). */
export const workOrders = pgTable(
  'work_orders',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    orderNumber: text('order_number').notNull(),
    customerId: text('customer_id').references(() => customers.id),
    status: text('status').default(QBPOS_DOCUMENT_STATUS.open).notNull(),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).default('0.00').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('work_orders_number_idx').on(table.companyId, table.orderNumber)]
);

/** QBPOS Discount / DiscItem — named promotions and per-item price levels 1..5. */
export const discounts = pgTable(
  'discounts',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    nameAr: text('name_ar'),
    percent: numeric('percent', { precision: 5, scale: 2 }),
    amount: numeric('amount', { precision: 12, scale: 2 }),
    active: boolean('active').default(true).notNull(),
    conflictsWith: text('conflicts_with'),
  },
  (table) => [uniqueIndex('discounts_code_idx').on(table.companyId, table.code)]
);

export const discountItems = pgTable('discount_items', {
  id: text('id').primaryKey(),
  discountId: text('discount_id')
    .references(() => discounts.id, { onDelete: 'cascade' })
    .notNull(),
  productId: text('product_id')
    .references(() => products.id)
    .notNull(),
  discountPrice1: numeric('discount_price_1', { precision: 12, scale: 2 }),
  discountPrice2: numeric('discount_price_2', { precision: 12, scale: 2 }),
  discountPrice3: numeric('discount_price_3', { precision: 12, scale: 2 }),
  discountPrice4: numeric('discount_price_4', { precision: 12, scale: 2 }),
  discountPrice5: numeric('discount_price_5', { precision: 12, scale: 2 }),
});

/** QBPOS PriceAdjustment — markdown history. */
export const priceAdjustments = pgTable(
  'price_adjustments',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    productId: text('product_id')
      .references(() => products.id)
      .notNull(),
    oldPrice: numeric('old_price', { precision: 12, scale: 2 }).notNull(),
    newPrice: numeric('new_price', { precision: 12, scale: 2 }).notNull(),
    changePercent: numeric('change_percent', { precision: 7, scale: 3 }),
    effectiveDate: timestamp('effective_date').defaultNow().notNull(),
    reason: text('reason'),
  },
  (table) => [index('price_adjustments_product_idx').on(table.productId)]
);

/** QBPOS EFT — card authorization details (optional for v1). */
export const eftTransactions = pgTable(
  'eft_transactions',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    saleId: text('sale_id').references(() => sales.id),
    cardType: text('card_type'),
    authCode: text('auth_code'),
    last4: text('last4'),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    status: text('status').default(QBPOS_DOCUMENT_STATUS.completed).notNull(),
    timestamp: timestamp('timestamp').defaultNow().notNull(),
  },
  (table) => [index('eft_transactions_company_idx').on(table.companyId)]
);

/** QBPOS TimeCard — employee clock in/out. */
export const timeCards = pgTable(
  'time_cards',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    employeeId: text('employee_id')
      .references(() => users.id)
      .notNull(),
    clockIn: timestamp('clock_in').notNull(),
    clockOut: timestamp('clock_out'),
    breakMinutes: integer('break_minutes').default(0).notNull(),
  },
  (table) => [index('time_cards_employee_idx').on(table.employeeId)]
);

/** QBPOS PI — physical inventory worksheets. */
export const physicalInventoryCounts = pgTable(
  'physical_inventory_counts',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id').default('comp-default').notNull(),
    productId: text('product_id')
      .references(() => products.id)
      .notNull(),
    branchId: text('branch_id').references(() => branches.id),
    countedQuantity: integer('counted_quantity').notNull(),
    systemQuantity: integer('system_quantity').notNull(),
    difference: integer('difference').notNull(),
    countedAt: timestamp('counted_at').defaultNow().notNull(),
    userId: text('user_id').references(() => users.id),
  },
  (table) => [index('physical_inventory_counts_company_idx').on(table.companyId)]
);

/** QBPOS ReceiptTax — per-agency/component tax on a receipt. */
export const receiptTaxComponents = pgTable('receipt_tax_components', {
  id: text('id').primaryKey(),
  saleId: text('sale_id')
    .references(() => sales.id, { onDelete: 'cascade' })
    .notNull(),
  taxCode: text('tax_code').notNull(),
  taxAgency: text('tax_agency'),
  taxableAmount: numeric('taxable_amount', { precision: 12, scale: 2 }).notNull(),
  taxAmount: numeric('tax_amount', { precision: 12, scale: 2 }).notNull(),
});

