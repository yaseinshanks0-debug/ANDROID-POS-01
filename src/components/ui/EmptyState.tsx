/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Empty state component — consistent empty data presentation with icon,
 * title, description, and optional action button.
 */

import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => (
  <div className={`p-10 rounded-2xl bg-neutral-900/60 border border-dashed border-neutral-800 text-center space-y-3 ${className}`}>
    <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
      {icon}
    </div>
    <div className="space-y-1 max-w-md mx-auto">
      <h3 className="text-sm font-bold text-white">{title}</h3>
      {description && (
        <p className="text-xs text-neutral-400">{description}</p>
      )}
    </div>
    {actionLabel && onAction && (
      <div className="pt-1">
        <button
          type="button"
          onClick={onAction}
          className="w-full px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs transition-colors"
        >
          {actionLabel}
        </button>
      </div>
    )}
  </div>
);

export default EmptyState;
