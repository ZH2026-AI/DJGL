<template>
  <div class="module-page">
    <div class="page-header">
      <h1 class="page-title">个人中心</h1>
    </div>

    <el-row :gutter="24">
      <!-- 用户信息卡片 -->
      <el-col :xs="24" :sm="12">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">账号信息</div>
          </template>
          <div class="profile-avatar">{{ userInfo.username?.charAt(0)?.toUpperCase() || '?' }}</div>
          <el-form :model="userInfo" label-width="80px" label-position="left">
            <el-form-item label="用户名">
              <el-input :model-value="userInfo.username" disabled />
            </el-form-item>
            <el-form-item label="昵称">
              <el-input :model-value="userInfo.nickname || '—'" disabled />
            </el-form-item>
            <el-form-item label="角色">
              <el-tag :type="roleTagType(userInfo.role)" size="large">{{ roleLabel(userInfo.role) }}</el-tag>
            </el-form-item>
            <el-form-item label="所属组">
              <template v-if="userInfo.user_groups && userInfo.user_groups.length">
                <el-tag v-for="g in userInfo.user_groups" :key="g" size="small" type="info" style="margin-right: 4px;">{{ g }}</el-tag>
              </template>
              <span v-else style="color: var(--text-tertiary);">未分组</span>
            </el-form-item>
            <el-form-item label="注册时间">
              <span>{{ formatDate(userInfo.created_at) }}</span>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <!-- 修改密码卡片 -->
      <el-col :xs="24" :sm="12">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">修改密码</div>
          </template>
          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-width="80px"
            label-position="left"
          >
            <el-form-item label="旧密码" prop="oldPassword">
              <el-input
                v-model="passwordForm.oldPassword"
                type="password"
                show-password
                placeholder="请输入旧密码"
              />
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input
                v-model="passwordForm.newPassword"
                type="password"
                show-password
                placeholder="请输入新密码（至少6位）"
              />
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input
                v-model="passwordForm.confirmPassword"
                type="password"
                show-password
                placeholder="请再次输入新密码"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="loading" @click="handleChangePassword">修改密码</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import api from '../api'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const loading = ref(false)
const passwordFormRef = ref()

const userInfo = ref({
  username: '',
  nickname: '',
  role: '',
  user_groups: [],
  created_at: ''
})

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

function roleTagType(role) {
  return { superadmin: 'danger', admin: 'warning', user: 'info' }[role] || 'info'
}

function roleLabel(role) {
  return { superadmin: '超级管理员', admin: '管理员', user: '普通用户' }[role] || role
}

function formatDate(dateStr) {
  return dateStr ? new Date(dateStr).toLocaleString('zh-CN') : '—'
}

// 获取当前用户信息
async function fetchUserInfo() {
  try {
    const response = await api.get('/auth/me')
    if (response.data.success) {
      userInfo.value = response.data.data
    }
  } catch {
    // 回退到本地缓存
    if (authStore.user) {
      userInfo.value = { ...authStore.user }
    }
  }
}

// 修改密码
async function handleChangePassword() {
  if (!passwordFormRef.value) return
  const valid = await passwordFormRef.value.validate()
  if (!valid) return

  loading.value = true
  try {
    const response = await api.put('/auth/password', {
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })
    if (response.data.success) {
      ElMessage.success('密码修改成功')
      passwordForm.oldPassword = ''
      passwordForm.newPassword = ''
      passwordForm.confirmPassword = ''
      passwordFormRef.value.resetFields()
    } else {
      ElMessage.error(response.data.message || '修改密码失败')
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '修改密码失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchUserInfo()
})
</script>

<style scoped>
.card-header {
  font-weight: 600;
  font-size: 16px;
}

.profile-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary), var(--color-brand-purple));
  color: var(--text-inverse);
  font-size: 28px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 24px;
}
</style>
