import client from './client'
import type {
  DashboardResponse, LifeScoreHistoryPoint,
  InsightResponse, PredictionResponse
} from '../types/api.types'

export const analyticsApi = {
  getDashboard: async (): Promise<DashboardResponse> => {
    const res = await client.get('/api/analytics/dashboard')
    return res.data
  },

  getLifeScoreHistory: async (days: number = 30): Promise<LifeScoreHistoryPoint[]> => {
    const res = await client.get('/api/analytics/life-score/history', { params: { days } })
    return res.data
  },

  getInsights: async (date?: string, severity?: string): Promise<InsightResponse[]> => {
    const params: Record<string, string> = {}
    if (date) params.date = date
    if (severity) params.severity = severity
    const res = await client.get('/api/analytics/insights', { params })
    return res.data
  },

  getTomorrowPrediction: async (): Promise<PredictionResponse | null> => {
    const res = await client.get('/api/analytics/prediction/tomorrow')
    return res.data
  },

  getClusters: async () => {
    const res = await client.get('/api/analytics/clusters')
    return res.data
  },

  getAnomalies: async (lastNDays: number = 7) => {
    const res = await client.get('/api/analytics/anomalies', { params: { last_n_days: lastNDays } })
    return res.data
  },

  getCorrelations: async () => {
    const res = await client.get('/api/analytics/correlations')
    return res.data
  },
}
