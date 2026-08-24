import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import useStore from '../store/useStore'
import { Activity, Eye, EyeOff, KeyRound, ArrowLeft, Sparkles } from 'lucide-react'

type View = 'login' | 'register' | 'forgot' | 'reset'

export default function LoginPage() {
  const [view, setView] = useState<View>('login')

  // Login / Register fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Forgot / Reset fields
  const [resetEmail, setResetEmail] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [showDemoFallback, setShowDemoFallback] = useState(false)

  const { setToken, setUser, setDemoMode } = useStore()
  const navigate = useNavigate()

  const clearMessages = () => {
    setError('')
    setInfo('')
    setShowDemoFallback(false)
  }

  // ── Enter Demo Mode ──────────────────────────────────────────────────
  const handleEnterDemo = () => {
    setDemoMode(true)
    setToken('mock-demo-jwt-token-lifelens')
    setUser({
      id: 'demo-user-123',
      email: 'demo@lifelens.ai',
      name: 'Demo User',
    })
    navigate('/')
  }

  // ── Login / Register ──────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearMessages()
    setLoading(true)
    try {
      let tokenRes
      if (view === 'register') {
        tokenRes = await authApi.register({ email, password, full_name: fullName || undefined })
      } else {
        tokenRes = await authApi.login(email, password)
      }
      setDemoMode(false)
      setToken(tokenRes.access_token)
      const user = await authApi.getMe()
      setUser({ id: user.id, email: user.email, name: user.full_name || user.email })
      navigate('/')
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } }; message?: string }
      const detail = axiosErr.response?.data?.detail
      if (detail) {
        setError(detail)
      } else {
        setError('Backend API is currently offline or unreachable.')
        setShowDemoFallback(true)
      }
    } finally {
      setLoading(false)
    }
  }

  // ── Forgot Password ───────────────────────────────────────────────────
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    clearMessages()
    setLoading(true)
    try {
      const res = await authApi.forgotPassword(resetEmail)
      if (res.reset_token) {
        setResetToken(res.reset_token)
        setInfo('Reset token generated. Enter it below along with your new password.')
        setView('reset')
      } else {
        setInfo(res.message || 'If that email exists, check your inbox.')
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } }
      setError(axiosErr.response?.data?.detail || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  // ── Reset Password ────────────────────────────────────────────────────
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    clearMessages()
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.")
      return
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      await authApi.resetPassword(resetToken, newPassword)
      setInfo('Password reset! You can now sign in.')
      setView('login')
      setPassword('')
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } }
      setError(axiosErr.response?.data?.detail || 'Invalid or expired token.')
    } finally {
      setLoading(false)
    }
  }

  const title = {
    login: 'Welcome Back',
    register: 'Create Account',
    forgot: 'Reset Password',
    reset: 'Set New Password',
  }[view]

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      {/* Background gradient */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-teal-400 mb-4 shadow-lg shadow-blue-500/25">
            <Activity className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold gradient-text">LifeLens AI</h1>
          <p className="text-slate-400 mt-2">AI-powered personal life analytics</p>
        </div>

        {/* Form Card */}
        <div className="glass-card p-8">
          {/* Back button for sub-views */}
          {(view === 'forgot' || view === 'reset') && (
            <button
              onClick={() => { setView('login'); clearMessages() }}
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 mb-5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Sign In
            </button>
          )}

          <h2 className="text-xl font-semibold text-white mb-6">{title}</h2>

          {/* Quick Demo Bypass Button on Login Screen */}
          {view === 'login' && (
            <div className="mb-6">
              <button
                type="button"
                onClick={handleEnterDemo}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-teal-500/20 via-blue-500/20 to-indigo-500/20 hover:from-teal-500/30 hover:via-blue-500/30 hover:to-indigo-500/30 border border-teal-500/40 hover:border-teal-400 transition-all shadow-lg shadow-teal-500/10 group"
              >
                <Sparkles className="w-4 h-4 text-teal-400 group-hover:scale-110 transition-transform" />
                <span>Explore Live Demo (Bypass Login)</span>
              </button>
              <div className="relative flex py-4 items-center">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink mx-4 text-xs uppercase text-slate-500 tracking-wider">or sign in with credentials</span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>
            </div>
          )}

          {/* Error / Info banners */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              <p>{error}</p>
              {showDemoFallback && (
                <button
                  type="button"
                  onClick={handleEnterDemo}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-teal-300 hover:text-teal-200 underline"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Launch Demo Account directly
                </button>
              )}
            </div>
          )}
          {info && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
              {info}
            </div>
          )}

          {/* ── LOGIN / REGISTER FORM ── */}
          {(view === 'login' || view === 'register') && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {view === 'register' && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input-field"
                    placeholder="John Doe"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pr-10"
                    placeholder="••••••••"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Forgot password link — only on login */}
              {view === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => { setView('forgot'); setResetEmail(email); clearMessages() }}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {view === 'register' ? 'Creating Account...' : 'Signing In...'}
                  </span>
                ) : (
                  view === 'register' ? 'Create Account' : 'Sign In'
                )}
              </button>
            </form>
          )}

          {/* ── FORGOT PASSWORD FORM ── */}
          {view === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <p className="text-sm text-slate-400 mb-2">
                Enter your email address and we'll generate a reset token for you.
              </p>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
                <KeyRound className="w-4 h-4" />
                {loading ? 'Sending...' : 'Get Reset Token'}
              </button>
            </form>
          )}

          {/* ── RESET PASSWORD FORM ── */}
          {view === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Reset Token</label>
                <input
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="input-field font-mono text-xs"
                  placeholder="Paste your reset token here"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field"
                  placeholder="••••••••"
                  required
                  minLength={8}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-field"
                  placeholder="••••••••"
                  required
                  minLength={8}
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
          )}

          {/* Toggle login/register */}
          {(view === 'login' || view === 'register') && (
            <div className="mt-6 text-center">
              <button
                onClick={() => { setView(view === 'login' ? 'register' : 'login'); clearMessages() }}
                className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
              >
                {view === 'register' ? 'Already have an account? Sign in' : "Don't have an account? Register"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
