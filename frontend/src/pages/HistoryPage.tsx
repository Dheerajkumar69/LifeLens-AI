import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { entriesApi } from '../api/entries'
import { analyticsApi } from '../api/analytics'
import { format, subDays } from 'date-fns'
import { Calendar, ChevronDown, ChevronRight, TrendingUp } from 'lucide-react'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import Badge from '../components/ui/Badge'

const RANGES = [
  { label: '7 days',  days: 7  },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
]

function lifeScoreVariant(score: number): 'success' | 'warning' | 'critical' | 'neutral' {
  if (score >= 70) return 'success'
  if (score >= 50) return 'warning'
  if (score > 0)   return 'critical'
  return 'neutral'
}

export default function HistoryPage() {
  const [rangeDays, setRangeDays] = useState(30)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const end   = format(new Date(), 'yyyy-MM-dd')
  const start = format(subDays(new Date(), rangeDays), 'yyyy-MM-dd')

  const { data: entries, isLoading: entriesLoading } = useQuery({
    queryKey: ['entries', start, end],
    queryFn:  () => entriesApi.list(start, end),
    staleTime: 5 * 60 * 1000,
  })

  const { data: scoreHistory } = useQuery({
    queryKey: ['life-score-history', rangeDays],
    queryFn:  () => analyticsApi.getLifeScoreHistory(rangeDays),
    staleTime: 60 * 60 * 1000,
  })

  // Build a map date → life_score for fast lookup
  const scoreMap: Record<string, number> = {}
  scoreHistory?.forEach(h => { scoreMap[h.date] = h.life_score })

  // Summary stats
  const avgSleep  = entries?.length
    ? (entries.reduce((s, e) => s + Number(e.sleep_hours), 0) / entries.length).toFixed(1)
    : '—'
  const avgWork   = entries?.length
    ? (entries.reduce((s, e) => s + Number(e.deep_work_hours), 0) / entries.length).toFixed(1)
    : '—'
  const avgSteps  = entries?.length
    ? Math.round(entries.reduce((s, e) => s + (e.steps ?? 0), 0) / entries.length).toLocaleString()
    : '—'

  if (entriesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">History</h1>
          <p className="text-slate-400 mt-1">{entries?.length ?? 0} entries in selected range</p>
        </div>
        {/* Range selector */}
        <div className="flex items-center gap-1 glass-card p-1 rounded-xl">
          {RANGES.map(r => (
            <button
              key={r.days}
              onClick={() => setRangeDays(r.days)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                rangeDays === r.days
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Summary Stats ──────────────────────────────────────────────── */}
      {entries && entries.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Avg Sleep', value: `${avgSleep}h`, icon: '🌙' },
            { label: 'Avg Deep Work', value: `${avgWork}h`, icon: '💼' },
            { label: 'Avg Steps', value: avgSteps, icon: '🏃' },
          ].map(s => (
            <div key={s.label} className="glass-card p-4 text-center">
              <div className="text-xl mb-1">{s.icon}</div>
              <div className="text-lg font-bold text-white">{s.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Table ──────────────────────────────────────────────────────── */}
      {!entries || entries.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Calendar className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No entries in this range. Start logging your days!</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/70">
                  {['', 'Date', 'Life Score', 'Sleep', 'Screen', 'Steps', 'Deep Work', 'Spend', 'Mood'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {entries.map(entry => {
                  const lifeScore = scoreMap[entry.date]
                  const isOpen    = expandedId === entry.id
                  return (
                    <>
                      <tr
                        key={entry.id}
                        onClick={() => setExpandedId(isOpen ? null : entry.id)}
                        className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                      >
                        <td className="px-3 py-3 text-slate-600">
                          {isOpen
                            ? <ChevronDown className="w-4 h-4" />
                            : <ChevronRight className="w-4 h-4" />
                          }
                        </td>
                        <td className="px-4 py-3 text-slate-200 font-medium whitespace-nowrap">{entry.date}</td>
                        <td className="px-4 py-3">
                          {lifeScore !== undefined
                            ? <Badge variant={lifeScoreVariant(lifeScore)}>{lifeScore.toFixed(0)}</Badge>
                            : <span className="text-slate-600">—</span>
                          }
                        </td>
                        <td className="px-4 py-3 text-slate-400">{entry.sleep_hours}h</td>
                        <td className="px-4 py-3 text-slate-400">{entry.screen_time_hours}h</td>
                        <td className="px-4 py-3 text-slate-400">{entry.steps?.toLocaleString() ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-400">{entry.deep_work_hours}h</td>
                        <td className="px-4 py-3 text-slate-400">₹{entry.daily_spend}</td>
                        <td className="px-4 py-3">
                          {entry.mood_score
                            ? <Badge variant={entry.mood_score >= 7 ? 'success' : entry.mood_score >= 5 ? 'warning' : 'critical'}>
                                {entry.mood_score}/10
                              </Badge>
                            : <span className="text-slate-600">—</span>
                          }
                        </td>
                      </tr>

                      {/* Expanded detail row */}
                      {isOpen && (
                        <tr key={`${entry.id}-detail`} className="bg-slate-900/40">
                          <td colSpan={9} className="px-6 py-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                              {[
                                { label: 'Sleep Quality', value: entry.sleep_quality ? `${entry.sleep_quality}/5` : '—' },
                                { label: 'Social Media', value: entry.social_media_hours ? `${entry.social_media_hours}h` : '—' },
                                { label: 'Active Minutes', value: entry.active_minutes ? `${entry.active_minutes}min` : '—' },
                                { label: 'Tasks Completed', value: entry.tasks_completed ?? '—' },
                                { label: 'Energy Level', value: entry.energy_level ? `${entry.energy_level}/5` : '—' },
                                { label: 'Sleep Bedtime', value: entry.sleep_bedtime ?? '—' },
                                { label: 'Spend Category', value: entry.spend_category ?? '—' },
                                { label: 'Calories Burned', value: entry.calories_burned ? `${entry.calories_burned} kcal` : '—' },
                              ].map(f => (
                                <div key={f.label}>
                                  <p className="text-slate-500 mb-0.5">{f.label}</p>
                                  <p className="text-slate-300 font-medium">{String(f.value)}</p>
                                </div>
                              ))}
                              {entry.notes && (
                                <div className="col-span-4">
                                  <p className="text-slate-500 mb-0.5">Notes</p>
                                  <p className="text-slate-300 leading-relaxed">{entry.notes}</p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
