/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Design tokens for D POS — single source of truth for colors, spacing,
 * borders, shadows, and typography. All components should reference these
 * tokens instead of hardcoding values.
 */

/* ------------------------------------------------------------------ */
/* Color Palette                                                      */
/* ------------------------------------------------------------------ */

export const COLORS = {
  // Backgrounds
  bg: {
    base: '#090a0f',
    surface: '#171717',
    surfaceElevated: '#1f1f23',
    card: '#0d0d12',
    cardHover: '#14141c',
  },
  // Text
  text: {
    primary: '#ffffff',
    secondary: '#a1a1aa',
    muted: '#71717a',
    inverse: '#090a0f',
  },
  // Semantic
  semantic: {
    success: '#22c55e',
    successHover: '#16a34a',
    warning: '#f59e0b',
    warningHover: '#d97706',
    error: '#ef4444',
    errorHover: '#dc2626',
    info: '#3b82f6',
    infoHover: '#2563eb',
  },
  // Brand
  brand: {
    amber: '#f59e0b',
    emerald: '#22c55e',
    rose: '#ef4444',
    blue: '#3b82f6',
    purple: '#a855f7',
    sky: '#0ea5e9',
  },
} as const;

/* ------------------------------------------------------------------ */
/* Spacing Scale                                                      */
/* ------------------------------------------------------------------ */

export const SPACING = {
  xs: '0.25rem',   // 4px
  sm: '0.5rem',    // 8px
  md: '1rem',      // 16px
  lg: '1.5rem',    // 24px
  xl: '2rem',      // 32px
  '2xl': '3rem',   // 48px
  '3xl': '4rem',   // 64px
} as const;

/* ------------------------------------------------------------------ */
/* Border Radius                                                      */
/* ------------------------------------------------------------------ */

export const RADIUS = {
  sm: '0.375rem',   // 6px
  md: '0.625rem',   // 10px
  lg: '0.875rem',   // 14px
  xl: '1rem',       // 16px
  '2xl': '1.5rem',  // 24px
  full: '9999px',
} as const;

/* ------------------------------------------------------------------ */
/* Shadows                                                            */
/* ------------------------------------------------------------------ */

export const SHADOWS = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  tactileDark:
    '0 4px 0 #18181b, 0 6px 12px rgba(0, 0, 0, 0.35)',
  tactileAmber:
    '0 4px 0 #b45309, 0 6px 14px rgba(245, 158, 11, 0.25)',
  tactileEmerald:
    '0 4px 0 #047857, 0 6px 14px rgba(16, 185, 129, 0.25)',
  tactileRose:
    '0 4px 0 #be123c, 0 6px 14px rgba(244, 63, 94, 0.25)',
} as const;

/* ------------------------------------------------------------------ */
/* Typography                                                         */
/* ------------------------------------------------------------------ */

export const TYPOGRAPHY = {
  fontSans: "'Outfit', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  fontArabic: "'IBM Plex Sans Arabic', system-ui, -apple-system, sans-serif",
  fontMono: "'JetBrains Mono', ui-monospace, monospace",
  size: {
    xs: '0.75rem',    // 12px
    sm: '0.875rem',   // 14px
    base: '1rem',     // 16px
    lg: '1.125rem',   // 18px
    xl: '1.25rem',    // 20px
    '2xl': '1.5rem',  // 24px
    '3xl': '1.875rem', // 30px
  },
  weight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
} as const;

/* ------------------------------------------------------------------ */
/* Transitions                                                        */
/* ------------------------------------------------------------------ */

export const TRANSITION = {
  fast: '150ms ease-out',
  normal: '250ms ease-out',
  slow: '350ms ease-out',
} as const;

/* ------------------------------------------------------------------ */
/* Touch Target Minimum (44px)                                        */
/* ------------------------------------------------------------------ */

export const TOUCH_TARGET_MIN = '44px';

/* ------------------------------------------------------------------ */
/* Helper: css variable output                                        */
/* ------------------------------------------------------------------ */

export function cssVariable(name: string, value: string): string {
  return `--${name}: ${value};`;
}
