import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../api/analytics'

export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: analyticsApi.getDashboard,
    staleTime: 60 * 60 * 1000,        // 1 hour
    refetchOnWindowFocus: false,
  })

export const useLifeScoreHistory = (days: number = 30) =>
  useQuery({
    queryKey: ['life-score-history', days],
    queryFn: () => analyticsApi.getLifeScoreHistory(days),
    staleTime: 60 * 60 * 1000,
  })

export const usePrediction = () =>
  useQuery({
    queryKey: ['prediction'],
    queryFn: analyticsApi.getTomorrowPrediction,
    staleTime: 6 * 60 * 60 * 1000,    // 6 hours
  })

export const useClusters = () =>
  useQuery({
    queryKey: ['clusters'],
    queryFn: analyticsApi.getClusters,
    staleTime: 12 * 60 * 60 * 1000,   // 12 hours
  })

export const useInsights = (date?: string, severity?: string) =>
  useQuery({
    queryKey: ['insights', date, severity],
    queryFn: () => analyticsApi.getInsights(date, severity),
    staleTime: 30 * 60 * 1000,        // 30 minutes
  })
