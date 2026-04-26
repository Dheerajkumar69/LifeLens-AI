import client from './client'
import type { DailyEntry, DailyEntryCreate, CsvUploadResponse } from '../types/api.types'

export const entriesApi = {
  create: async (data: DailyEntryCreate): Promise<{ entry_id: string }> => {
    const res = await client.post('/api/entries/', data)
    return res.data
  },

  list: async (start?: string, end?: string): Promise<DailyEntry[]> => {
    const params: Record<string, string> = {}
    if (start) params.start = start
    if (end) params.end = end
    const res = await client.get('/api/entries/', { params })
    return res.data
  },

  getByDate: async (date: string): Promise<DailyEntry> => {
    const res = await client.get(`/api/entries/${date}`)
    return res.data
  },

  update: async (date: string, data: Partial<DailyEntryCreate>): Promise<DailyEntry> => {
    const res = await client.put(`/api/entries/${date}`, data)
    return res.data
  },

  delete: async (date: string): Promise<void> => {
    await client.delete(`/api/entries/${date}`)
  },

  uploadCsv: async (file: File): Promise<CsvUploadResponse> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await client.post('/api/entries/upload-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },
}
