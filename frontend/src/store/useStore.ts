import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { subDays } from 'date-fns'

interface User {
  id: string
  email: string
  name: string
}

interface AppState {
  user: User | null
  accessToken: string | null
  isDemoMode: boolean
  dateRange: { start: Date; end: Date }
  sidebarOpen: boolean
  setUser: (user: User | null) => void
  setToken: (token: string | null) => void
  setDemoMode: (isDemo: boolean) => void
  setDateRange: (range: { start: Date; end: Date }) => void
  setSidebarOpen: (open: boolean) => void
  logout: () => void
}

const defaultDateRange = () => ({
  start: subDays(new Date(), 30),
  end: new Date(),
})

const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isDemoMode: false,
      dateRange: defaultDateRange(),
      sidebarOpen: true,
      setUser: (user) => set({ user }),
      setToken: (accessToken) => set({ accessToken }),
      setDemoMode: (isDemoMode) => set({ isDemoMode }),
      setDateRange: (dateRange) => set({ dateRange }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      logout: () => set({ user: null, accessToken: null, isDemoMode: false }),
    }),
    {
      name: 'lifelens-store',
      // Only persist auth state — dateRange is session-specific
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        isDemoMode: state.isDemoMode,
      }),
    }
  )
)

export default useStore
