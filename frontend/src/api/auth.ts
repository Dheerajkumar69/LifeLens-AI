import client from './client'
import type { TokenResponse, User } from '../types/api.types'

export const authApi = {
  register: async (data: { email: string; password: string; full_name?: string }): Promise<TokenResponse> => {
    const res = await client.post('/api/auth/register', data)
    return res.data
  },

  login: async (email: string, password: string): Promise<TokenResponse> => {
    const formData = new URLSearchParams()
    formData.append('username', email)
    formData.append('password', password)
    const res = await client.post('/api/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    return res.data
  },

  getMe: async (): Promise<User> => {
    const res = await client.get('/api/auth/me')
    return res.data
  },

  forgotPassword: async (email: string): Promise<{ message: string; reset_token?: string }> => {
    const res = await client.post('/api/auth/forgot-password', { email })
    return res.data
  },

  resetPassword: async (token: string, new_password: string): Promise<{ message: string }> => {
    const res = await client.post('/api/auth/reset-password', { token, new_password })
    return res.data
  },
}
