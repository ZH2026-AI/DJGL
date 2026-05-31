<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-card-header">
        <div class="login-card-logo">
          <el-icon :size="28"><Monitor /></el-icon>
        </div>
        <h1 class="login-card-title">短剧数据管理平台</h1>
        <p class="login-card-subtitle">请登录您的管理账号</p>
      </div>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        @keyup.enter="handleLogin"
        size="large"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            class="login-btn"
            @click="handleLogin"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-features-row">
        <span class="login-feature-tag">剧目管理</span>
        <span class="login-feature-dot">&middot;</span>
        <span class="login-feature-tag">数据分析</span>
        <span class="login-feature-dot">&middot;</span>
        <span class="login-feature-tag">ROI调控</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ElMessage } from 'element-plus'
import { User, Lock, Monitor } from '@element-plus/icons-vue'

const router = useRouter()
const authStore = useAuthStore()
const loginFormRef = ref()
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

async function handleLogin() {
  if (loading.value) return
  if (!loginFormRef.value) return

  loading.value = true
  try {
    const valid = await loginFormRef.value.validate()
    if (!valid) return

    const result = await authStore.login(loginForm.username, loginForm.password)

    if (result.success) {
      ElMessage.success('登录成功')
      router.push('/')
    } else {
      ElMessage.error(result.message || '登录失败')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--border-default) 0%, var(--border-strong) 50%, var(--text-tertiary) 100%);
  padding: 20px;
}

.login-card {
  width: 100%;
  max-width: 400px;
  background: var(--bg-surface);
  border-radius: var(--radius-xl);
  padding: 40px 36px 32px;
  box-shadow: var(--shadow-lg), var(--shadow-sm);
}

.login-card-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-card-logo {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--color-primary), var(--color-brand-purple));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-inverse);
  margin-bottom: 16px;
}

.login-card-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 6px;
}

.login-card-subtitle {
  font-size: 14px;
  color: var(--text-tertiary);
  margin: 0;
}

.login-card :deep(.el-form-item) {
  margin-bottom: 22px;
}

.login-card :deep(.el-input__wrapper) {
  border-radius: var(--radius);
  padding: 4px 12px;
  box-shadow: 0 0 0 1px var(--border-default) inset;
  transition: box-shadow var(--transition-fast);
}

.login-card :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--border-strong) inset;
}

.login-card :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 2px var(--color-primary-glow) inset;
}

.login-btn {
  width: 100%;
  height: 44px;
  border-radius: var(--radius);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 2px;
}

.login-features-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--border-light);
}

.login-feature-tag {
  font-size: 13px;
  color: var(--text-secondary);
}

.login-feature-dot {
  font-size: 13px;
  color: var(--border-strong);
}
</style>
