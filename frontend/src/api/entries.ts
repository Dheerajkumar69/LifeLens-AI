import client from './client'
import useStore from '../store/useStore'
import { getMockEntriesList, mockCreateEntry } from './mockData'
import type { DailyEntry, DailyEntryCreate, CsvUploadResponse } from '../types/api.types'

export const entriesApi = {
  create: async (data: DailyEntryCreate): Promise<{ entry_id: string }> => {
    if (useStore.getState().isDemoMode) {
      return mockCreateEntry(data)
    }
    try {
      const res = await client.post('/api/entries/', data)
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) {
        return mockCreateEntry(data)
      }
      throw e
    }
  },

  list: async (start?: string, end?: string): Promise<DailyEntry[]> => {
    if (useStore.getState().isDemoMode) {
      return getMockEntriesList()
    }
    try {
      const params: Record<string, string> = {}
      if (start) params.start = start
      if (end) params.end = end
      const res = await client.get('/api/entries/', { params })
      return res.data
    } catch (e) {
      if (useStore.getState().isDemoMode) {
        return getMockEntriesList()
      }
      throw e
    }
  },

  getByDate: async (date: string): Promise<DailyEntry> => {
    if (useStore.getState().isDemoMode) {
      const entry = getMockEntriesList().find((e) => e.date === date)
      if (entry) return entry
      return {
        id: `mock-${date}`,
        user_id: 'demo-user-123',
        date,
        sleep_hours: 7.5,
        sleep_quality: 8,
        screen_time_hours: 4.0,
        deep_work_hours: 4.5,
        steps: 8000,
        daily_spend: 30,
        created_at: new Date().toISOString(),
      }
    }
    const res = await client.get(`/api/entries/${date}`)
    return res.data
  },

  update: async (date: string, data: Partial<DailyEntryCreate>): Promise<DailyEntry> => {
    if (useStore.getState().isDemoMode) {
      const entry = await entriesApi.getByDate(date)
      return { ...entry, ...data }
    }
    const res = await client.put(`/api/entries/${date}`, data)
    return res.data
  },

  delete: async (date: string): Promise<void> => {
    if (useStore.getState().isDemoMode) return
    await client.delete(`/api/entries/${date}`)
  },

  uploadCsv: async (file: File): Promise<CsvUploadResponse> => {
    if (useStore.getState().isDemoMode) {
      return { imported: 35, errors: [], total_rows: 35 }
    }
    const formData = new FormData()
    formData.append('file', file)
    const res = await client.post('/api/entries/upload-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },
}
