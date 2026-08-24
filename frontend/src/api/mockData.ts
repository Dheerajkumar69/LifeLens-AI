import type {
  DashboardResponse,
  PredictionResponse,
  InsightResponse,
  DailyEntry,
  DailyEntryCreate,
} from '../types/api.types'

const todayStr = new Date().toISOString().split('T')[0]

// Helper to generate dates relative to today
const getDate = (offsetDays: number) => {
  const d = new Date()
  d.setDate(d.getDate() - offsetDays)
  return d.toISOString().split('T')[0]
}

export const mockDashboardData: DashboardResponse = {
  today_date: todayStr,
  life_score: 84.5,
  life_score_change_from_yesterday: 2.3,
  days_tracked: 35,
  is_data_sufficient_for_ml: true,
  data_maturity: 'optimal',
  data_maturity_label: 'Optimal Analytics & ML Active',
  days_until_next_tier: null,
  cluster_label: 'High Output & Active',
  life_score_components: {
    sleep: 88,
    productivity: 85,
    health: 82,
    finance: 80,
    mood_adjustment: 3.5,
  },
  daily_summary: {
    title: 'Peak Focus & Rest Balance',
    what: 'High deep work (5.5 hrs) combined with 8.1 hrs sleep and 8,900 steps.',
    why: 'Low distraction levels (< 45 min social media) strongly correlates with your top quartile Life Score.',
    action: 'Maintain today’s wind-down routine at 10:30 PM to sustain tomorrow’s focus surge.',
    severity: 'INFO',
    insight_type: 'productivity_peak',
  },
  top_insights: [
    {
      id: 'ins-1',
      title: 'Sleep Consistency Booster',
      message: 'Going to bed before 11:00 PM boosts next-day deep work output by 28%.',
      severity: 'INFO',
      insight_type: 'sleep_correlation',
    },
    {
      id: 'ins-2',
      title: 'Screen Time Threshold',
      message: 'Screen time exceeded 4.5 hours on Tuesday, causing a minor mood drop.',
      severity: 'WARNING',
      insight_type: 'screen_time_alert',
    },
    {
      id: 'ins-3',
      title: 'Activity Milestone',
      message: 'Weekly step average reached 9,400 steps — highest in 4 weeks!',
      severity: 'INFO',
      insight_type: 'activity_record',
    },
  ],
  trend_data: Array.from({ length: 14 }).map((_, i) => {
    const day = 13 - i
    const score = 76 + Math.round(Math.sin(i * 0.7) * 8 + i * 0.6)
    return {
      date: getDate(day),
      life_score: score,
      sleep_score: Math.min(100, score + Math.round(Math.sin(i) * 5)),
      productivity_score: Math.min(100, score - 2 + Math.round(Math.cos(i) * 6)),
      cluster_name: i % 2 === 0 ? 'High Output' : 'Balanced Routine',
      is_anomaly: i === 4,
    }
  }),
}

export const mockPrediction: PredictionResponse = {
  predicted_productivity: 88.2,
  confidence_interval: {
    lower: 82.5,
    upper: 93.8,
  },
  key_driver: 'Sleep Quality (8.1 hrs) & Low Evening Screen Time',
  key_driver_importance_pct: 42,
  improvement_tip: 'Schedule your most challenging deep-work task between 9:30 AM and 12:00 PM for maximum cognitive output.',
}

export const mockClusters = {
  clusters: [
    {
      cluster_name: 'High Output & Active',
      pct_of_total: 48,
      avg_features: {
        sleep_score: 86,
        distraction_level: 18,
        activity_index: 88,
        productivity_score: 91,
        spend_ratio: 30,
      },
    },
    {
      cluster_name: 'Rest & Recovery',
      pct_of_total: 32,
      avg_features: {
        sleep_score: 92,
        distraction_level: 25,
        activity_index: 55,
        productivity_score: 65,
        spend_ratio: 20,
      },
    },
    {
      cluster_name: 'Distracted & Low Energy',
      pct_of_total: 20,
      avg_features: {
        sleep_score: 62,
        distraction_level: 75,
        activity_index: 40,
        productivity_score: 48,
        spend_ratio: 65,
      },
    },
  ],
}

export const mockAnomalies = [
  {
    date: getDate(3),
    anomaly_score: 0.88,
    insight_message: 'Unusual spike in social media usage (3.8h) accompanied by late bedtime (1:45 AM).',
    primary_anomaly_feature: 'distraction_level',
    feature_deviations: {
      distraction_level: {
        value: 78,
        user_avg: 24,
        z_score: 2.85,
        direction: 'higher',
        magnitude: 'large',
      },
      sleep_score: {
        value: 58,
        user_avg: 84,
        z_score: -2.1,
        direction: 'lower',
        magnitude: 'medium',
      },
    },
  },
]

export const mockCorrelations = [
  {
    feature_a: 'sleep_hours',
    feature_b: 'deep_work_hours',
    name_a: 'Sleep Duration',
    name_b: 'Deep Work Output',
    r: 0.74,
    insight_message: 'Every additional hour of sleep above 7h yields +38 mins of sustained deep work.',
  },
  {
    feature_a: 'steps',
    feature_b: 'energy_level',
    name_a: 'Daily Steps',
    name_b: 'Energy Level',
    r: 0.68,
    insight_message: 'Exceeding 8,000 steps strongly correlates with higher evening energy scores.',
  },
  {
    feature_a: 'social_media_hours',
    feature_b: 'mood_score',
    name_a: 'Social Media Time',
    name_b: 'Mood Rating',
    r: -0.62,
    insight_message: 'Social media usage over 90 mins correlates with lower overall mood ratings.',
  },
]

export const mockInsights: InsightResponse[] = [
  {
    id: 'ins-101',
    date: todayStr,
    insight_type: 'sleep_optimization',
    severity: 'INFO',
    title: 'Optimal Sleep Window Identified',
    message: 'Your highest Life Scores occur when falling asleep between 10:15 PM and 10:45 PM.',
    data_payload: {},
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'ins-102',
    date: getDate(1),
    insight_type: 'activity_warning',
    severity: 'WARNING',
    title: 'Sedentary Afternoon Alert',
    message: 'Activity dropped by 60% during afternoon hours. Consider a short 10-minute walk after lunch.',
    data_payload: {},
    is_read: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'ins-103',
    date: getDate(2),
    insight_type: 'productivity_surge',
    severity: 'INFO',
    title: 'Deep Work Milestone',
    message: 'You completed 5 hours of deep work with only 2 context switches.',
    data_payload: {},
    is_read: true,
    created_at: new Date().toISOString(),
  },
]

// Mock Daily Entries generator
export const getMockDailyEntries = (): DailyEntry[] => {
  const entries: DailyEntry[] = []
  for (let i = 0; i < 30; i++) {
    const date = getDate(i)
    const sleep_hours = +(7 + Math.sin(i * 0.8) * 1.2).toFixed(1)
    const screen_time = +(3.8 + Math.cos(i * 0.5) * 1.5).toFixed(1)
    const deep_work = +(4.2 + Math.sin(i * 1.1) * 1.6).toFixed(1)
    const steps = Math.round(7500 + Math.sin(i * 0.6) * 3500)
    entries.push({
      id: `mock-entry-${i}`,
      user_id: 'demo-user-123',
      date,
      sleep_hours,
      sleep_quality: Math.min(10, Math.max(5, Math.round(7 + Math.sin(i) * 2))),
      sleep_bedtime: '22:45',
      screen_time_hours: screen_time,
      social_media_hours: +(screen_time * 0.35).toFixed(1),
      steps,
      active_minutes: Math.round(steps / 100),
      calories_burned: Math.round(2000 + steps * 0.04),
      deep_work_hours: Math.max(1, deep_work),
      tasks_completed: Math.round(4 + Math.sin(i * 0.4) * 3),
      daily_spend: Math.round(35 + Math.random() * 40),
      spend_category: i % 3 === 0 ? 'Groceries' : i % 3 === 1 ? 'Dining' : 'Utilities',
      mood_score: Math.min(10, Math.max(5, Math.round(8 + Math.cos(i) * 1.5))),
      energy_level: Math.min(10, Math.max(5, Math.round(7.5 + Math.sin(i * 1.2) * 1.8))),
      notes: i === 0 ? 'Felt super productive today. Good workout in the morning.' : null,
      created_at: new Date(Date.now() - i * 86400000).toISOString(),
    })
  }
  return entries
}

let storedMockEntries: DailyEntry[] = getMockDailyEntries()

export const mockCreateEntry = async (data: DailyEntryCreate): Promise<{ entry_id: string }> => {
  const newEntry: DailyEntry = {
    ...data,
    id: `entry-${Date.now()}`,
    user_id: 'demo-user-123',
    created_at: new Date().toISOString(),
  }
  storedMockEntries = [newEntry, ...storedMockEntries.filter(e => e.date !== data.date)]
  return { entry_id: newEntry.id }
}

export const getMockEntriesList = (): DailyEntry[] => storedMockEntries
