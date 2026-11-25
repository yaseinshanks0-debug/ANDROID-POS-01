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

export const PERSIST_STATUS_ACTIONS = {
  RESULT: 'result',
  RETRY: 'retry',
  CLEAR: 'clear',
} as const;

export interface PersistStatusActionResult {
  type: typeof PERSIST_STATUS_ACTIONS.RESULT;
  result: PersistResult;
}

export interface PersistStatusActionRetry {
  type: typeof PERSIST_STATUS_ACTIONS.RETRY;
}

export interface PersistStatusActionClear {
  type: typeof PERSIST_STATUS_ACTIONS.CLEAR;
}

export type PersistStatusAction =
  | PersistStatusActionResult
  | PersistStatusActionRetry
  | PersistStatusActionClear;

export interface PersistStatusState {
  lastResultByKey: Readonly<Record<string, PersistResult>>;
  retryToken: number;
}

export const INITIAL_PERSIST_STATUS: PersistStatusState = {
  lastResultByKey: {},
  retryToken: 0,
};

export function clearPersistStatus(_state: PersistStatusState): PersistStatusState {
  return INITIAL_PERSIST_STATUS;
}

export function reducePersistStatus(
  state: PersistStatusState,
  action: PersistStatusAction
): PersistStatusState {
  if (action.type === PERSIST_STATUS_ACTIONS.CLEAR) {
    return clearPersistStatus(state);
  }
  if (action.type === PERSIST_STATUS_ACTIONS.RETRY) {
    return {
      lastResultByKey: state.lastResultByKey,
      retryToken: state.retryToken + 1,
    };
  }
  return {
    lastResultByKey: {
      ...state.lastResultByKey,
      [action.result.key]: action.result,
    },
    retryToken: state.retryToken,
  };
}

export function buildPersistStatusMessage(
  state: PersistStatusState,
  isAr: boolean
): string | null {
  const results = Object.values(state.lastResultByKey);
  const failed = results.find((result) => result.outcome === PERSIST_OUTCOMES.FAILED);
  if (failed) {
    const reason =
      failed.errorKind === PERSIST_ERROR_KINDS.QUOTA
        ? isAr
          ? 'السعة غير كافية.'
          : 'Storage quota is full.'
        : isAr
        ? 'خطأ غير متوقع.'
        : 'Unexpected error.';
    return isAr
      ? `تعذّر حفظ البيانات محلياً (${failed.key}). ${reason}`
      : `Local save failed (${failed.key}). ${reason}`;
  }

  const partial = results.find((result) => result.outcome === PERSIST_OUTCOMES.PARTIAL);
  if (partial) {
    const mirrorKey = partial.mirrorKey || partial.key;
    return isAr
      ? `تم حفظ بيانات الشركة، لكن تعذّر تحديث النسخة العامة (${mirrorKey}).`
      : `Company data was saved, but the global mirror could not be updated (${mirrorKey}).`;
  }

  const successful = results.filter((result) => result.outcome === PERSIST_OUTCOMES.OK);
  if (successful.length === 0) {
    return null;
  }
  const latest = successful.reduce((current, candidate) =>
    candidate.at >= current.at ? candidate : current
  );
  return isAr
    ? `آخر حفظ ناجح: ${latest.bytes} بايت.`
    : `Last successful save: ${latest.bytes} bytes.`;
}
