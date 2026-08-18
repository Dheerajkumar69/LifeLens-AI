// LifeLens AI API Type Definitions

export interface User {
  id: string
  email: string
  full_name: string | null
  timezone: string
  created_at: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface DailyEntryCreate {
  date: string
  sleep_hours: number
  sleep_quality: number
  sleep_bedtime?: string | null
  screen_time_hours: number
  social_media_hours?: number | null
  steps: number
  active_minutes?: number | null
  calories_burned?: number | null
  deep_work_hours: number
  tasks_completed?: number | null
  daily_spend: number
  spend_category?: string | null
  mood_score?: number | null
  energy_level?: number | null
  notes?: string | null
}

export interface DailyEntry extends DailyEntryCreate {
  id: string
  user_id: string
  created_at: string
}

export interface LifeScoreComponents {
  sleep: number
  productivity: number
  health: number
  finance: number
  mood_adjustment: number
}

export interface DailySummary {
  what: string
  why: string
  action: string
  severity: 'INFO' | 'WARNING' | 'CRITICAL'
  insight_type: string
  title: string
}

export interface DashboardResponse {
  today_date: string
  life_score: number
  life_score_components: LifeScoreComponents
  life_score_change_from_yesterday: number
  cluster_label: string | null
  top_insights: InsightSummary[]
  trend_data: TrendDataPoint[]
  days_tracked: number
  is_data_sufficient_for_ml: boolean
  daily_summary: DailySummary | null
  data_maturity: string | null
  data_maturity_label: string | null
  days_until_next_tier: number | null
}

export interface InsightSummary {
  id: string
  title: string
  message: string
  severity: 'INFO' | 'WARNING' | 'CRITICAL'
  insight_type: string
}

export interface TrendDataPoint {
  date: string
  life_score: number
  sleep_score: number
  productivity_score: number
  cluster_name?: string
  is_anomaly?: boolean
}

export interface LifeScoreHistoryPoint {
  date: string
  life_score: number
  sleep_score: number | null
  productivity_score: number | null
  health_score: number | null
  finance_score: number | null
  cluster_name: string | null
  is_anomaly: boolean
}

export interface PredictionResponse {
  predicted_productivity: number
  confidence_interval: { lower: number; upper: number }
  key_driver: string
  key_driver_importance_pct: number
  improvement_tip: string
}

export interface InsightResponse {
  id: string
  date: string
  insight_type: string
  severity: 'INFO' | 'WARNING' | 'CRITICAL'
  title: string
  message: string
  data_payload: Record<string, unknown> | null
  is_read: boolean
  created_at: string
}

export interface CsvUploadResponse {
  imported: number
  errors: Array<{ row: number; error: string }>
  total_rows: number
}
