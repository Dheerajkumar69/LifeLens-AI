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
  dateRange: { start: Date; end: Date }
  sidebarOpen: boolean
  setUser: (user: User | null) => void
  setToken: (token: string | null) => void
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
      dateRange: defaultDateRange(),
      sidebarOpen: true,
      setUser: (user) => set({ user }),
      setToken: (accessToken) => set({ accessToken }),
      setDateRange: (dateRange) => set({ dateRange }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      logout: () => set({ user: null, accessToken: null }),
    }),
    {
      name: 'lifelens-store',
      // Only persist auth state — dateRange is session-specific
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
      }),
    }
  )
)

export default useStore
