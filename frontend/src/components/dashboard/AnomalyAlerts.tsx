import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../../api/analytics'
import { AlertTriangle, Activity, ChevronDown, ChevronRight } from 'lucide-react'

const FEATURE_LABELS: Record<string, string> = {
  sleep_score:        'Sleep Score',
  distraction_level:  'Distraction Level',
  activity_index:     'Activity Index',
  productivity_score: 'Productivity Score',
  spend_ratio:        'Spending Ratio',
}

export default function AnomalyAlerts() {
  const { data: anomalies } = useQuery({
    queryKey: ['anomalies', 7],
    queryFn:  () => analyticsApi.getAnomalies(7),
    staleTime: 30 * 60 * 1000,
  })

  const [expanded, setExpanded] = useState<string | null>(null)

  if (!anomalies?.length) return null

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-medium text-slate-400">Anomaly Alerts — Last 7 Days</h3>
      </div>
      <div className="space-y-3">
        {anomalies.map((a: {
          date: string
          anomaly_score: number
          insight_message: string
          primary_anomaly_feature?: string
          feature_deviations?: Record<string, {
            value: number; user_avg: number; z_score: number
            direction: string; magnitude: string
          }>
        }) => {
          const isOpen = expanded === a.date
          const deviations = Object.entries(a.feature_deviations || {})

          return (
            <div key={a.date} className="rounded-xl bg-amber-500/5 border border-amber-500/20 overflow-hidden">
              {/* Header row */}
              <button
                className="w-full flex items-start gap-3 p-3 text-left hover:bg-amber-500/5 transition-colors"
                onClick={() => setExpanded(isOpen ? null : a.date)}
              >
                <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <span className="text-sm font-medium text-amber-300">{a.date}</span>
                    <span className="text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full">
                      score {a.anomaly_score.toFixed(2)}
                    </span>
                    {a.primary_anomaly_feature && (
                      <span className="text-xs text-amber-400/70 bg-amber-500/10 px-2 py-0.5 rounded-full">
                        {FEATURE_LABELS[a.primary_anomaly_feature] ?? a.primary_anomaly_feature}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{a.insight_message}</p>
                </div>
                {deviations.length > 0 && (
                  <div className="flex-shrink-0 text-slate-600 mt-0.5">
                    {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </div>
                )}
              </button>

              {/* Deviation bars */}
              {isOpen && deviations.length > 0 && (
                <div className="px-4 pb-4 space-y-2 border-t border-amber-500/10">
                  <p className="text-xs text-slate-500 pt-3 mb-3">Feature deviations from your baseline:</p>
                  {deviations.map(([feat, info]) => (
                    <div key={feat}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-400">{FEATURE_LABELS[feat] ?? feat}</span>
                        <span className={`font-medium ${info.direction === 'above' ? 'text-red-400' : 'text-blue-400'}`}>
                          {info.magnitude}
                        </span>
                      </div>
                      <div className="relative h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${info.direction === 'above' ? 'bg-red-500' : 'bg-blue-500'}`}
                          style={{ width: `${Math.min(info.z_score / 4 * 100, 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs text-slate-600 mt-0.5">
                        <span>value: {info.value.toFixed(1)}</span>
                        <span>avg: {info.user_avg.toFixed(1)}</span>
                        <span>z: {info.z_score.toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
