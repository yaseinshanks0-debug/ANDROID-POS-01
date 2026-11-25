import type { PersistResult } from './persist-result';

export const PERSIST_EVENTS = {
  RESULT: 'pos-local-persist-result',
  RETRY: 'pos-local-persist-retry',
} as const;
export type PersistEventName = (typeof PERSIST_EVENTS)[keyof typeof PERSIST_EVENTS];

export type PersistResultListener = (result: PersistResult) => void;
export type PersistRetryListener = () => void;

const resultListeners = new Set<PersistResultListener>();
const retryListeners = new Set<PersistRetryListener>();

export function publishPersistResult(result: PersistResult): void {
  for (const listener of Array.from(resultListeners)) {
    listener(result);
  }
}

export function subscribePersistResult(listener: PersistResultListener): () => void {
  resultListeners.add(listener);
  return () => {
    resultListeners.delete(listener);
  };
}

export function requestPersistRetry(): void {
  for (const listener of Array.from(retryListeners)) {
    listener();
  }
}

export function subscribePersistRetry(listener: PersistRetryListener): () => void {
  retryListeners.add(listener);
  return () => {
    retryListeners.delete(listener);
  };
}
