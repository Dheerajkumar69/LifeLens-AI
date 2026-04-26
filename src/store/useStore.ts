import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

interface User {
  id:        string
  email:     string
  full_name: string
}

interface AppState {
  // Auth
  user:         User | null
  accessToken:  string | null

  // Permissions granted
  healthConnectGranted:  boolean
  usageStatsGranted:     boolean
  notificationsGranted:  boolean

  // Settings
  notificationHour: number   // 21 = 9 PM

  // Actions
  setUser:        (user: User | null)    => void
  setToken:       (token: string | null) => void
  setHealthConnectGranted:  (v: boolean) => void
  setUsageStatsGranted:     (v: boolean) => void
  setNotificationsGranted:  (v: boolean) => void
  setNotificationHour:      (h: number)  => void
  logout: () => void
}

const useStore = create<AppState>()(
  persist(
    (set) => ({
      user:          null,
      accessToken:   null,

      healthConnectGranted:  false,
      usageStatsGranted:     false,
      notificationsGranted:  false,
      notificationHour:      21,

      setUser:    (user)  => set({ user }),
      setToken:   (token) => set({ accessToken: token }),
      setHealthConnectGranted:  (v) => set({ healthConnectGranted: v }),
      setUsageStatsGranted:     (v) => set({ usageStatsGranted: v }),
      setNotificationsGranted:  (v) => set({ notificationsGranted: v }),
      setNotificationHour:      (h) => set({ notificationHour: h }),

      logout: () => set({ user: null, accessToken: null }),
    }),
    {
      name:    'lifelens-mobile-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user:                 state.user,
        accessToken:          state.accessToken,
        healthConnectGranted: state.healthConnectGranted,
        usageStatsGranted:    state.usageStatsGranted,
        notificationsGranted: state.notificationsGranted,
        notificationHour:     state.notificationHour,
      }),
    }
  )
)

export default useStore
