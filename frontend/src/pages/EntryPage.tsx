import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { entriesApi } from '../api/entries'
import { format } from 'date-fns'
import { Save, Upload, CheckCircle, AlertCircle } from 'lucide-react'

const entrySchema = z.object({
  date: z.string().min(1, 'Date is required'),
  sleep_hours: z.number().min(0).max(24),
  sleep_quality: z.number().min(1).max(5),
  screen_time_hours: z.number().min(0).max(24),
  steps: z.number().min(0),
  deep_work_hours: z.number().min(0).max(24),
  daily_spend: z.number().min(0),
  mood_score: z.number().min(1).max(10).optional().nullable(),
  energy_level: z.number().min(1).max(5).optional().nullable(),
  tasks_completed: z.number().min(0).optional().nullable(),
  active_minutes: z.number().min(0).optional().nullable(),
  social_media_hours: z.number().min(0).optional().nullable(),
  notes: z.string().optional().nullable(),
})

type EntryForm = z.infer<typeof entrySchema>

export default function EntryPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [submitError, setSubmitError] = useState('')
  const [csvResult, setCsvResult] = useState<{ imported: number; errors: number } | null>(null)

  const { register, handleSubmit, formState: { errors } } = useForm<EntryForm>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      date: format(new Date(), 'yyyy-MM-dd'),
      sleep_hours: 7,
      sleep_quality: 3,
      screen_time_hours: 3,
      steps: 8000,
      deep_work_hours: 4,
      daily_spend: 500,
      mood_score: 7,
      energy_level: 3,
    },
  })

  const mutation = useMutation({
    mutationFn: (data: EntryForm) => entriesApi.create({
      ...data,
      mood_score: data.mood_score ?? null,
      energy_level: data.energy_level ?? null,
      tasks_completed: data.tasks_completed ?? null,
      active_minutes: data.active_minutes ?? null,
      social_media_hours: data.social_media_hours ?? null,
      notes: data.notes ?? null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['life-score-history'] })
      setSubmitStatus('success')
      setTimeout(() => {
        setSubmitStatus('idle')
        navigate('/')
      }, 1500)
    },
    onError: (err: unknown) => {
      const axiosErr = err as { response?: { data?: { detail?: string } } }
      const detail = axiosErr.response?.data?.detail
      setSubmitError(
        detail
          ? detail.includes('already exists')
            ? `${detail} Go to History to edit it.`
            : detail
          : 'Failed to save entry. Please try again.'
      )
      setSubmitStatus('error')
      setTimeout(() => setSubmitStatus('idle'), 5000)
    },
  })

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const result = await entriesApi.uploadCsv(file)
      setCsvResult({ imported: result.imported, errors: result.errors.length })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    } catch {
      setCsvResult({ imported: 0, errors: -1 })
    }
  }

  const onSubmit = (data: EntryForm) => mutation.mutate(data)

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Log Your Day</h1>
          <p className="text-slate-400 mt-1">Record today's activities and metrics</p>
        </div>
      </div>

      {/* Success / Error banners */}
      {submitStatus === 'success' && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
          <CheckCircle className="w-5 h-5" /> Entry saved! Redirecting...
        </div>
      )}
      {submitStatus === 'error' && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">
          <AlertCircle className="w-5 h-5 flex-shrink-0" /> {submitError}
        </div>
      )}

      {/* CSV Upload */}
      <div className="glass-card p-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <Upload className="w-5 h-5 text-blue-400" />
          <span className="text-sm text-slate-300">Import from CSV</span>
          <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          <span className="text-xs text-slate-500 ml-auto">date, sleep_hours, sleep_quality, ...</span>
        </label>
        {csvResult && (
          <p className="mt-2 text-sm text-slate-400">
            {csvResult.errors === -1
              ? 'Upload failed.'
              : `Imported ${csvResult.imported} rows. ${csvResult.errors > 0 ? `${csvResult.errors} errors.` : ''}`}
          </p>
        )}
      </div>

      {/* Entry Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="glass-card p-6 space-y-6">
        {/* Date */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1.5">Date</label>
          <input type="date" {...register('date')} className="input-field" />
          {errors.date && <p className="mt-1 text-xs text-red-400">{errors.date.message}</p>}
        </div>

        {/* Sleep Section */}
        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-sm font-semibold text-teal-400 mb-3">🌙 Sleep</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Hours of Sleep</label>
              <input type="number" step="0.5" {...register('sleep_hours', { valueAsNumber: true })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Sleep Quality (1-5)</label>
              <input type="number" min="1" max="5" {...register('sleep_quality', { valueAsNumber: true })} className="input-field" />
            </div>
          </div>
        </div>

        {/* Digital Section */}
        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-sm font-semibold text-purple-400 mb-3">📱 Digital</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Screen Time (hours)</label>
              <input type="number" step="0.5" {...register('screen_time_hours', { valueAsNumber: true })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Social Media (hours)</label>
              <input type="number" step="0.5" {...register('social_media_hours', { valueAsNumber: true })} className="input-field" />
            </div>
          </div>
        </div>

        {/* Health Section */}
        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-sm font-semibold text-emerald-400 mb-3">🏃 Health</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Steps</label>
              <input type="number" {...register('steps', { valueAsNumber: true })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Active Minutes</label>
              <input type="number" {...register('active_minutes', { valueAsNumber: true })} className="input-field" />
            </div>
          </div>
        </div>

        {/* Productivity Section */}
        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-sm font-semibold text-blue-400 mb-3">💼 Productivity</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Deep Work Hours</label>
              <input type="number" step="0.5" {...register('deep_work_hours', { valueAsNumber: true })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Tasks Completed</label>
              <input type="number" {...register('tasks_completed', { valueAsNumber: true })} className="input-field" />
            </div>
          </div>
        </div>

        {/* Finance Section */}
        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-sm font-semibold text-amber-400 mb-3">💰 Finance</h3>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Daily Spend (₹)</label>
            <input type="number" step="1" {...register('daily_spend', { valueAsNumber: true })} className="input-field" />
          </div>
        </div>

        {/* Subjective Section */}
        <div className="border-t border-slate-700 pt-4">
          <h3 className="text-sm font-semibold text-pink-400 mb-3">😊 How You Feel</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Mood Score (1-10)</label>
              <input type="number" min="1" max="10" {...register('mood_score', { valueAsNumber: true })} className="input-field" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Energy Level (1-5)</label>
              <input type="number" min="1" max="5" {...register('energy_level', { valueAsNumber: true })} className="input-field" />
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-xs text-slate-400 mb-1">Notes</label>
            <textarea {...register('notes')} className="input-field min-h-[80px] resize-none" placeholder="How was your day?" />
          </div>
        </div>

        {/* Submit */}
        <button type="submit" disabled={mutation.isPending} className="btn-primary w-full flex items-center justify-center gap-2">
          <Save className="w-4 h-4" />
          {mutation.isPending ? 'Saving...' : 'Save Entry'}
        </button>
      </form>
    </div>
  )
}
