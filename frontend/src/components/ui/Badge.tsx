import type { ReactNode } from 'react'

type BadgeVariant = 'info' | 'warning' | 'critical' | 'success' | 'neutral'

const variants: Record<BadgeVariant, string> = {
  info:     'bg-blue-500/15 text-blue-300 border-blue-500/30',
  warning:  'bg-amber-500/15 text-amber-300 border-amber-500/30',
  critical: 'bg-red-500/15 text-red-300 border-red-500/30',
  success:  'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  neutral:  'bg-slate-700/50 text-slate-400 border-slate-600/30',
}

interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

export default function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant]} ${className}`}>
      {children}
    </span>
  )
}
