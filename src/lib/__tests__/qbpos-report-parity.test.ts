/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QBPOS_REPORT_SCHEMAS,
  QBPOS_REPORT_KEYS,
  getQbposReportDefinition,
  listQbposReports,
} from '../qbpos-report-definitions.ts';

/** The 17 RPRO_REPORT schemas in docs/qbpos/02-report-definitions.md (143 templates). */
const DOC_SCHEMAS = [
  'CostMemo', 'Coupon', 'CustomerIDTag', 'CustomerTag', 'Discount',
  'DiscountTag', 'InventoryTag', 'Layaway', 'MarkDownTag', 'PO',
  'QtyMemo', 'Receipt', 'SalesOrder', 'ShippingLabel', 'Voucher',
  'WebOrder', 'WorkOrder',
] as const;

test('every QBPOS report schema from the extracted definitions has a typed definition with fields', () => {
  for (const schema of DOC_SCHEMAS) {
    const definition = QBPOS_REPORT_SCHEMAS[schema];
    assert.ok(definition, `missing QBPOS report definition for schema "${schema}"`);
    assert.ok(definition.fields.length > 0, `${schema} must have a non-empty field list`);
    assert.ok(definition.templateCount > 0, `${schema} must record its template count`);
    assert.ok(definition.label.length > 0, `${schema} must have a non-empty English label`);
  }
});

test('QBPOS_REPORT_KEYS is the exact extracted schema set and listQbposReports exposes all of them', () => {
  assert.deepEqual([...QBPOS_REPORT_KEYS].sort(), [...DOC_SCHEMAS].sort());
  const listed = listQbposReports();
  assert.equal(listed.length, DOC_SCHEMAS.length);
  assert.deepEqual(
    listed.map((r) => r.schema).sort(),
    [...DOC_SCHEMAS].sort()
  );
});

test('getQbposReportDefinition resolves known schemas and rejects unknown ones', () => {
  assert.equal(getQbposReportDefinition('Receipt')?.fields.length, QBPOS_REPORT_SCHEMAS.Receipt.fields.length);
  assert.equal(getQbposReportDefinition('Receipt')?.schema, 'Receipt');
  assert.equal(getQbposReportDefinition('NotARealReport'), undefined);
});

test('Receipt definition preserves the QBPOS receipt field set (subtotal, tax, tender, rewards)', () => {
  const receipt = QBPOS_REPORT_SCHEMAS.Receipt;
  const fieldKeys: readonly string[] = receipt.fields.map((field) => field.key);
  for (const required of [
    'StoreHeading1', 'Desc1', 'Qty', 'InvcItemPrc', 'ExtPrc',
    'ReceiptTotal_SubtotalLine40', 'ReceiptTotal_TaxLine40',
    'ReceiptTotal_GrandTotalLine40', 'Tendered', 'Change',
  ]) {
    assert.ok(fieldKeys.includes(required), `Receipt template must contain field "${required}"`);
  }
});
