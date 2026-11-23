/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Generates src/lib/qbpos-report-definitions.ts from the byte-exact QBPOS
 * report template index extracted by scripts/qbpos-reports-probe.py.
 *
 * Usage: node scripts/qbpos-generate-report-definitions.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';

const INDEX_PATH = 'docs/qbpos/raw/report-template-index.json';
const OUT_PATH = 'src/lib/qbpos-report-definitions.ts';

/** Arabic report names from the QBPOS document type names (DocTypeHelper). */
const REPORT_NAMES_AR = {
  CostMemo: 'مذكرة تكلفة',
  Coupon: 'كوبون',
  CustomerIDTag: 'ملصق رقم العميل',
  CustomerTag: 'ملصق العميل',
  Discount: 'خصم',
  DiscountTag: 'ملصق الخصم',
  InventoryTag: 'ملصق المخزون',
  Layaway: 'أمانة / تقسيط',
  MarkDownTag: 'ملصق تخفيض السعر',
  PO: 'أمر شراء',
  QtyMemo: 'مذكرة كمية',
  Receipt: 'فاتورة / إيصال',
  SalesOrder: 'أمر بيع',
  ShippingLabel: 'ملصق شحن',
  Voucher: 'سند صرف / استلام',
  WebOrder: 'طلب إلكتروني',
  WorkOrder: 'أمر عمل',
};

/** Common QBPOS display captions → Arabic. Unmapped captions fall back to the English caption. */
const FIELD_LABELS_AR = {
  Store: 'المتجر',
  'Store:': 'المتجر:',
  'Store Name': 'اسم المتجر',
  'Store Street': 'شارع المتجر',
  'Store City, State  Zip': 'مدينة المتجر، الرمز البريدي',
  'Store Misc 1': 'بيانات المتجر 1',
  'Store Misc 2': 'بيانات المتجر 2',
  'Store Misc 3': 'بيانات المتجر 3',
  'Document date and time': 'تاريخ ووقت المستند',
  'Document Date': 'تاريخ المستند',
  'Document comments': 'ملاحظات المستند',
  'Receipt type and #': 'نوع الإيصال ورقمه',
  'Receipt #': 'رقم الإيصال',
  'Receipt Type': 'نوع الإيصال',
  'Item #': 'رقم الصنف',
  Qty: 'الكمية',
  Price: 'السعر',
  'Ext Price': 'القيمة الإجمالية',
  'Ext Cost': 'التكلفة الإجمالية',
  Cost: 'التكلفة',
  Tax: 'الضريبة',
  'Subtotal information': 'المجموع الفرعي',
  'Discount information': 'الخصم',
  'Tax information': 'الضريبة',
  'Grand Total information': 'الإجمالي العام',
  'Shipping information': 'الشحن',
  'Tip:': 'الإكرامية:',
  'Payment Taken:': 'المبلغ المدفوع:',
  'Change Given:': 'الباقي:',
  'Cash Back:': 'استرداد نقدي:',
  'Associate:': 'الموظف:',
  'Cashier:': 'أمين الصندوق:',
  'Description 1': 'الوصف 1',
  'Description 2': 'الوصف 2',
  'Inventory Name': 'اسم الصنف',
  'Inventory Description': 'وصف الصنف',
  Attribute: 'الخاصية',
  Size: 'المقاس',
  'Regular Sales Price': 'سعر البيع العادي',
  'Dept Code': 'رمز القسم',
  'Vendor Code': 'رمز المورد',
  'Customer PO#': 'رقم طلب العميل',
  'Bill To: Company Name': 'فاتورة إلى: اسم الشركة',
  'Bill To: Full Name': 'فاتورة إلى: الاسم الكامل',
  'Bill To: Street': 'فاتورة إلى: الشارع',
  'Ship To: Company Name': 'شحن إلى: اسم الشركة',
  'Ship To: Full Name': 'شحن إلى: الاسم الكامل',
  'Ship To: Street': 'شحن إلى: الشارع',
  'Order Type and Number': 'نوع الطلب ورقمه',
  'Order Status:': 'حالة الطلب:',
  'Ordered:': 'تاريخ الطلب:',
  'Due': 'المتبقي',
  'Sold': 'المباع',
  'Balance Due information': 'الرصيد المستحق',
  'Deposit Balance information': 'رصيد العربون',
  'Total Qty Ordered:': 'إجمالي الكمية المطلوبة:',
  'Percent Unfilled:': 'نسبة غير المنفذ:',
  'Page': 'صفحة',
  'Printed:': 'تاريخ الطباعة:',
  'INSTRUCTIONS:': 'تعليمات:',
  'Customer Message': 'رسالة العميل',
  'Document Date and time': 'تاريخ ووقت المستند',
  'Order Date:': 'تاريخ الطلب:',
  'Ship Date:': 'تاريخ الشحن:',
  'Cancel Date:': 'تاريخ الإلغاء:',
  'Total:': 'الإجمالي:',
  'Subtotal': 'المجموع الفرعي',
  'Total': 'الإجمالي',
  'Reason:': 'السبب:',
  'Source:': 'المصدر:',
  'New Qty': 'الكمية الجديدة',
  'Old Qty': 'الكمية القديمة',
  'New Cost': 'التكلفة الجديدة',
  'Old Cost': 'التكلفة القديمة',
  'Cost Dif': 'فرق التكلفة',
  'Diff Qty': 'فرق الكمية',
  'Reversed Memo Message': 'رسالة المستند المعكوس',
  'Purchase Order #': 'رقم أمر الشراء',
  'Voucher type and #': 'نوع السند ورقمه',
  'Payee Name': 'اسم المستفيد',
  'Payee Address': 'عنوان المستفيد',
  'Terms:': 'الشروط:',
  'Invoice #': 'رقم الفاتورة',
  'Bill Date:': 'تاريخ الفاتورة:',
  'Freight': 'الشحن',
  'Fee': 'الرسوم',
  'Discount Name': 'اسم الخصم',
  'Discount Type': 'نوع الخصم',
  'Discount Start Date': 'تاريخ بداية الخصم',
  'Discount Stop Date': 'تاريخ نهاية الخصم',
  'Discount Status': 'حالة الخصم',
  'Quantity Sold': 'الكمية المباعة',
  'Discount Notes': 'ملاحظات الخصم',
  'Disc %': 'نسبة الخصم',
  'Type': 'النوع',
  'Serial #': 'الرقم التسلسلي',
  'Scan Seq #': 'رقم المسح',
  'Rewards Title': 'عنوان المكافآت',
  'Rewards Details': 'تفاصيل المكافآت',
  'Total Savings': 'إجمالي التوفير',
  'Total Sales Discounts': 'إجمالي خصومات المبيعات',
  'Total Rewards': 'إجمالي المكافآت',
  'Gift Card Balance': 'رصيد بطاقة الهدايا',
  'Card Name': 'اسم البطاقة',
  'Auth=': 'رقم التفويض',
  'Entry:': 'طريقة الإدخال:',
  'Reference #': 'رقم المرجع',
  'Merchant #': 'رقم التاجر',
  'Signature line': 'سطر التوقيع',
  'Previous Account Balance:': 'الرصيد السابق:',
  'Account Balance:': 'رصيد الحساب:',
  'Past Due:': 'متأخر:',
  'Ship Via': 'شحن عبر',
  'Tracking #': 'رقم التتبع',
  'Lookup': 'رمز البحث',
  'MSRP': 'سعر التجزئة المقترح',
  'New Price': 'السعر الجديد',
  'Old Price': 'السعر القديم',
  'Ordered': 'المطلوب',
  'Rcvd': 'المستلم',
  'Qty Ordered:': 'الكمية المطلوبة:',
  'Qty Received:': 'الكمية المستلمة:',
  'Qty Due:': 'الكمية المتبقية:',
  'Cost Code': 'رمز التكلفة',
  'Last Received Code': 'رمز آخر استلام',

  // Remaining captions observed in the 143 extracted templates. Group captions
  // (…Group) are layout sections in QBPOS; they are translated explicitly so no
  // field falls back to English in the Arabic report view.
  '123': 'رمز (123)',
  'Account #': 'رقم الحساب',
  Amount: 'المبلغ',
  'Amount before tip:': 'المبلغ قبل الإكرامية:',
  'Balance Outstanding:': 'الرصيد المستحق:',
  'Bill To: City, State  Zip': 'فاتورة إلى: المدينة، الولاية، الرمز البريدي',
  'Bill To: Phone 1': 'فاتورة إلى: الهاتف 1',
  'Bill To: Street 2': 'فاتورة إلى: الشارع 2',
  BillToGroup: 'مجموعة بيانات الفاتورة',
  Company: 'الشركة',
  'Credit Card Copy Message': 'رسالة نسخة بطاقة الائتمان',
  'Customer Order #': 'رقم طلب العميل',
  'Default Price': 'السعر الافتراضي',
  'Dept Name': 'اسم القسم',
  'Discount Reason': 'سبب الخصم',
  DocItemGroup: 'مجموعة أصناف المستند',
  'Due Date:': 'تاريخ الاستحقاق:',
  'E-Mail': 'البريد الإلكتروني',
  'Ext Disc $': 'إجمالي الخصم $',
  'From Order Type and Number': 'من نوع الطلب ورقمه',
  'Full Name': 'الاسم الكامل',
  'Full Shipping information': 'بيانات الشحن الكاملة',
  'Grand total information': 'بيانات الإجمالي العام',
  ItemGroup: 'مجموعة الأصناف',
  'Last Rcvd Code': 'رمز آخر استلام',
  'Member ID #': 'رقم عضوية العميل',
  'Memo type and num': 'نوع المذكرة ورقمها',
  'Ordered by:': 'طلب بواسطة:',
  'Orig Price': 'السعر الأصلي',
  'Payee Acct #': 'رقم حساب المستفيد',
  'Payee ATTN:': 'المستفيد — للانتباه:',
  'Payee Phone 1': 'هاتف المستفيد 1',
  'Payee Phone 2': 'هاتف المستفيد 2',
  PayeeHeadingGroup: 'مجموعة بيانات المستفيد',
  Payment: 'الدفع',
  'Payment on Account information': 'بيانات الدفع على الحساب',
  'Phone 1': 'الهاتف 1',
  'Phone 2': 'الهاتف 2',
  'PO Discount': 'خصم أمر الشراء',
  'PO Subtotal': 'المجموع الفرعي لأمر الشراء',
  'PO Total': 'إجمالي أمر الشراء',
  POSubtotalGroup: 'مجموعة مجاميع أمر الشراء',
  'Receipt Rewards Details line': 'سطر تفاصيل المكافآت',
  'Receipt Rewards Title line': 'سطر عنوان المكافآت',
  'Reprinted Receipt': 'إيصال معاد طباعته',
  'Reversed Receipt Message': 'رسالة إيصال معكوس',
  'Reversed Voucher Message': 'رسالة سند معكوس',
  RewardsDiscountGroup: 'مجموعة خصم المكافآت',
  RewardsEarnedGroup: 'مجموعة المكافآت المكتسبة',
  'Ship Address: City, State  Zip': 'عنوان الشحن: المدينة، الولاية، الرمز البريدي',
  'Ship Address: Street 2': 'عنوان الشحن: الشارع 2',
  'Ship Date': 'تاريخ الشحن',
  'Ship To Company': 'شحن إلى: الشركة',
  'Ship To Full Name': 'شحن إلى: الاسم الكامل',
  'Ship To: City, State  Zip': 'شحن إلى: المدينة، الولاية، الرمز البريدي',
  'Ship To: Phone 1': 'شحن إلى: الهاتف 1',
  'Ship To: Street 2': 'شحن إلى: الشارع 2',
  'Shipping Street': 'شارع الشحن',
  ShippingInformationGroup: 'مجموعة بيانات الشحن',
  ShipToGroup: 'مجموعة بيانات الشحن إليه',
  'Shortened Shipping information': 'بيانات الشحن المختصرة',
  SODepBalGroup: 'مجموعة رصيد العربون',
  SODepHistoryGroup: 'مجموعة سجل العربون',
  'Sold:': 'المباع:',
  SOSubtotalsGroup: 'مجموعة مجاميع أمر البيع',
  StoreHeadingGroup: 'مجموعة عنوان المتجر',
  Street: 'الشارع',
  SubtotalsGroup: 'مجموعة المجاميع الفرعية',
  SubtotalsGroup40: 'مجموعة المجاميع الفرعية (40)',
  'Tender amount information': 'بيانات مبلغ الدفع',
  'Tender credit card name': 'اسم بطاقة الائتمان للدفع',
  'Tender merchant information': 'بيانات التاجر للدفع',
  'Tender reference information': 'بيانات مرجع الدفع',
  'Tender signature line': 'سطر توقيع الدفع',
  'Tender signature memo': 'مذكرة توقيع الدفع',
  TenderDetailGroup: 'مجموعة تفاصيل الدفع',
  TenderDetailGroup40: 'مجموعة تفاصيل الدفع (40)',
  TenderedGroup: 'مجموعة المبالغ المدفوعة',
  TenderPOAGroup: 'مجموعة الدفع على الحساب',
  'Tip Amount (to be filled in):': 'مبلغ الإكرامية (يُملأ يدوياً):',
  'Total Deposit Taken:': 'إجمالي العربون المحصل:',
  'Total with Tip (to be filled in):': 'الإجمالي مع الإكرامية (يُملأ يدوياً):',
  UPC: 'رمز UPC',
  'Vendor ATTN:': 'المورد — للانتباه:',
  'Vendor Name': 'اسم المورد',
  'Vendor: City, State  Zip': 'المورد: المدينة، الولاية، الرمز البريدي',
  VendorHeadingGroup: 'مجموعة بيانات المورد',
  'Voucher Discount': 'خصم السند',
  'Voucher Fee': 'رسوم السند',
  'Voucher Freight': 'شحن السند',
  'Voucher Subtotal': 'المجموع الفرعي للسند',
  'Voucher: City, State  Zip': 'السند: المدينة، الولاية، الرمز البريدي',
  VoucherSubtotalGroup: 'مجموعة المجموع الفرعي للسند',
};

function toIdentifier(value) {
  return value.replace(/[^A-Za-z0-9_$]/g, '_');
}

function quote(value) {
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

const index = JSON.parse(readFileSync(INDEX_PATH, 'utf8'));
const grouped = new Map();
for (const template of index) {
  const schema = template.schema;
  if (!grouped.has(schema)) grouped.set(schema, []);
  grouped.get(schema).push(template);
}

const schemas = [...grouped.keys()].sort((a, b) => a.localeCompare(b));
const lines = [];
lines.push('/**');
lines.push(' * @license');
lines.push(' * SPDX-License-Identifier: Apache-2.0');
lines.push(' *');
lines.push(' * AUTO-GENERATED by scripts/qbpos-generate-report-definitions.mjs from the');
lines.push(' * byte-exact QBPOS design.storage template index. Do not edit by hand.');
lines.push(' */');
lines.push('');
lines.push('export interface QbposReportField {');
lines.push('  readonly key: string;');
lines.push('  readonly label: string;');
lines.push('  readonly labelAr: string;');
lines.push('}');
lines.push('');
lines.push('export interface QbposReportDefinition {');
lines.push('  readonly schema: string;');
lines.push('  readonly label: string;');
lines.push('  readonly labelAr: string;');
lines.push('  readonly templateCount: number;');
lines.push('  readonly fields: readonly QbposReportField[];');
lines.push('}');
lines.push('');
lines.push('export const QBPOS_REPORT_SCHEMAS = {');
for (const schema of schemas) {
  const templates = grouped.get(schema);
  const reportNameAr = REPORT_NAMES_AR[schema] || schema;

  // QBPOS ships several layout variants per document type (e.g. 10 Receipt
  // templates). A report definition must expose the union of every field any
  // variant can print, deduplicated by field key with the first caption kept.
  const unionFields = new Map();
  for (const template of templates) {
    for (const [fieldKey, meta] of Object.entries(template.fields || {})) {
      if (!unionFields.has(fieldKey)) {
        unionFields.set(fieldKey, meta.caption || fieldKey);
      }
    }
  }

  lines.push(`  ${toIdentifier(schema)}: {`);
  lines.push(`    schema: ${quote(schema)},`);
  lines.push(`    label: ${quote(schema)},`);
  lines.push(`    labelAr: ${quote(reportNameAr)},`);
  lines.push(`    templateCount: ${templates.length},`);
  lines.push('    fields: [');
  for (const [fieldKey, caption] of unionFields) {
    const labelAr = FIELD_LABELS_AR[caption] || FIELD_LABELS_AR[fieldKey] || caption;
    lines.push(`      { key: ${quote(fieldKey)}, label: ${quote(caption)}, labelAr: ${quote(labelAr)} },`);
  }
  lines.push('    ],');
  lines.push('  },');
}
lines.push('} as const satisfies Record<string, QbposReportDefinition>;');
lines.push('');
lines.push('export const QBPOS_REPORT_KEYS = Object.keys(QBPOS_REPORT_SCHEMAS) as QbposReportKey[];');
lines.push('');
lines.push('export type QbposReportKey = keyof typeof QBPOS_REPORT_SCHEMAS;');
lines.push('export type QbposReport = (typeof QBPOS_REPORT_SCHEMAS)[QbposReportKey];');
lines.push('');
lines.push('export function getQbposReportDefinition(key: string): QbposReportDefinition | undefined {');
lines.push('  return (QBPOS_REPORT_SCHEMAS as Record<string, QbposReportDefinition>)[key];');
lines.push('}');
lines.push('');
lines.push('export function listQbposReports(): readonly QbposReportDefinition[] {');
lines.push('  return Object.values(QBPOS_REPORT_SCHEMAS);');
lines.push('}');
lines.push('');

writeFileSync(OUT_PATH, lines.join('\n'), 'utf8');
console.log(`Generated ${OUT_PATH}: ${schemas.length} schemas, ${index.length} templates.`);
