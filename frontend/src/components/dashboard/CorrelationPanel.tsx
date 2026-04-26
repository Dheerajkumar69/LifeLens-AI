import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../../api/analytics'
import { GitMerge } from 'lucide-react'

function rColor(r: number) {
  if (r > 0.65) return '#22c55e'
  if (r > 0.4)  return '#14b8a6'
  if (r < -0.65) return '#ef4444'
  return '#f97316'
}

export default function CorrelationPanel() {
  const { data: correlations, isLoading } = useQuery({
    queryKey: ['correlations'],
    queryFn: analyticsApi.getCorrelations,
    staleTime: 12 * 60 * 60 * 1000,
  })

  if (isLoading || !correlations?.length) return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-2">
        <GitMerge className="w-4 h-4 text-teal-400" />
        <h3 className="text-sm font-medium text-slate-400">Key Correlations</h3>
      </div>
      <p className="text-sm text-slate-500">Correlations unlock after 30 days of data.</p>
    </div>
  )

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <GitMerge className="w-4 h-4 text-teal-400" />
        <h3 className="text-sm font-medium text-slate-400">Key Correlations</h3>
      </div>
      <div className="space-y-3">
        {correlations.slice(0, 5).map((c: {
          feature_a: string; feature_b: string;
          name_a: string; name_b: string;
          r: number; insight_message: string
        }) => {
          const color = rColor(c.r)
          return (
            <div key={`${c.feature_a}-${c.feature_b}`}
              className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/40">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg"
                style={{ backgroundColor: color + '20' }}>
                <span className="text-sm font-bold" style={{ color }}>
                  {c.r > 0 ? '+' : ''}{c.r.toFixed(2)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-white capitalize truncate">
                  {c.name_a} → {c.name_b}
                </div>
                <div className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                  {c.insight_message}
                </div>
              </div>
              {/* Correlation bar */}
              <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden flex-shrink-0">
                <div className="h-full rounded-full" style={{
                  width: `${Math.abs(c.r) * 100}%`,
                  backgroundColor: color,
                  marginLeft: c.r < 0 ? `${(1 - Math.abs(c.r)) * 100}%` : '0',
                }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
