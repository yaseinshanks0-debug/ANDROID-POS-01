/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useCashLedger } from '../../context/CashLedgerContext';
import { usePOS } from '../../context/POSContext';
import { getTranslation } from '../../lib/translations';
import { APP_LANGUAGES } from '../../lib/types';
import { useLedgerSync } from './useLedgerSync';

export const CashSafeView: React.FC = () => {
  useLedgerSync();
  const { movements } = useCashLedger();
  const { settings } = usePOS();
  const t = getTranslation(settings.language);

  return (
    <section
      dir={settings.language === APP_LANGUAGES.AR ? 'rtl' : 'ltr'}
      className="flex-1 overflow-y-auto p-4 sm:p-6"
      data-testid="cash-safe-view"
    >
      <h1 className="text-lg font-semibold text-amber-300">{t.cashSafe}</h1>
      {movements.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-400">
          لا توجد حركات مسجّلة في الخزنة أو البنك بعد.
        </p>
      ) : (
        <p className="mt-4 text-sm text-neutral-400">
          عدد الحركات المسجّلة: {movements.length}
        </p>
      )}
    </section>
  );
};
