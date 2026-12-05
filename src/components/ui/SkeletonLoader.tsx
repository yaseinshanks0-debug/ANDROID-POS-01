/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Skeleton loader component — placeholder UI shown while content is loading.
 * Supports text, avatar, card, and button skeleton variants.
 */

import React from 'react';

export type SkeletonVariant = 'text' | 'avatar' | 'card' | 'button' | 'line';

export interface SkeletonLoaderProps {
  variant?: SkeletonVariant;
  count?: number;
  className?: string;
}

const VARIANT_STYLES: Record<SkeletonVariant, { w: string; h: string; radius: string }> = {
  text: { w: 'w-full', h: 'h-4', radius: 'rounded' },
  avatar: { w: 'w-10', h: 'h-10', radius: 'rounded-xl' },
  card: { w: 'w-full', h: 'h-48', radius: 'rounded-2xl' },
  button: { w: 'w-32', h: 'h-10', radius: 'rounded-xl' },
  line: { w: 'w-1/2', h: 'h-4', radius: 'rounded' },
};

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'text',
  count = 1,
  className = '',
}) => {
  const style = VARIANT_STYLES[variant];

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`${style.w} ${style.h} ${style.radius} bg-gradient-to-r from-neutral-800 via-neutral-700 to-neutral-800 animate-pulse`}
        />
      ))}
    </div>
  );
};

export default SkeletonLoader;
