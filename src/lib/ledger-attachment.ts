/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const LEDGER_ATTACHMENT_MIME_TYPES = {
  PNG: 'image/png',
  JPEG: 'image/jpeg',
  WEBP: 'image/webp',
} as const;
export type LedgerAttachmentMimeType =
  (typeof LEDGER_ATTACHMENT_MIME_TYPES)[keyof typeof LEDGER_ATTACHMENT_MIME_TYPES];

export const MAX_LEDGER_ATTACHMENT_BYTES = 512 * 1024;

export interface LedgerAttachmentValidation {
  ok: boolean;
  errorAr?: string;
}

/** Pure guard: callers pass the file size and MIME type, never a browser File. */
export function validateLedgerAttachment(
  sizeBytes: number,
  mimeType: string
): LedgerAttachmentValidation {
  if (!Number.isFinite(sizeBytes) || sizeBytes < 0) {
    return { ok: false, errorAr: 'حجم الصورة غير صالح' };
  }
  if (sizeBytes > MAX_LEDGER_ATTACHMENT_BYTES) {
    return { ok: false, errorAr: 'حجم الصورة يتجاوز الحد المسموح به 512 كيلوبايت' };
  }
  const isSupported = Object.values(LEDGER_ATTACHMENT_MIME_TYPES).some(
    (supported) => supported === mimeType
  );
  if (!isSupported) {
    return { ok: false, errorAr: 'صيغة الصورة غير مدعومة' };
  }
  return { ok: true };
}
