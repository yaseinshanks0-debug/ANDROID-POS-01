export const PRODUCT_IMAGE_LIMITS = {
  MAX_DATA_URL_BYTES: 512 * 1024,
} as const;

export const PRODUCT_IMAGE_ERROR_CODES = {
  TOO_LARGE: 'PRODUCT_IMAGE_TOO_LARGE',
  INVALID_FORMAT: 'PRODUCT_IMAGE_INVALID_FORMAT',
} as const;
export type ProductImageErrorCode =
  (typeof PRODUCT_IMAGE_ERROR_CODES)[keyof typeof PRODUCT_IMAGE_ERROR_CODES];

export interface ProductImageValidationResult {
  ok: boolean;
  bytes: number;
  errorCode?: ProductImageErrorCode;
}

import { estimateSerializedBytes } from './persist-result';

export function validateProductImageDataUrl(dataUrl?: string): ProductImageValidationResult {
  if (!dataUrl) {
    return { ok: true, bytes: 0 };
  }

  const bytes = estimateSerializedBytes(dataUrl);
  if (!dataUrl.startsWith('data:image/')) {
    return { ok: false, bytes, errorCode: PRODUCT_IMAGE_ERROR_CODES.INVALID_FORMAT };
  }
  if (bytes > PRODUCT_IMAGE_LIMITS.MAX_DATA_URL_BYTES) {
    return { ok: false, bytes, errorCode: PRODUCT_IMAGE_ERROR_CODES.TOO_LARGE };
  }
  return { ok: true, bytes };
}
