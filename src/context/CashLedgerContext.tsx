/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  CASH_MOVEMENT_KINDS,
  createCashMovement,
  mergeMovementsById,
  movementUsdAmount,
  normalizeCashLedgerState,
} from '../lib/cash-ledger';
import type { CashMovement, NewCashMovementInput } from '../lib/cash-ledger';
import type { WorkspaceMode } from '../lib/types';
import { usePOS } from './POSContext';
import {
  getCompanyStorageKey,
  PRACTICE_STORAGE_KEYS,
  STORAGE_KEYS,
} from './pos-storage-helpers';
import { usePersistCompanyScopedSlice } from './domains/usePersistStorageState';

export interface CashLedgerContextValue {
  movements: CashMovement[];
  recordMovement: (input: NewCashMovementInput) => void;
  recordMovements: (inputs: readonly NewCashMovementInput[]) => void;
  openingBalanceUsd: number;
}

export const CashLedgerContext = createContext<CashLedgerContextValue | null>(null);

// POSContext supplies currentCompanyId at runtime but omits it from POSContextType.
type PosScope = ReturnType<typeof usePOS> & { currentCompanyId?: string };

interface CashLedgerScopeProviderProps {
  children: ReactNode;
  workspaceMode: WorkspaceMode;
  currentCompanyId: string;
}

/**
 * Fresh-company only: hydrate from the key owned by the active scope. There is no
 * migration, global-key fallback or invented rate; normalizeCashLedgerState filters.
 */
function loadMovements(
  workspaceMode: WorkspaceMode,
  currentCompanyId: string
): CashMovement[] {
  try {
    const key =
      workspaceMode === 'PRACTICE'
        ? PRACTICE_STORAGE_KEYS.CASH_LEDGER
        : getCompanyStorageKey(STORAGE_KEYS.CASH_LEDGER, currentCompanyId);
    const raw = localStorage.getItem(key);
    return normalizeCashLedgerState(raw ? JSON.parse(raw) : []);
  } catch {
    return [];
  }
}

function CashLedgerScopeProvider({
  children,
  workspaceMode,
  currentCompanyId,
}: CashLedgerScopeProviderProps) {
  const [movements, setMovements] = useState<CashMovement[]>(() =>
    loadMovements(workspaceMode, currentCompanyId)
  );

  usePersistCompanyScopedSlice({
    value: movements,
    workspaceMode,
    currentCompanyId,
    prodBaseKey: STORAGE_KEYS.CASH_LEDGER,
    practiceKey: PRACTICE_STORAGE_KEYS.CASH_LEDGER,
    mirrorGlobalProdKey: false,
  });

  const recordMovements = useCallback(
    (inputs: readonly NewCashMovementInput[]) => {
      if (inputs.length === 0) return;
      const created = inputs.map((input) => createCashMovement(input));
      setMovements((current) => mergeMovementsById(current, created));
    },
    []
  );

  const recordMovement = useCallback(
    (input: NewCashMovementInput) => recordMovements([input]),
    [recordMovements]
  );

  // Spec decision #5: opening capital keeps each movement's own historical rate.
  const openingBalanceUsd = useMemo(
    () =>
      movements.reduce(
        (total, movement) =>
          movement.kind === CASH_MOVEMENT_KINDS.OPENING_BALANCE
            ? total + movementUsdAmount(movement)
            : total,
        0
      ),
    [movements]
  );

  const value = useMemo<CashLedgerContextValue>(
    () => ({ movements, recordMovement, recordMovements, openingBalanceUsd }),
    [movements, recordMovement, recordMovements, openingBalanceUsd]
  );

  return (
    <CashLedgerContext.Provider value={value}>
      {children}
    </CashLedgerContext.Provider>
  );
}

export function CashLedgerProvider({ children }: { children: ReactNode }) {
  const pos: PosScope = usePOS();
  const { workspaceMode } = pos;
  const runtimeCompanyId = pos.currentCompanyId;
  const currentCompanyId =
    runtimeCompanyId && runtimeCompanyId.trim().length > 0
      ? runtimeCompanyId
      : 'comp-unscoped';

  // A new scope mounts a fresh provider: no old company's movements can be
  // persisted into the new company's key, and practice stays fully isolated.
  return (
    <CashLedgerScopeProvider
      key={`${workspaceMode}:${currentCompanyId}`}
      workspaceMode={workspaceMode}
      currentCompanyId={currentCompanyId}
    >
      {children}
    </CashLedgerScopeProvider>
  );
}

export function useCashLedger(): CashLedgerContextValue {
  const context = useContext(CashLedgerContext);
  if (!context) {
    throw new Error('يجب استخدام دفتر النقد داخل مزوّد الدفتر فقط');
  }
  return context;
}
