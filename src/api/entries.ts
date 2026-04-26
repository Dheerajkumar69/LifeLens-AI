import client from './client'

export interface EntryPayload {
  date:               string
  sleep_hours:        number
  sleep_quality?:     number
  screen_time_hours:  number
  social_media_hours?: number
  steps?:             number
  active_minutes?:    number
  deep_work_hours?:   number
  tasks_completed?:   number
  daily_spend?:       number
  mood_score?:        number
  energy_level?:      number
  notes?:             string
}

export const entriesApi = {
  async submit(entry: EntryPayload) {
    const res = await client.post('/api/entries/', entry)
    return res.data
  },

  async list(startDate: string, endDate: string) {
    const res = await client.get('/api/entries/', {
      params: { start_date: startDate, end_date: endDate },
    })
    return res.data
  },

  async todayExists(): Promise<boolean> {
    const today = new Date().toISOString().split('T')[0]
    try {
      const result = await entriesApi.list(today, today)
      return result.length > 0
    } catch {
      return false
    }
  },
}
