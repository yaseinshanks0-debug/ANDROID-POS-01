import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCT_IMAGE_ERROR_CODES,
  PRODUCT_IMAGE_LIMITS,
  validateProductImageDataUrl,
} from '../product-image-limits';

test('validateProductImageDataUrl accepts a compact image data URL', () => {
  const result = validateProductImageDataUrl('data:image/webp;base64,AAAA');
  assert.equal(result.ok, true);
  assert.equal(result.bytes, 27);
  assert.equal(result.errorCode, undefined);
});

test('validateProductImageDataUrl rejects an inline image above the hard byte limit', () => {
  const oversized = `data:image/webp;base64,${'A'.repeat(512 * 1024)}`;
  const result = validateProductImageDataUrl(oversized);
  assert.equal(result.ok, false);
  assert.equal(result.errorCode, PRODUCT_IMAGE_ERROR_CODES.TOO_LARGE);
  assert.ok(result.bytes > PRODUCT_IMAGE_LIMITS.MAX_DATA_URL_BYTES);
});

test('validateProductImageDataUrl rejects text that is not an image data URL', () => {
  const result = validateProductImageDataUrl('https://example.com/product.png');
  assert.equal(result.ok, false);
  assert.equal(result.errorCode, PRODUCT_IMAGE_ERROR_CODES.INVALID_FORMAT);
});

test('validateProductImageDataUrl treats an empty image as valid with zero bytes', () => {
  const result = validateProductImageDataUrl('');
  assert.equal(result.ok, true);
  assert.equal(result.bytes, 0);
});
