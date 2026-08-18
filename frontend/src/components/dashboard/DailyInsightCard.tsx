import { memo } from 'react'
import { Sparkles, ArrowRight, Info, AlertTriangle, Flame } from 'lucide-react'
import type { DailySummary } from '../../types/api.types'

// Re-export for backward compatibility
export type DailySummaryData = DailySummary


interface Props {
  summary: DailySummaryData | null | undefined
  isLoading?: boolean
}

const SEV_CONFIG = {
  CRITICAL: {
    border:   'border-l-red-500',
    badge:    'bg-red-500/15 text-red-400 border-red-500/25',
    action:   'bg-red-500/8 border-red-500/20',
    label:    'Critical',
    Icon:     Flame,
    iconColor:'text-red-400',
  },
  WARNING: {
    border:   'border-l-amber-500',
    badge:    'bg-amber-500/15 text-amber-400 border-amber-500/25',
    action:   'bg-amber-500/8 border-amber-500/20',
    label:    'Attention',
    Icon:     AlertTriangle,
    iconColor:'text-amber-400',
  },
  INFO: {
    border:   'border-l-violet-500',
    badge:    'bg-violet-500/15 text-violet-400 border-violet-500/25',
    action:   'bg-violet-500/8 border-violet-500/20',
    label:    'Insight',
    Icon:     Info,
    iconColor:'text-violet-400',
  },
}

function DailyInsightCard({ summary, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="glass-card p-6 animate-pulse">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-4 h-4 rounded-full bg-slate-700" />
          <div className="h-4 w-28 bg-slate-700 rounded" />
          <div className="h-5 w-16 bg-slate-700 rounded-full ml-auto" />
        </div>
        <div className="space-y-4">
          {[80, 60, 90].map((w, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-12 bg-slate-700 rounded" />
              <div className={`h-4 bg-slate-700 rounded`} style={{ width: `${w}%` }} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!summary) return null

  const cfg = SEV_CONFIG[summary.severity] ?? SEV_CONFIG.INFO
  const { Icon } = cfg

  return (
    <div className={`glass-card p-6 border-l-4 ${cfg.border} transition-all duration-300`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-5">
        <Sparkles className="w-4 h-4 text-slate-400" />
        <span className="text-sm font-medium text-slate-300">Today's Insight</span>
        <span className={`ml-auto flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-semibold ${cfg.badge}`}>
          <Icon className={`w-3 h-3 ${cfg.iconColor}`} />
          {cfg.label}
        </span>
      </div>

      {/* What / Why / Action */}
      <div className="space-y-4">
        {/* WHAT */}
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">What</p>
          <p className="text-white font-semibold text-base leading-snug">{summary.what}</p>
        </div>

        {/* WHY */}
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Why it matters</p>
          <p className="text-slate-400 text-sm leading-relaxed">{summary.why}</p>
        </div>

        {/* ACTION */}
        <div className={`rounded-xl p-4 border ${cfg.action}`}>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: 'inherit' }}>
            <span className="text-slate-500">→ </span>
            <span className="text-slate-400">Action for today</span>
          </p>
          <div className="flex items-start gap-2">
            <p className="text-white font-medium text-sm leading-relaxed flex-1">{summary.action}</p>
            <ArrowRight className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default memo(DailyInsightCard)
