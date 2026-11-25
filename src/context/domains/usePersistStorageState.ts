/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { WorkspaceMode } from '../../lib/types';
import {
  publishPersistResult,
  subscribePersistRetry,
} from '../../lib/persist-events';
import {
  persistCompanyScopedSlice,
  persistStorageValue,
} from '../pos-storage-helpers';

export interface UsePersistCompanyScopedSliceOptions<T> {
  value: T;
  workspaceMode: WorkspaceMode;
  currentCompanyId: string;
  prodBaseKey: string;
  practiceKey?: string;
  mirrorGlobalProdKey?: boolean;
  onAfterPersist?: (value: T) => void;
}

/**
 * Unified hook that persists a company-scoped (or practice-mode) state slice to `localStorage`
 * and optionally triggers a secondary side-effect (such as SQLite outbox or currency helper sync).
 */
export function usePersistCompanyScopedSlice<T>({
  value,
  workspaceMode,
  currentCompanyId,
  prodBaseKey,
  practiceKey,
  mirrorGlobalProdKey = true,
  onAfterPersist,
}: UsePersistCompanyScopedSliceOptions<T>): void {
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => subscribePersistRetry(() => setRetryToken((token) => token + 1)), []);

  useEffect(() => {
    const result = persistCompanyScopedSlice({
      value,
      workspaceMode,
      currentCompanyId,
      prodBaseKey,
      practiceKey,
      mirrorGlobalProdKey,
    });
    publishPersistResult(result);
    if (onAfterPersist) {
      onAfterPersist(value);
    }
  }, [
    value,
    workspaceMode,
    currentCompanyId,
    prodBaseKey,
    practiceKey,
    mirrorGlobalProdKey,
    retryToken,
  ]);
}

export interface UsePersistStorageValueOptions<T> {
  rawString?: boolean;
  enabled?: boolean;
  onAfterPersist?: (value: T) => void;
}

/**
 * Unified hook that persists a standalone key/value to `localStorage`.
 */
export function usePersistStorageValue<T>(
  key: string,
  value: T,
  options?: UsePersistStorageValueOptions<T>
): void {
  const rawString = options?.rawString;
  const enabled = options?.enabled;
  const onAfterPersist = options?.onAfterPersist;
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => subscribePersistRetry(() => setRetryToken((token) => token + 1)), []);

  useEffect(() => {
    const result = persistStorageValue(key, value, { rawString, enabled });
    if (enabled !== false) {
      publishPersistResult(result);
    }
    if (enabled !== false && onAfterPersist) {
      onAfterPersist(value);
    }
  }, [key, value, rawString, enabled, retryToken]);
}
