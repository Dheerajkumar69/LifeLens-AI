import { usePrediction, useDashboard } from '../../hooks/useDashboard'
import { TrendingUp, Zap, AlertCircle, Loader2, FlaskConical } from 'lucide-react'

export default function PredictionCard() {
  const { data: prediction, isLoading, error } = usePrediction()
  const { data: dashboard } = useDashboard()
  const daysTracked = dashboard?.days_tracked ?? 0

  if (isLoading) {
    return (
      <div className="glass-card p-6 flex items-center justify-center h-40">
        <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
      </div>
    )
  }

  if (error || !prediction) {
    return (
      <div className="glass-card p-6">
        <h3 className="text-sm font-medium text-slate-400 mb-2">Tomorrow's Prediction</h3>
        <p className="text-sm text-slate-500">
          Predictions unlock after 30 days of data.
        </p>
      </div>
    )
  }

  const { predicted_productivity, confidence_interval, key_driver, improvement_tip } = prediction
  const color =
    predicted_productivity >= 70 ? '#22c55e' :
    predicted_productivity >= 50 ? '#eab308' : '#ef4444'

  const driverLabel = key_driver.replace(/_lag1|_7d_avg|_score/g, '').replace(/_/g, ' ')
  const isLowConfidence = daysTracked < 60

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-slate-400">Tomorrow's Productivity</h3>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25">
            <FlaskConical className="w-3 h-3" />
            Experimental
          </span>
          <TrendingUp className="w-4 h-4 text-blue-400" />
        </div>
      </div>

      {/* Score */}
      <div className="flex items-end gap-3 mb-4">
        <span className="text-5xl font-extrabold" style={{ color }}>
          {predicted_productivity.toFixed(0)}
        </span>
        <div className="mb-1">
          <div className="text-xs text-slate-500">/ 100</div>
          <div className="text-xs text-slate-400">
            CI: {confidence_interval.lower.toFixed(0)}–{confidence_interval.upper.toFixed(0)}
          </div>
        </div>
      </div>
      {isLowConfidence && (
        <p className="text-xs text-amber-500/70 mb-3 -mt-2">
          ⚠ Based on limited data — accuracy improves at 60+ days
        </p>
      )}

      {/* Confidence bar */}
      <div className="relative h-2 bg-slate-800 rounded-full mb-4 overflow-hidden">
        <div
          className="absolute h-full rounded-full opacity-30"
          style={{
            left:  `${confidence_interval.lower}%`,
            right: `${100 - confidence_interval.upper}%`,
            backgroundColor: color,
          }}
        />
        <div
          className="absolute h-full w-1.5 rounded-full -translate-x-1/2"
          style={{ left: `${predicted_productivity}%`, backgroundColor: color }}
        />
      </div>

      {/* Key driver */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-800/50 mb-3">
        <Zap className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-xs text-slate-400">Key driver</p>
          <p className="text-sm font-medium text-white capitalize">{driverLabel}</p>
        </div>
      </div>

      {/* Tip */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/5 border border-blue-500/20">
        <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-blue-300 leading-relaxed">{improvement_tip}</p>
      </div>
    </div>
  )
}
