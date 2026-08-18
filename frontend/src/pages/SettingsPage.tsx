import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { User, Lock, Download, Trash2, CheckCircle, AlertCircle, Shield } from 'lucide-react'
import useStore from '../store/useStore'
import client from '../api/client'
import { entriesApi } from '../api/entries'
import { format, subDays } from 'date-fns'
import Card from '../components/ui/Card'

const passwordSchema = z.object({
  current_password: z.string().min(1, 'Required'),
  new_password: z.string().min(8, 'Must be at least 8 characters'),
  confirm_password: z.string().min(1, 'Required'),
}).refine(d => d.new_password === d.confirm_password, {
  message: "Passwords don't match",
  path: ['confirm_password'],
})

type PasswordForm = z.infer<typeof passwordSchema>

export default function SettingsPage() {
  const { user, logout } = useStore()
  const navigate = useNavigate()
  const [pwStatus, setPwStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [pwError, setPwError] = useState('')
  const [delConfirm, setDelConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [exporting, setExporting] = useState(false)

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  /* ── Change password ─────────────────────────────────────────────────── */
  const onChangePassword = async (data: PasswordForm) => {
    setPwStatus('idle')
    setPwError('')
    try {
      await client.patch('/api/auth/password', {
        current_password: data.current_password,
        new_password:     data.new_password,
      })
      setPwStatus('success')
      reset()
      setTimeout(() => setPwStatus('idle'), 4000)
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      setPwError(e.response?.data?.detail || 'Failed to change password.')
      setPwStatus('error')
      setTimeout(() => setPwStatus('idle'), 4000)
    }
  }

  /* ── Export CSV ─────────────────────────────────────────────────────── */
  const handleExport = async () => {
    setExporting(true)
    try {
      const end   = format(new Date(), 'yyyy-MM-dd')
      const start = format(subDays(new Date(), 365), 'yyyy-MM-dd')
      const entries = await entriesApi.list(start, end)

      const headers = [
        'date','sleep_hours','sleep_quality','screen_time_hours','social_media_hours',
        'steps','active_minutes','deep_work_hours','tasks_completed',
        'daily_spend','mood_score','energy_level','notes',
      ]
      const rows = entries.map(e =>
        headers.map(h => {
          const v = (e as unknown as Record<string, unknown>)[h]
          return v === null || v === undefined ? '' : String(v).replace(/,/g, ';')
        }).join(',')
      )
      const csv  = [headers.join(','), ...rows].join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `lifelens-data-${format(new Date(), 'yyyy-MM-dd')}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Manage your account and data</p>
      </div>

      {/* ── Account Info ─────────────────────────────────────────────── */}
      <Card title="Account" className="">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-teal-400 flex items-center justify-center flex-shrink-0">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{user?.name || '—'}</p>
            <p className="text-sm text-slate-400">{user?.email}</p>
          </div>
        </div>
      </Card>

      {/* ── Change Password ───────────────────────────────────────────── */}
      <Card title="Change Password">
        <div className="flex items-center gap-2 mb-5">
          <Shield className="w-4 h-4 text-blue-400" />
          <span className="text-xs text-slate-500">All sessions remain active after password change</span>
        </div>

        {pwStatus === 'success' && (
          <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
            <CheckCircle className="w-4 h-4" /> Password updated successfully.
          </div>
        )}
        {pwStatus === 'error' && (
          <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4" /> {pwError}
          </div>
        )}

        <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Current Password</label>
            <input
              type="password"
              {...register('current_password')}
              className="input-field"
              placeholder="••••••••"
            />
            {errors.current_password && <p className="mt-1 text-xs text-red-400">{errors.current_password.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">New Password</label>
            <input
              type="password"
              {...register('new_password')}
              className="input-field"
              placeholder="••••••••"
            />
            {errors.new_password && <p className="mt-1 text-xs text-red-400">{errors.new_password.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              {...register('confirm_password')}
              className="input-field"
              placeholder="••••••••"
            />
            {errors.confirm_password && <p className="mt-1 text-xs text-red-400">{errors.confirm_password.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary flex items-center gap-2"
          >
            <Lock className="w-4 h-4" />
            {isSubmitting ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </Card>

      {/* ── Data Export ───────────────────────────────────────────────── */}
      <Card title="Your Data">
        <p className="text-sm text-slate-400 mb-4">
          Export all your daily entries as a CSV file. You can reimport this file anytime.
        </p>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/50 hover:bg-slate-700 border border-slate-600/50 text-sm text-slate-300 transition-colors"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Exporting…' : 'Download All Data (.csv)'}
        </button>
      </Card>

      {/* ── Danger Zone ───────────────────────────────────────────────── */}
      <Card className="border border-red-500/20 bg-red-500/5">
        <div className="flex items-center gap-2 mb-3">
          <Trash2 className="w-4 h-4 text-red-400" />
          <h3 className="text-sm font-medium text-red-400">Danger Zone</h3>
        </div>
        <p className="text-sm text-slate-400 mb-4">
          Deleting your account permanently removes all your data. This action cannot be undone.
        </p>
        {!delConfirm ? (
          <button
            onClick={() => setDelConfirm(true)}
            className="text-sm text-red-400 hover:text-red-300 border border-red-500/30 hover:border-red-400/50 px-4 py-2 rounded-xl transition-colors"
          >
            Delete Account
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-red-300 font-medium">
              ⚠️ This will permanently delete your account, all daily entries, insights, and ML data. There is no undo.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDelConfirm(false)}
                className="text-sm text-slate-400 hover:text-white transition-colors border border-slate-700 px-4 py-2 rounded-xl"
              >
                Cancel
              </button>
              <button
                disabled={deleting}
                className="text-sm text-white font-semibold bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2 rounded-xl transition-colors"
                onClick={async () => {
                  setDeleting(true)
                  try {
                    await client.delete('/api/auth/me')
                    logout()
                    navigate('/login')
                  } catch {
                    setDelConfirm(false)
                  } finally {
                    setDeleting(false)
                  }
                }}
              >
                {deleting ? 'Deleting…' : 'Yes, permanently delete everything'}
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
