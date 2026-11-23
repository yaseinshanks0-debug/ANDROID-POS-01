/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getTranslation } from '../translations.ts';
import { normalizeRestoredProducts } from '../inventory-rules.ts';
import {
  listQbposReports,
  type QbposReportField,
} from '../qbpos-report-definitions.ts';
import type { Product } from '../types.ts';

const ARABIC_RE = /[\u0600-\u06FF]/;

test('arabic-product-name-roundtrip: a mixed Arabic product name survives save → load → display unchanged', () => {
  const name = 'حناء خليجية 500g';
  const description = 'عبوة حناء خليجية طبيعية — Henna 500g';
  const saved: Product = {
    id: 'prod-arabic-roundtrip',
    name,
    nameAr: name,
    description,
    descriptionAr: description,
    sku: 'AR-500',
    barcode: '6281000000500',
    category: 'عناية شخصية',
    costPrice: 5,
    sellingPrice: 12,
    stock: 9,
    minStockAlert: 1,
    updatedAt: '2026-11-23T10:00:00.000Z',
  };

  // Backup/restore serializes the store state; normalizeRestoredProducts must not
  // truncate, strip diacritics, or split the Arabic/Latin mixed value.
  const persisted = JSON.parse(JSON.stringify([saved])) as Product[];
  const loaded = normalizeRestoredProducts(persisted);

  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].name, name);
  assert.equal(loaded[0].nameAr, name);
  assert.equal(loaded[0].description, description);
  assert.equal(loaded[0].descriptionAr, description);
  assert.equal(loaded[0].category, 'عناية شخصية');
});

test('every QBPOS report has a non-empty Arabic report label', () => {
  for (const report of listQbposReports()) {
    assert.ok(report.labelAr.length > 0, `${report.schema} must have an Arabic label`);
    assert.ok(ARABIC_RE.test(report.labelAr), `${report.schema} Arabic label must contain Arabic text`);
  }
});

test('every QBPOS report field has an Arabic label (no English fallback)', () => {
  const untranslated: string[] = [];
  for (const report of listQbposReports()) {
    for (const field of report.fields as readonly QbposReportField[]) {
      if (!ARABIC_RE.test(field.labelAr)) {
        untranslated.push(`${report.schema}.${field.key} ("${field.label}")`);
      }
    }
  }
  assert.deepEqual(
    untranslated,
    [],
    `QBPOS fields missing an Arabic label: ${untranslated.slice(0, 20).join(', ')}${untranslated.length > 20 ? ` … +${untranslated.length - 20} more` : ''}`
  );
});

test('core POS screens keep their Arabic translations and key parity with English', () => {
  const en = getTranslation('en') as unknown as Record<string, string>;
  const ar = getTranslation('ar') as unknown as Record<string, string>;
  const missing = Object.keys(en).filter((key) => !(key in ar));
  assert.deepEqual(missing, [], `Arabic UI is missing translation keys: ${missing.join(', ')}`);
  assert.equal(ar.products, 'المنتجات');
  assert.equal(ar.reports, 'التقارير');
});

test('report tables use logical alignment and the QBPOS section follows the UI direction', () => {
  const source = readFileSync(
    new URL('../../components/reports/ReportsView.tsx', import.meta.url),
    'utf8'
  );
  assert.equal(
    /className="[^"]*\btext-(?:left|right)\b/.test(source),
    false,
    'ReportsView must use logical text-start/text-end so report columns flip in RTL'
  );
  const qbposSection = source.slice(source.indexOf('QBPOS Report & Document Templates') - 400);
  assert.ok(
    qbposSection.includes("dir={isAr ? 'rtl' : 'ltr'}"),
    'the QBPOS report list and field detail must follow the active language direction'
  );
});
