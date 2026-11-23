/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createUniqueProductId,
  normalizeRestoredProducts,
} from '../inventory-rules';
import { Product } from '../types';

const MIXED_ARABIC_NAME = 'حناء خليجية Henna 500g';
const MIXED_ARABIC_DESCRIPTION = 'وصف عربي كامل مع 123 ومixed latin words';

function makeProduct(overrides: Partial<Product> & Pick<Product, 'id' | 'sku'>): Product {
  return {
    name: 'Artisan Arabic Coffee 500g',
    nameAr: 'قهوة عربية فاخرة 500 جرام',
    barcode: '628100000101',
    category: 'General',
    costPrice: 1000,
    sellingPrice: 1500,
    priceCurrency: 'SDG',
    stock: 0,
    minStockAlert: 5,
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('normalizeRestoredProducts collapses exact duplicate backup records to one identity', () => {
  const duplicates = Array.from({ length: 33 }, () =>
    makeProduct({ id: 'prod-coffee-1', sku: 'COF-500' })
  );
  const products = normalizeRestoredProducts(duplicates);

  assert.equal(products.length, 1);
  assert.equal(products[0].id, 'prod-coffee-1');
  assert.equal(products[0].nameAr, 'قهوة عربية فاخرة 500 جرام');
});

test('normalizeRestoredProducts keeps distinct products even when backup reuses their id', () => {
  const products = normalizeRestoredProducts([
    makeProduct({ id: 'prod-dupe', sku: 'SKU-A', name: 'First' }),
    makeProduct({ id: 'prod-dupe', sku: 'SKU-B', name: 'Second' }),
  ]);

  assert.equal(products.length, 2);
  assert.notEqual(products[0].id, products[1].id);
  assert.deepEqual(
    products.map((p) => p.sku).sort(),
    ['SKU-A', 'SKU-B']
  );
});

test('normalizeRestoredProducts assigns sequential serial numbers to legacy records', () => {
  const products = normalizeRestoredProducts([
    makeProduct({ id: 'legacy-a', sku: 'A' }),
    makeProduct({ id: 'legacy-b', sku: 'B', serialNumber: 10 }),
  ]);

  assert.equal(products[0].serialNumber, 1);
  assert.equal(products[0].customFields?.serialNumber, 1);
  assert.equal(products[1].serialNumber, 10);
});

test('arabic-product-name-roundtrip: mixed Arabic/Latin name and description survive untouched', () => {
  const [product] = normalizeRestoredProducts([
    makeProduct({
      id: 'prod-arabic',
      sku: 'AR-1',
      name: MIXED_ARABIC_NAME,
      nameAr: MIXED_ARABIC_NAME,
      description: MIXED_ARABIC_DESCRIPTION,
      descriptionAr: MIXED_ARABIC_DESCRIPTION,
    }),
  ]);

  assert.equal(product.name, MIXED_ARABIC_NAME);
  assert.equal(product.nameAr, MIXED_ARABIC_NAME);
  assert.equal(product.description, MIXED_ARABIC_DESCRIPTION);
  assert.equal(product.descriptionAr, MIXED_ARABIC_DESCRIPTION);
});

test('createUniqueProductId never collides with an existing product id', () => {
  const existing = ['prod-1000', 'prod-1000-abc123'];
  const first = createUniqueProductId(existing, 1000, 'abc123');
  assert.equal(first, 'prod-1000-abc123-2');

  const second = createUniqueProductId([...existing, first], 1000, 'abc123');
  assert.equal(second, 'prod-1000-abc123-3');
});
