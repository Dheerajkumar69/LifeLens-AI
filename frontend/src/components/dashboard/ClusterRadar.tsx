import { useClusters } from '../../hooks/useDashboard'
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  ResponsiveContainer, Legend, Tooltip
} from 'recharts'
import { Loader2 } from 'lucide-react'

const CLUSTER_COLORS = [
  '#3b82f6', '#14b8a6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7'
]

export default function ClusterRadar() {
  const { data: clusters, isLoading } = useClusters()

  if (isLoading) return (
    <div className="glass-card p-6 flex items-center justify-center h-64">
      <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
    </div>
  )

  if (!clusters || !clusters.clusters?.length) return (
    <div className="glass-card p-6">
      <h3 className="text-sm font-medium text-slate-400 mb-2">Behavioural Clusters</h3>
      <p className="text-sm text-slate-500">Clusters unlock after 14 days of data.</p>
    </div>
  )

  const radarData = [
    { feature: 'Sleep',       key: 'sleep_score' },
    { feature: 'Distraction', key: 'distraction_level' },
    { feature: 'Activity',    key: 'activity_index' },
    { feature: 'Productivity',key: 'productivity_score' },
    { feature: 'Finance',     key: 'spend_ratio' },
  ].map(({ feature, key }) => {
    const point: Record<string, number | string> = { feature }
    clusters.clusters.forEach((c: { cluster_name: string; avg_features: Record<string, number> }) => {
      point[c.cluster_name] = c.avg_features[key] ?? 0
    })
    return point
  })

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-slate-400">Behavioural Clusters</h3>
        <div className="flex items-center gap-2">
          {clusters.clusters.map((c: { cluster_name: string; pct_of_total: number }, idx: number) => (
            <span key={c.cluster_name}
              className="text-xs px-2 py-0.5 rounded-full"
              style={{ backgroundColor: CLUSTER_COLORS[idx] + '30', color: CLUSTER_COLORS[idx] }}>
              {c.cluster_name} {c.pct_of_total}%
            </span>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <RadarChart data={radarData}>
          <PolarGrid stroke="#334155" />
          <PolarAngleAxis dataKey="feature" tick={{ fontSize: 11, fill: '#94a3b8' }} />
          {clusters.clusters.map((c: { cluster_name: string }, idx: number) => (
            <Radar
              key={c.cluster_name}
              name={c.cluster_name}
              dataKey={c.cluster_name}
              stroke={CLUSTER_COLORS[idx]}
              fill={CLUSTER_COLORS[idx]}
              fillOpacity={0.12}
              strokeWidth={2}
            />
          ))}
          <Tooltip
            contentStyle={{
              backgroundColor: '#1e293b', border: '1px solid #475569',
              borderRadius: '12px', fontSize: '12px',
            }}
          />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
