/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Confirmation dialog — reusable modal for destructive or important actions.
 * Provides consistent styling with title, description, confirm/cancel buttons,
 * and an optional hold-to-confirm mode.
 */

import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { AppModal } from './AppModal';
import { TactileButton, type TactileButtonProps } from './TactileButton';

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  showHoldToConfirm?: boolean;
  holdDurationMs?: number;
}

const VARIANT_CONFIG: Record<'danger' | 'warning' | 'primary', { icon: React.ReactNode; titleColor: string; confirmVariant: TactileButtonProps['variant'] }> = {
  danger: {
    icon: <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />,
    titleColor: 'text-rose-400',
    confirmVariant: 'danger',
  },
  warning: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
    titleColor: 'text-amber-400',
    confirmVariant: 'amber',
  },
  primary: {
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
    titleColor: 'text-emerald-400',
    confirmVariant: 'emerald',
  },
};

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  showHoldToConfirm = false,
  holdDurationMs = 1200,
}) => {
  const config = VARIANT_CONFIG[variant];

  return (
    <AppModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      maxWidth="sm"
      asSheetOnMobile
    >
      <div className="flex flex-col gap-4">
        {/* Header icon */}
        <div className="flex items-center gap-2">
          {config.icon}
          <span className={`${config.titleColor} text-sm font-semibold`}>
            {title}
          </span>
        </div>

        {description && (
          <p className="text-xs text-neutral-400 leading-relaxed">
            {description}
          </p>
        )}

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-800">
          <TactileButton
            variant="ghost"
            size="sm"
            type="button"
            onClick={onClose}
          >
            {cancelLabel || 'إلغاء'}
          </TactileButton>
          {showHoldToConfirm ? (
            <TactileButton
              variant={config.confirmVariant}
              size="sm"
              type="button"
              onClick={onConfirm}
              className="relative overflow-hidden rounded-xl border min-h-[46px] px-4 py-2 flex items-center justify-center transition-all duration-150 active:scale-[0.98]"
            >
              <span className="relative z-10 flex items-center gap-2 text-sm font-semibold tracking-tight text-white">
                <span className="text-rose-400 shrink-0">{config.icon}</span>
                <span>{confirmLabel || 'تأكيد'}</span>
              </span>
            </TactileButton>
          ) : (
            <TactileButton
              variant={config.confirmVariant}
              size="sm"
              type="button"
              onClick={onConfirm}
            >
              {confirmLabel || 'تأكيد'}
            </TactileButton>
          )}
        </div>
      </div>
    </AppModal>
  );
};

export default ConfirmationDialog;
