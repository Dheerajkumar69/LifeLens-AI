import { AlertTriangle, Info, AlertOctagon } from 'lucide-react'
import type { InsightSummary } from '../../types/api.types'

interface Props {
  insights: InsightSummary[]
}

const severityConfig = {
  INFO: {
    icon: Info,
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    text: 'text-blue-300',
    iconColor: 'text-blue-400',
    badge: 'bg-blue-500/20 text-blue-300',
  },
  WARNING: {
    icon: AlertTriangle,
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-300',
    iconColor: 'text-amber-400',
    badge: 'bg-amber-500/20 text-amber-300',
  },
  CRITICAL: {
    icon: AlertOctagon,
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    text: 'text-red-300',
    iconColor: 'text-red-400',
    badge: 'bg-red-500/20 text-red-300',
  },
}

export default function InsightFeed({ insights }: Props) {
  if (insights.length === 0) {
    return (
      <p className="text-sm text-slate-500">No insights for today yet.</p>
    )
  }

  return (
    <div className="space-y-3">
      {insights.map((insight) => {
        const config = severityConfig[insight.severity] || severityConfig.INFO
        const Icon = config.icon
        return (
          <div
            key={insight.id}
            className={`${config.bg} ${config.border} border rounded-xl p-4 transition-all duration-200 hover:scale-[1.01]`}
          >
            <div className="flex items-start gap-3">
              <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${config.iconColor}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className={`text-sm font-semibold ${config.text}`}>{insight.title}</h4>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${config.badge}`}>
                    {insight.severity}
                  </span>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed">{insight.message}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
