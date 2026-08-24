import client from './client'
import useStore from '../store/useStore'
import {
  mockDashboardData,
  mockPrediction,
  mockClusters,
  mockAnomalies,
  mockCorrelations,
  mockInsights,
} from './mockData'
import type {
  DashboardResponse,
  LifeScoreHistoryPoint,
  InsightResponse,
  PredictionResponse,
} from '../types/api.types'

export const analyticsApi = {
  getDashboard: async (): Promise<DashboardResponse> => {
    if (useStore.getState().isDemoMode) return mockDashboardData
    try {
      const res = await client.get('/api/analytics/dashboard')
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) {
        return mockDashboardData
      }
      throw e
    }
  },

  getLifeScoreHistory: async (days: number = 30): Promise<LifeScoreHistoryPoint[]> => {
    if (useStore.getState().isDemoMode) {
      return mockDashboardData.trend_data.map((d) => ({
        date: d.date,
        life_score: d.life_score,
        sleep_score: d.sleep_score,
        productivity_score: d.productivity_score,
        health_score: 80,
        finance_score: 75,
        cluster_name: d.cluster_name || null,
        is_anomaly: d.is_anomaly || false,
      }))
    }
    const res = await client.get('/api/analytics/life-score/history', { params: { days } })
    return res.data
  },

  getInsights: async (date?: string, severity?: string): Promise<InsightResponse[]> => {
    if (useStore.getState().isDemoMode) return mockInsights
    try {
      const params: Record<string, string> = {}
      if (date) params.date = date
      if (severity) params.severity = severity
      const res = await client.get('/api/analytics/insights', { params })
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) return mockInsights
      throw e
    }
  },

  getTomorrowPrediction: async (): Promise<PredictionResponse | null> => {
    if (useStore.getState().isDemoMode) return mockPrediction
    try {
      const res = await client.get('/api/analytics/prediction/tomorrow')
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) return mockPrediction
      throw e
    }
  },

  getClusters: async () => {
    if (useStore.getState().isDemoMode) return mockClusters
    try {
      const res = await client.get('/api/analytics/clusters')
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) return mockClusters
      throw e
    }
  },

  getAnomalies: async (lastNDays: number = 7) => {
    if (useStore.getState().isDemoMode) return mockAnomalies
    try {
      const res = await client.get('/api/analytics/anomalies', { params: { last_n_days: lastNDays } })
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) return mockAnomalies
      throw e
    }
  },

  getCorrelations: async () => {
    if (useStore.getState().isDemoMode) return mockCorrelations
    try {
      const res = await client.get('/api/analytics/correlations')
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) return mockCorrelations
      throw e
    }
  },
}
