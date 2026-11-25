export const PERSIST_OUTCOMES = {
  OK: 'ok',
  PARTIAL: 'partial',
  FAILED: 'failed',
  SKIPPED: 'skipped',
} as const;
export type PersistOutcome = (typeof PERSIST_OUTCOMES)[keyof typeof PERSIST_OUTCOMES];

export const PERSIST_ERROR_KINDS = {
  NONE: 'none',
  QUOTA: 'quota',
  UNKNOWN: 'unknown',
} as const;
export type PersistErrorKind =
  (typeof PERSIST_ERROR_KINDS)[keyof typeof PERSIST_ERROR_KINDS];

export interface PersistResult {
  ok: boolean;
  outcome: PersistOutcome;
  key: string;
  mirrorKey?: string;
  bytes: number;
  errorKind: PersistErrorKind;
  errorMessage?: string;
  at: string;
}

export interface BuildPersistResultParams {
  ok: boolean;
  outcome: PersistOutcome;
  key: string;
  mirrorKey?: string;
  bytes: number;
  errorKind: PersistErrorKind;
  errorMessage?: string;
  at: string;
}

interface ErrorWithCode {
  code?: unknown;
}

function isErrorWithCode(value: unknown): value is ErrorWithCode {
  return typeof value === 'object' && value !== null && 'code' in value;
}

export function classifyPersistError(error: unknown): PersistErrorKind {
  if (error instanceof Error && error.name === 'QuotaExceededError') {
    return PERSIST_ERROR_KINDS.QUOTA;
  }
  if (isErrorWithCode(error)) {
    const code = String(error.code);
    if (code === '22' || code === '1014') {
      return PERSIST_ERROR_KINDS.QUOTA;
    }
  }
  return PERSIST_ERROR_KINDS.UNKNOWN;
}

export function estimateSerializedBytes(serialized: string): number {
  if (typeof TextEncoder === 'undefined') {
    return serialized.length;
  }
  return new TextEncoder().encode(serialized).length;
}

export function buildPersistResult(params: BuildPersistResultParams): PersistResult {
  return {
    ok: params.ok,
    outcome: params.outcome,
    key: params.key,
    mirrorKey: params.mirrorKey,
    bytes: params.bytes,
    errorKind: params.errorKind,
    errorMessage: params.errorMessage,
    at: params.at,
  };
}
