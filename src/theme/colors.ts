// Design tokens — single source of truth for all colours in the app
export const colors = {
  // ── Backgrounds ──────────────────────────────────────────────────────────
  bg:           '#080e1c',   // deepest app background
  surface:      '#0f172a',   // cards, sheets
  surfaceHigh:  '#1e293b',   // elevated cards, modals
  border:       '#1e293b',   // card borders
  borderFaint:  '#0f172a',   // very subtle dividers

  // ── Brand ─────────────────────────────────────────────────────────────────
  accent:       '#3b82f6',   // primary blue
  accentLight:  '#60a5fa',   // lighter blue for text on dark
  teal:         '#14b8a6',   // secondary teal
  tealLight:    '#2dd4bf',
  gradient:     ['#3b82f6', '#14b8a6'] as const,  // blue → teal

  // ── Semantic ──────────────────────────────────────────────────────────────
  success:      '#22c55e',
  successFaint: '#22c55e1a',
  warning:      '#f59e0b',
  warningFaint: '#f59e0b1a',
  danger:       '#ef4444',
  dangerFaint:  '#ef44441a',
  info:         '#3b82f6',
  infoFaint:    '#3b82f61a',

  // ── Text ──────────────────────────────────────────────────────────────────
  text:         '#f1f5f9',   // primary text
  textSub:      '#94a3b8',   // secondary text
  textMuted:    '#475569',   // placeholder / disabled
  textDisabled: '#334155',

  // ── Life Score colours (by range) ─────────────────────────────────────────
  scoreHigh:    '#22c55e',   // >= 70
  scoreMid:     '#f59e0b',   // 50–69
  scoreLow:     '#ef4444',   // < 50

  // ── Transparent overlays ──────────────────────────────────────────────────
  overlay10:    'rgba(255,255,255,0.04)',
  overlay20:    'rgba(255,255,255,0.08)',
  overlay30:    'rgba(255,255,255,0.12)',
} as const

export type Color = keyof typeof colors

// Life Score → colour
export function scoreColor(score: number): string {
  if (score >= 70) return colors.scoreHigh
  if (score >= 50) return colors.scoreMid
  return colors.scoreLow
}
