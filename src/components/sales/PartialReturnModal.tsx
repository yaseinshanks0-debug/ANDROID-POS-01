/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { usePOS } from '../../context/POSContext';
import { formatCurrency } from '../../lib/pos-calculations';
import { getReturnableSaleItems } from '../../lib/return-calculations';
import { Transaction } from '../../lib/types';
import { AppModal } from '../ui/AppModal';
import { TactileButton } from '../ui/TactileButton';
import { AlertCircle, PackageCheck, RotateCcw } from 'lucide-react';

interface PartialReturnModalProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export const PartialReturnModal: React.FC<PartialReturnModalProps> = ({
  transaction,
  onClose,
}) => {
  const { returnSaleItems, settings, transactions } = usePOS();
  const isAr = settings.language === 'ar';
  const liveTransaction = transaction
    ? transactions.find((item) => item.id === transaction.id) || transaction
    : null;
  const displayCurrency = liveTransaction?.currency || settings.currency;

  const returnableItems = useMemo(
    () => (liveTransaction ? getReturnableSaleItems(liveTransaction) : []),
    [liveTransaction]
  );
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!transaction) return;
    setQuantities({});
    setReason('');
    setError(null);
    setIsSubmitting(false);
  }, [transaction?.id]);

  const selectedLines = useMemo(() => {
    return returnableItems
      .map((item) => {
        const raw = quantities[item.productId];
        const quantity = Number(raw);
        return {
          item,
          quantity: Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 0,
        };
      })
      .filter((line) => line.quantity > 0);
  }, [returnableItems, quantities]);

  const refundPreview = useMemo(
    () =>
      selectedLines.reduce(
        (sum, line) => sum + line.quantity * line.item.billedUnitPrice,
        0
      ),
    [selectedLines]
  );

  const hasInvalidQuantity = selectedLines.some(
    (line) => line.quantity > line.item.remainingQuantity
  );
  const hasSelection = selectedLines.length > 0 && !hasInvalidQuantity;

  const handleSubmit = () => {
    if (!transaction || !hasSelection) {
      setError(
        isAr
          ? 'حدد كمية صحيحة لكل صنف قبل تنفيذ الاسترجاع.'
          : 'Select a valid quantity for each item before returning.'
      );
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const result = returnSaleItems({
      transactionId: transaction.id,
      items: selectedLines.map((line) => ({
        productId: line.item.productId,
        quantity: line.quantity,
      })),
      reason: reason.trim() || undefined,
    });
    setIsSubmitting(false);
    if (!result.ok) {
      setError(result.error || (isAr ? 'تعذر تنفيذ الاسترجاع.' : 'Return failed.'));
      return;
    }
    onClose();
  };

  return (
    <AppModal
      isOpen={Boolean(transaction)}
      onClose={onClose}
      title={isAr ? 'استرجاع جزئي للفاتورة' : 'Partial Invoice Return'}
      description={
        transaction
          ? `${isAr ? 'الفاتورة' : 'Invoice'} ${transaction.id}`
          : undefined
      }
      maxWidth="lg"
    >
      <div className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-200">
          {isAr
            ? 'حدد الأصناف والكميات المرتجعة. تُعاد الكمية إلى المخزون ويُخصم المبلغ من دين العميل أولاً ثم يُسجّل الباقي كمبلغ مسترد في الفاتورة.'
            : 'Select the returned items and quantities. Stock is restored, the amount is applied to the customer debt first, and the remainder is recorded as a refund on the invoice.'}
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {returnableItems.map((item) => {
            const remaining = item.remainingQuantity;
            const disabled = remaining <= 0;
            return (
              <div
                key={item.productId}
                className={`rounded-xl border p-3 ${
                  disabled
                    ? 'border-neutral-800 bg-neutral-950/40 opacity-60'
                    : 'border-neutral-800 bg-neutral-950/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{item.productName}</p>
                    <p className="text-[11px] text-neutral-400 font-mono">
                      {isAr ? 'المتبقي للاسترجاع' : 'Returnable'}: {remaining} /{' '}
                      {item.soldQuantity}
                    </p>
                    <p className="text-[11px] text-emerald-400 font-mono">
                      {formatCurrency(item.billedUnitPrice, displayCurrency, settings.language)}
                    </p>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={remaining}
                    step={1}
                    disabled={disabled}
                    value={quantities[item.productId] || ''}
                    onChange={(event) => {
                      const next = event.target.value;
                      setQuantities((prev) => ({ ...prev, [item.productId]: next }));
                      setError(null);
                    }}
                    className="w-24 h-10 px-3 rounded-xl bg-neutral-900 border border-neutral-700 text-sm text-white text-center font-mono focus:outline-none focus:border-amber-500 disabled:cursor-not-allowed"
                    aria-label={`${isAr ? 'كمية الاسترجاع' : 'Return quantity'} ${item.productName}`}
                  />
                </div>
                {Number(quantities[item.productId]) > remaining && (
                  <p className="mt-1 text-[11px] text-rose-400">
                    {isAr
                      ? `الحد الأقصى ${remaining}`
                      : `Maximum is ${remaining}`}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div>
          <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
            {isAr ? 'سبب الاسترجاع (اختياري)' : 'Return reason (optional)'}
          </label>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            className="w-full p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-amber-500"
            placeholder={isAr ? 'مثال: منتج تالف، طلب العميل...' : 'e.g. damaged item, customer request...'}
          />
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3 flex items-center justify-between">
          <span className="text-xs text-neutral-400 flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-amber-400" />
            {isAr ? 'إجمالي المبلغ المرتجع' : 'Total refund'}
          </span>
          <span className="font-mono font-bold text-amber-300">
            {formatCurrency(refundPreview, displayCurrency, settings.language)}
          </span>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-800">
          <TactileButton variant="ghost" type="button" onClick={onClose} disabled={isSubmitting}>
            {isAr ? 'إلغاء' : 'Cancel'}
          </TactileButton>
          <TactileButton
            variant="amber"
            type="button"
            onClick={handleSubmit}
            disabled={!hasSelection || isSubmitting}
            leftIcon={<PackageCheck className="w-4 h-4" />}
          >
            {isAr ? 'تنفيذ الاسترجاع' : 'Confirm Return'}
          </TactileButton>
        </div>
      </div>
    </AppModal>
  );
};
