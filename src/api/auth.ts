import client from './client'
import AsyncStorage from '@react-native-async-storage/async-storage'

export interface LoginPayload { email: string; password: string }
export interface RegisterPayload { email: string; password: string; full_name: string }
export interface TokenResponse { access_token: string; token_type: string }
export interface UserResponse { id: string; email: string; full_name: string }

export const authApi = {
  async login(data: LoginPayload): Promise<TokenResponse> {
    // FastAPI uses form data for login
    const form = new URLSearchParams()
    form.append('username', data.email)
    form.append('password', data.password)
    const res = await client.post('/api/auth/login', form.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    return res.data
  },

  async register(data: RegisterPayload): Promise<TokenResponse> {
    const res = await client.post('/api/auth/register', data)
    return res.data
  },

  async me(): Promise<UserResponse> {
    const res = await client.get('/api/auth/me')
    return res.data
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await client.patch('/api/auth/password', {
      current_password: currentPassword,
      new_password:     newPassword,
    })
  },

  async saveToken(token: string): Promise<void> {
    await AsyncStorage.setItem('access_token', token)
  },

  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem('access_token')
  },

  async clearToken(): Promise<void> {
    await AsyncStorage.removeItem('access_token')
  },
}
