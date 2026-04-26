import client from './client'

export interface DashboardResponse {
  life_score: number
  days_tracked: number
  is_data_sufficient_for_ml: boolean
  life_score_components: {
    sleep:        number
    productivity: number
    health:       number
    finance:      number
  }
  trend_data: Array<{ date: string; life_score: number }>
  insights:   InsightResponse[]
  cluster_name: string | null
  predicted_productivity: number | null
}

export interface InsightResponse {
  id:           string
  date:         string
  insight_type: string
  severity:     'INFO' | 'WARNING' | 'CRITICAL'
  title:        string
  message:      string
}

export interface LifeScorePoint {
  date:       string
  life_score: number
}

export interface PredictionResponse {
  predicted_productivity:    number
  confidence_interval:       { lower: number; upper: number }
  key_driver:                string
  key_driver_importance_pct: number
  improvement_tip:           string
}

export interface AnomalyResponse {
  date:                    string
  anomaly_score:           number
  insight_message:         string
  primary_anomaly_feature: string | null
  feature_deviations:      Record<string, {
    value: number; user_avg: number; z_score: number
    direction: string; magnitude: string
  }>
}

export const analyticsApi = {
  async getDashboard(): Promise<DashboardResponse> {
    const res = await client.get('/api/analytics/dashboard')
    return res.data
  },

  async getLifeScoreHistory(days = 30): Promise<LifeScorePoint[]> {
    const res = await client.get('/api/analytics/life-score/history', { params: { days } })
    return res.data
  },

  async getInsights(severity?: string): Promise<InsightResponse[]> {
    const res = await client.get('/api/analytics/insights', {
      params: severity ? { severity } : {},
    })
    return res.data
  },

  async getPrediction(): Promise<PredictionResponse | null> {
    const res = await client.get('/api/analytics/prediction/tomorrow')
    return res.data
  },

  async getAnomalies(lastNDays = 7): Promise<AnomalyResponse[]> {
    const res = await client.get('/api/analytics/anomalies', {
      params: { last_n_days: lastNDays },
    })
    return res.data
  },

  async getClusters() {
    const res = await client.get('/api/analytics/clusters')
    return res.data
  },

  async getCorrelations() {
    const res = await client.get('/api/analytics/correlations')
    return res.data
  },
}
