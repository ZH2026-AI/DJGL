<template>
  <div class="module-page">
    <div class="page-header">
      <h1 class="page-title">用户管理</h1>
      <el-button type="primary" @click="openUserDialog()">
        <el-icon><Plus /></el-icon>
        创建用户
      </el-button>
    </div>

    <el-tabs v-model="activeTab">
      <!-- 用户列表 -->
      <el-tab-pane label="用户列表" name="users">
        <el-table :data="users" v-loading="loading" stripe border style="width: 100%">
          <el-table-column prop="username" label="用户名" min-width="120" show-overflow-tooltip>
            <template #default="{ row }">
              <span style="font-weight: 600;">{{ row.username }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="nickname" label="昵称" min-width="120" show-overflow-tooltip />
          <el-table-column label="角色" width="120" align="center">
            <template #default="{ row }">
              <el-tag :type="roleTagType(row.role)" size="small">{{ roleLabel(row.role) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="公式编辑" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.can_edit_formula ? 'success' : 'info'" size="small">
                {{ row.can_edit_formula ? '允许' : '禁止' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="所属组" min-width="160">
            <template #default="{ row }">
              <template v-if="row.user_groups && row.user_groups.length">
                <el-tag v-for="g in row.user_groups" :key="g" size="small" type="info" style="margin-right: 4px;">{{ g }}</el-tag>
              </template>
              <span v-else style="color: var(--text-tertiary);">—</span>
            </template>
          </el-table-column>
          <el-table-column label="最后登录" width="180">
            <template #default="{ row }">{{ formatDate(row.last_login) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="280" fixed="right" align="center">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="openUserDialog(row)">编辑</el-button>
              <el-button type="warning" link size="small" @click="openRoleDialog(row)">角色</el-button>
              <el-button type="info" link size="small" @click="toggleFormulaPermission(row)">
                {{ row.can_edit_formula ? '禁止公式' : '允许公式' }}
              </el-button>
              <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 操作日志 -->
      <el-tab-pane label="操作日志" name="logs">
        <div style="display: flex; justify-content: flex-end; margin-bottom: 12px;">
          <el-button type="danger" @click="handleClearLogs">
            <el-icon><Delete /></el-icon>
            清空日志
          </el-button>
        </div>
        <el-table :data="logs" v-loading="logLoading" stripe border style="width: 100%;">
          <el-table-column prop="username" label="操作人" width="120" />
          <el-table-column prop="operation" label="操作" width="150" />
          <el-table-column prop="detail" label="详情" min-width="240" show-overflow-tooltip />
          <el-table-column prop="ip_address" label="IP地址" width="140" />
          <el-table-column label="时间" width="180">
            <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 创建/编辑用户对话框 -->
    <el-dialog
      v-model="userDialogVisible"
      :title="isEdit ? '编辑用户' : '创建用户'"
      width="460px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form ref="userFormRef" :model="userForm" :rules="userRules" label-width="80px" label-position="left">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="userForm.username" :disabled="isEdit" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item v-if="!isEdit" label="密码" prop="password">
          <el-input v-model="userForm.password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="userForm.nickname" placeholder="请输入昵称" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="userForm.role" style="width: 100%;">
            <el-option label="超级管理员" value="superadmin" />
            <el-option label="管理员" value="admin" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="userForm.status">
            <el-radio :label="1">启用</el-radio>
            <el-radio :label="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="所属组">
          <el-select v-model="userForm.user_groups" multiple placeholder="选择所属组" style="width: 100%;">
            <el-option v-for="g in groupOptions" :key="g" :label="g" :value="g" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="userDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleUserSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 修改角色对话框 -->
    <el-dialog
      v-model="roleDialogVisible"
      title="修改用户角色"
      width="400px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-width="80px" label-position="left">
        <el-form-item label="用户名">
          <span>{{ currentUser?.username }}</span>
        </el-form-item>
        <el-form-item label="当前角色">
          <el-tag :type="roleTagType(currentUser?.role)">{{ roleLabel(currentUser?.role) }}</el-tag>
        </el-form-item>
        <el-form-item label="新角色">
          <el-select v-model="newRole" style="width: 100%;">
            <el-option label="超级管理员" value="superadmin" />
            <el-option label="管理员" value="admin" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleRoleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'

const activeTab = ref('users')
const loading = ref(false)
const logLoading = ref(false)
const users = ref([])
const logs = ref([])

const groupOptions = ['深圳一组', '深圳二组', '剪辑组']

// 用户对话框
const userDialogVisible = ref(false)
const isEdit = ref(false)
const editingId = ref(null)
const submitLoading = ref(false)
const userFormRef = ref()
const userForm = reactive({
  username: '',
  password: '',
  nickname: '',
  role: 'user',
  status: 1,
  user_groups: []
})
const userRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }, { min: 6, message: '密码至少6位', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

// 角色对话框
const roleDialogVisible = ref(false)
const currentUser = ref(null)
const newRole = ref('')

function roleTagType(role) {
  return { superadmin: 'danger', admin: 'warning', user: 'info' }[role] || 'info'
}

function roleLabel(role) {
  return { superadmin: '超级管理员', admin: '管理员', user: '普通用户' }[role] || role
}

function formatDate(dateStr) {
  return dateStr ? new Date(dateStr).toLocaleString('zh-CN') : '—'
}

// 获取用户列表
async function fetchUsers() {
  loading.value = true
  try {
    const response = await api.get('/users')
    if (response.data.success) {
      users.value = response.data.data.list || response.data.data
    }
  } catch {
    ElMessage.error('获取用户列表失败')
  } finally {
    loading.value = false
  }
}

// 获取操作日志
async function fetchLogs() {
  logLoading.value = true
  try {
    const response = await api.get('/users/operation-logs')
    if (response.data.success) {
      logs.value = response.data.data || []
    }
  } catch {
    ElMessage.error('获取操作日志失败')
  } finally {
    logLoading.value = false
  }
}

// 打开用户对话框
function openUserDialog(user = null) {
  if (user) {
    isEdit.value = true
    editingId.value = user.id
    Object.assign(userForm, {
      username: user.username,
      password: '',
      nickname: user.nickname || '',
      role: user.role,
      status: user.status ?? 1,
      user_groups: [...(user.user_groups || [])]
    })
  } else {
    isEdit.value = false
    editingId.value = null
    Object.assign(userForm, {
      username: '',
      password: '',
      nickname: '',
      role: 'user',
      status: 1,
      user_groups: []
    })
  }
  userDialogVisible.value = true
}

// 提交用户表单
async function handleUserSubmit() {
  if (!userFormRef.value) return
  await userFormRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const url = isEdit.value ? `/users/${editingId.value}` : '/users'
      const method = isEdit.value ? 'put' : 'post'
      const payload = isEdit.value
        ? { nickname: userForm.nickname, role: userForm.role, status: userForm.status, user_groups: userForm.user_groups }
        : { username: userForm.username, password: userForm.password, nickname: userForm.nickname, role: userForm.role, user_groups: userForm.user_groups }
      const response = await api[method](url, payload)
      if (response.data.success) {
        ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
        userDialogVisible.value = false
        fetchUsers()
      }
    } catch {
      ElMessage.error('操作失败')
    } finally {
      submitLoading.value = false
    }
  })
}

// 打开角色对话框
function openRoleDialog(user) {
  currentUser.value = user
  newRole.value = user.role
  roleDialogVisible.value = true
}

// 提交角色修改
async function handleRoleSubmit() {
  submitLoading.value = true
  try {
    const response = await api.put(`/users/${currentUser.value.id}/role`, { role: newRole.value })
    if (response.data.success) {
      ElMessage.success('角色修改成功')
      roleDialogVisible.value = false
      fetchUsers()
    }
  } catch {
    ElMessage.error('修改失败')
  } finally {
    submitLoading.value = false
  }
}

// 切换公式编辑权限
async function toggleFormulaPermission(user) {
  try {
    const newVal = !user.can_edit_formula
    const response = await api.post(`/users/${user.id}/formula-permission`, { can_edit_formula: newVal })
    if (response.data.success) {
      ElMessage.success(newVal ? '已允许公式编辑' : '已禁止公式编辑')
      fetchUsers()
    }
  } catch {
    ElMessage.error('操作失败')
  }
}

// 删除用户
async function handleDelete(user) {
  try {
    await ElMessageBox.confirm(`确定要删除用户"${user.username}"吗？`, '提示', { type: 'warning' })
    const response = await api.delete(`/users/${user.id}`)
    if (response.data.success) {
      ElMessage.success('删除成功')
      fetchUsers()
    }
  } catch (error) {
    if (error !== 'cancel') ElMessage.error('删除失败')
  }
}

// 清空操作日志
async function handleClearLogs() {
  try {
    await ElMessageBox.confirm('确定要清空所有操作日志吗？此操作不可恢复。', '警告', { type: 'warning' })
    const response = await api.delete('/users/operation-logs')
    if (response.data.success) {
      ElMessage.success('日志已清空')
      logs.value = []
    }
  } catch (error) {
    if (error !== 'cancel') ElMessage.error('清空失败')
  }
}

watch(activeTab, (tab) => {
  if (tab === 'logs') fetchLogs()
})

onMounted(() => {
  fetchUsers()
})
</script>

<style scoped>
</style>
