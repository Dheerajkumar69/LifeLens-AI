import { useDashboard } from '../hooks/useDashboard'
import DailyInsightCard from '../components/dashboard/DailyInsightCard'
import LifeScoreRing from '../components/dashboard/LifeScoreRing'
import TrendChart from '../components/dashboard/TrendChart'
import InsightFeed from '../components/dashboard/InsightFeed'
import PredictionCard from '../components/dashboard/PredictionCard'
import ClusterRadar from '../components/dashboard/ClusterRadar'
import AnomalyAlerts from '../components/dashboard/AnomalyAlerts'
import CorrelationPanel from '../components/dashboard/CorrelationPanel'
import { TrendingUp, Calendar, Brain, Loader2, ChevronDown } from 'lucide-react'
import { useState } from 'react'

export default function DashboardPage() {
  const { data: dashboard, isLoading, error } = useDashboard()
  const [showAllInsights, setShowAllInsights] = useState(false)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading your dashboard…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card p-8 text-center">
        <p className="text-red-400">Failed to load dashboard. Please try again.</p>
      </div>
    )
  }

  const hasData  = dashboard && dashboard.days_tracked > 0
  const trendData = (dashboard?.trend_data || []) as Array<{
    date: string; life_score: number; sleep_score: number; productivity_score: number
  }>
  const hasML    = dashboard?.is_data_sufficient_for_ml ?? false
  const dailySummary = dashboard?.daily_summary ?? null

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">
            {dashboard?.today_date ? `Today · ${dashboard.today_date}` : 'Your life at a glance'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-400 glass-card px-4 py-2">
          <Calendar className="w-4 h-4" />
          <span>{dashboard?.days_tracked ?? 0} days tracked</span>
        </div>
      </div>

      {!hasData ? (
        /* ── Empty State ─────────────────────────────────────────── */
        <div className="glass-card p-12 text-center">
          <Brain className="w-12 h-12 text-blue-400 mx-auto mb-4 opacity-50" />
          <h2 className="text-xl font-semibold text-white mb-2">No Data Yet</h2>
          <p className="text-slate-400 mb-6 max-w-md mx-auto">
            Start tracking your daily activities to see your Life Score,
            trends, and AI-powered insights.
          </p>
          <a href="/entry" className="btn-primary inline-block">Log Your First Day</a>
        </div>
      ) : (
        <>
          {/* ── Row 0: Daily Insight Card (PRIORITY #1) ───────────── */}
          <DailyInsightCard summary={dailySummary} isLoading={isLoading} />

          {/* ── Row 1: Life Score Ring + Component Breakdown ─────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Life Score Ring */}
            <div className="glass-card p-6 flex flex-col items-center justify-center">
              <h3 className="text-sm font-medium text-slate-400 mb-4">Life Score</h3>
              <LifeScoreRing
                lifeScore={dashboard?.life_score ?? 0}
                components={dashboard?.life_score_components ?? {
                  sleep: 0, productivity: 0, health: 0, finance: 0, mood_adjustment: 0,
                }}
              />
              {(dashboard?.life_score_change_from_yesterday ?? 0) !== 0 && (
                <div className={`mt-3 flex items-center gap-1 text-sm ${
                  (dashboard?.life_score_change_from_yesterday ?? 0) >= 0
                    ? 'text-emerald-400' : 'text-red-400'
                }`}>
                  <TrendingUp className={`w-4 h-4 ${
                    (dashboard?.life_score_change_from_yesterday ?? 0) < 0 ? 'rotate-180' : ''
                  }`} />
                  <span>
                    {(dashboard?.life_score_change_from_yesterday ?? 0) >= 0 ? '+' : ''}
                    {(dashboard?.life_score_change_from_yesterday ?? 0).toFixed(1)} vs yesterday
                  </span>
                </div>
              )}
            </div>

            {/* Component Breakdown */}
            <div className="glass-card p-6 lg:col-span-2">
              <h3 className="text-sm font-medium text-slate-400 mb-4">Score Breakdown</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Sleep',       value: dashboard?.life_score_components.sleep,        color: 'from-teal-500 to-teal-400',    weight: '30%' },
                  { label: 'Productivity',value: dashboard?.life_score_components.productivity,  color: 'from-blue-500 to-blue-400',    weight: '25%' },
                  { label: 'Health',      value: dashboard?.life_score_components.health,        color: 'from-emerald-500 to-emerald-400', weight: '25%' },
                  { label: 'Finance',     value: dashboard?.life_score_components.finance,       color: 'from-amber-500 to-amber-400',  weight: '20%' },
                ].map(({ label, value, color, weight }) => (
                  <div key={label} className="bg-slate-800/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-300">{label}</span>
                      <span className="text-xs text-slate-500">{weight}</span>
                    </div>
                    <div className="text-2xl font-bold text-white mb-2">
                      {(value ?? 0).toFixed(0)}
                    </div>
                    <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r ${color} rounded-full transition-all duration-1000`}
                        style={{ width: `${Math.min(value ?? 0, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Row 2: Trend Chart ────────────────────────────────── */}
          <div className="glass-card p-6">
            <h3 className="text-sm font-medium text-slate-400 mb-4">30-Day Life Score Trend</h3>
            <TrendChart data={trendData} isLoading={false} />
          </div>

          {/* ── Row 3: Insights + Prediction ─────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today's Prediction */}
            <PredictionCard />

            {/* All Insights (collapsible) */}
            {(dashboard?.top_insights?.length ?? 0) > 0 && (
              <div className="glass-card p-6">
                <button
                  className="flex items-center justify-between w-full text-left mb-1"
                  onClick={() => setShowAllInsights(v => !v)}
                >
                  <h3 className="text-sm font-medium text-slate-400">All Insights ({dashboard!.top_insights.length})</h3>
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${showAllInsights ? 'rotate-180' : ''}`} />
                </button>
                {showAllInsights && <InsightFeed insights={dashboard!.top_insights} />}
                {!showAllInsights && (
                  <p className="text-xs text-slate-600 mt-2">
                    {dashboard!.top_insights[0]?.title}
                    {dashboard!.top_insights.length > 1 && ` + ${dashboard!.top_insights.length - 1} more`}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ── Row 4: ML Intelligence (Phase 2) ─────────────────── */}
          {hasML && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ClusterRadar />
                <CorrelationPanel />
              </div>
              <AnomalyAlerts />
            </>
          )}

          {/* ML unlock progress banner */}
          {!hasML && (
            <div className="glass-card p-4 border-blue-500/30 bg-blue-500/5">
              <div className="flex items-center gap-3">
                <Brain className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-blue-300">ML Intelligence Unlocks Soon</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {14 - (dashboard?.days_tracked ?? 0)} more day
                    {14 - (dashboard?.days_tracked ?? 0) !== 1 ? 's' : ''} needed
                    to unlock clustering, predictions, and anomaly detection.
                  </p>
                </div>
                <div className="ml-auto">
                  <div className="text-xs text-slate-400 mb-1 text-right">
                    {dashboard?.days_tracked ?? 0}/14
                  </div>
                  <div className="w-32 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all duration-700"
                      style={{ width: `${((dashboard?.days_tracked ?? 0) / 14) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
