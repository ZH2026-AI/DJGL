import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { ElMessage } from 'element-plus'
import router from '../router'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore()
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

let isLoggingOut = false

api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response

      if (error.config.url === '/auth/login') {
        return Promise.reject(error)
      }

      if (status === 401) {
        if (!isLoggingOut) {
          isLoggingOut = true
          const authStore = useAuthStore()
          if (authStore.token) {
            authStore.logout()
            router.push('/login')
            ElMessage.error('登录已过期，请重新登录')
          }
          setTimeout(() => { isLoggingOut = false }, 1000)
        }
        return Promise.reject(error)
      } else if (status === 403) {
        ElMessage.error(data.message || '权限不足')
      } else if (status >= 500) {
        ElMessage.error('服务器错误，请稍后重试')
      }

      return Promise.reject(error)
    }

    ElMessage.error('网络错误，请检查网络连接')
    return Promise.reject(error)
  }
)

export default api
