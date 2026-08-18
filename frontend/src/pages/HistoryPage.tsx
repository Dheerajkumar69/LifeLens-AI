import { useState, Fragment } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { entriesApi } from '../api/entries'
import { analyticsApi } from '../api/analytics'
import { format, subDays } from 'date-fns'
import {
  Calendar, ChevronDown, ChevronRight,
  Pencil, Trash2, X, Save, AlertCircle, CheckCircle,
} from 'lucide-react'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import Badge from '../components/ui/Badge'
import type { DailyEntry } from '../types/api.types'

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

// ── Inline Edit Modal ────────────────────────────────────────────────────────
interface EditModalProps {
  entry: DailyEntry
  onClose: () => void
  onSaved: () => void
}

function EditModal({ entry, onClose, onSaved }: EditModalProps) {
  const [form, setForm] = useState({
    sleep_hours:       String(entry.sleep_hours),
    sleep_quality:     String(entry.sleep_quality),
    screen_time_hours: String(entry.screen_time_hours),
    social_media_hours:entry.social_media_hours != null ? String(entry.social_media_hours) : '',
    steps:             entry.steps != null ? String(entry.steps) : '',
    active_minutes:    entry.active_minutes != null ? String(entry.active_minutes) : '',
    deep_work_hours:   String(entry.deep_work_hours),
    tasks_completed:   entry.tasks_completed != null ? String(entry.tasks_completed) : '',
    daily_spend:       String(entry.daily_spend),
    mood_score:        entry.mood_score != null ? String(entry.mood_score) : '',
    energy_level:      entry.energy_level != null ? String(entry.energy_level) : '',
    notes:             entry.notes ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const num = (v: string) => v === '' ? undefined : Number(v)

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      await entriesApi.update(entry.date, {
        sleep_hours:        num(form.sleep_hours)!,
        sleep_quality:      num(form.sleep_quality)!,
        screen_time_hours:  num(form.screen_time_hours)!,
        social_media_hours: num(form.social_media_hours) ?? null,
        steps:              num(form.steps)!,
        active_minutes:     num(form.active_minutes) ?? null,
        deep_work_hours:    num(form.deep_work_hours)!,
        tasks_completed:    num(form.tasks_completed) ?? null,
        daily_spend:        num(form.daily_spend)!,
        mood_score:         num(form.mood_score) ?? null,
        energy_level:       num(form.energy_level) ?? null,
        notes:              form.notes || null,
      })
      onSaved()
      onClose()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } }
      setError(axiosErr.response?.data?.detail || 'Failed to save changes.')
    } finally {
      setSaving(false)
    }
  }

  const field = (
    label: string, key: keyof typeof form,
    opts?: { type?: string; min?: string; max?: string; step?: string }
  ) => (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}</label>
      <input
        type={opts?.type ?? 'number'}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        min={opts?.min}
        max={opts?.max}
        step={opts?.step ?? '0.5'}
        className="input-field text-sm py-2"
      />
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
         onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
          <div>
            <h3 className="text-base font-semibold text-white">Edit Entry</h3>
            <p className="text-xs text-slate-400 mt-0.5">{entry.date}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-white transition-colors rounded-lg hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fields */}
        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 text-xs font-semibold text-teal-400 uppercase tracking-wider">🌙 Sleep</div>
            {field('Hours of Sleep', 'sleep_hours', { min: '0', max: '24' })}
            {field('Sleep Quality (1-5)', 'sleep_quality', { min: '1', max: '5', step: '1' })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 text-xs font-semibold text-purple-400 uppercase tracking-wider">📱 Digital</div>
            {field('Screen Time (hrs)', 'screen_time_hours', { min: '0', max: '24' })}
            {field('Social Media (hrs)', 'social_media_hours', { min: '0', max: '24' })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">🏃 Health</div>
            {field('Steps', 'steps', { min: '0', step: '100' })}
            {field('Active Minutes', 'active_minutes', { min: '0', step: '1' })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 text-xs font-semibold text-blue-400 uppercase tracking-wider">💼 Productivity</div>
            {field('Deep Work (hrs)', 'deep_work_hours', { min: '0', max: '24' })}
            {field('Tasks Completed', 'tasks_completed', { min: '0', step: '1' })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">💰 Finance</div>
            {field('Daily Spend (₹)', 'daily_spend', { min: '0', step: '1' })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 text-xs font-semibold text-pink-400 uppercase tracking-wider">😊 Wellbeing</div>
            {field('Mood Score (1-10)', 'mood_score', { min: '1', max: '10', step: '1' })}
            {field('Energy Level (1-5)', 'energy_level', { min: '1', max: '5', step: '1' })}
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              className="input-field text-sm py-2 min-h-[64px] resize-none"
              placeholder="How was your day?"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-700">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex items-center gap-2 py-2 px-5 text-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Delete Confirm ────────────────────────────────────────────────────────────
interface DeleteConfirmProps {
  date: string
  onConfirm: () => void
  onCancel: () => void
  deleting: boolean
}

function DeleteConfirm({ date, onConfirm, onCancel, deleting }: DeleteConfirmProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
        <h3 className="text-base font-semibold text-white mb-1">Delete Entry?</h3>
        <p className="text-sm text-slate-400 mb-5">
          This will permanently delete the entry for <strong className="text-slate-200">{date}</strong>.
          Your life score and insights for that day will also be recalculated. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2 text-sm text-slate-400 hover:text-white border border-slate-700 rounded-xl transition-colors">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-50"
          >
            {deleting ? 'Deleting…' : 'Yes, Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function HistoryPage() {
  const queryClient = useQueryClient()
  const [rangeDays, setRangeDays] = useState(30)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editEntry, setEditEntry] = useState<DailyEntry | null>(null)
  const [deleteDate, setDeleteDate] = useState<string | null>(null)
  const [actionStatus, setActionStatus] = useState<'idle' | 'success'>('idle')
  const [actionMsg, setActionMsg] = useState('')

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

  const deleteMutation = useMutation({
    mutationFn: (date: string) => entriesApi.delete(date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entries'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['life-score-history'] })
      setDeleteDate(null)
      setActionMsg('Entry deleted successfully.')
      setActionStatus('success')
      setTimeout(() => setActionStatus('idle'), 3000)
    },
  })

  const handleEditSaved = () => {
    queryClient.invalidateQueries({ queryKey: ['entries'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['life-score-history'] })
    setActionMsg('Entry updated successfully.')
    setActionStatus('success')
    setTimeout(() => setActionStatus('idle'), 3000)
  }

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

  const entryForDelete = entries?.find(e => e.date === deleteDate)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Modals ──────────────────────────────────────────────────────── */}
      {editEntry && (
        <EditModal
          entry={editEntry}
          onClose={() => setEditEntry(null)}
          onSaved={handleEditSaved}
        />
      )}
      {deleteDate && entryForDelete && (
        <DeleteConfirm
          date={deleteDate}
          onConfirm={() => deleteMutation.mutate(deleteDate)}
          onCancel={() => setDeleteDate(null)}
          deleting={deleteMutation.isPending}
        />
      )}

      {/* ── Toast ───────────────────────────────────────────────────────── */}
      {actionStatus === 'success' && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm animate-fade-in">
          <CheckCircle className="w-4 h-4 flex-shrink-0" /> {actionMsg}
        </div>
      )}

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
                  {['', 'Date', 'Life Score', 'Sleep', 'Screen', 'Steps', 'Deep Work', 'Spend', 'Mood', ''].map((h, i) => (
                    <th key={i} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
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
                    <Fragment key={entry.id}>
                      <tr
                        onClick={() => setExpandedId(isOpen ? null : entry.id)}
                        className="hover:bg-slate-800/30 transition-colors cursor-pointer group"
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
                        {/* P2: Edit / Delete actions */}
                        <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => setEditEntry(entry)}
                              title="Edit entry"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteDate(entry.date)}
                              title="Delete entry"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded detail row */}
                      {isOpen && (
                        <tr key={`${entry.id}-detail`} className="bg-slate-900/40">
                          <td colSpan={10} className="px-6 py-4">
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
                            {/* Quick edit / delete buttons in expanded row too */}
                            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-700/50">
                              <button
                                onClick={e => { e.stopPropagation(); setEditEntry(entry) }}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600/15 text-blue-400 hover:bg-blue-600/25 border border-blue-500/20 transition-colors"
                              >
                                <Pencil className="w-3 h-3" /> Edit Entry
                              </button>
                              <button
                                onClick={e => { e.stopPropagation(); setDeleteDate(entry.date) }}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600/10 text-red-400 hover:bg-red-600/20 border border-red-500/20 transition-colors"
                              >
                                <Trash2 className="w-3 h-3" /> Delete Entry
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
