import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../api'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

  const isAuthenticated = computed(() => !!token.value)

  const isSuperAdmin = computed(() => user.value?.role === 'superadmin')
  const isAdmin = computed(() => ['superadmin', 'admin'].includes(user.value?.role))
  const isUser = computed(() => user.value?.role === 'user')

  async function login(username, password) {
    try {
      const response = await api.post('/auth/login', { username, password })
      if (response.data.success) {
        token.value = response.data.data.token
        user.value = response.data.data.user
        localStorage.setItem('token', token.value)
        localStorage.setItem('user', JSON.stringify(user.value))
        return { success: true }
      }
      return { success: false, message: response.data.message }
    } catch (error) {
      return { success: false, message: error.response?.data?.message || '登录失败' }
    }
  }

  async function logout() {
    // 先清除本地状态，防止 401 拦截器递归调用
    const currentToken = token.value
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    try {
      await api.post('/auth/logout')
    } catch (error) {
      // 登出接口失败不影响本地清理
    }
  }

  async function fetchUserInfo() {
    try {
      const response = await api.get('/auth/me')
      if (response.data.success) {
        user.value = response.data.data
        localStorage.setItem('user', JSON.stringify(user.value))
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
    }
  }

  async function changePassword(oldPassword, newPassword) {
    try {
      const response = await api.put('/auth/password', { oldPassword, newPassword })
      return { success: response.data.success, message: response.data.message }
    } catch (error) {
      return { success: false, message: error.response?.data?.message || '修改密码失败' }
    }
  }

  return {
    token,
    user,
    isAuthenticated,
    isSuperAdmin,
    isAdmin,
    isUser,
    login,
    logout,
    fetchUserInfo,
    changePassword
  }
})
