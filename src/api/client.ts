import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Point at your machine's local FastAPI instance
// When running on a physical device via USB, use your computer's LAN IP
// Find it with: ip addr show | grep "inet 192"
const BASE_URL = 'http://103.211.20.145:8000'  // ← USER: replace with your machine's LAN IP

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
client.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 (token expired) — clear token and let navigator redirect
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('access_token')
    }
    return Promise.reject(error)
  }
)

export default client
