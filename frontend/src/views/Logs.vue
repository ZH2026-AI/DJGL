<template>
  <div class="module-page">
    <div class="page-header">
      <h1 class="page-title">操作日志</h1>
      <div style="display: flex; gap: 12px;">
        <el-button @click="handleExport">
          <el-icon><Download /></el-icon>
          导出日志
        </el-button>
        <el-button type="danger" @click="handleClear">
          <el-icon><Delete /></el-icon>
          清空日志
        </el-button>
      </div>
    </div>

    <el-table :data="logs" v-loading="loading" stripe border style="width: 100%;">
      <template #empty>
        <div style="padding: 40px 0; color: var(--text-tertiary);">暂无日志数据</div>
      </template>
      <el-table-column prop="action" label="操作" width="120">
        <template #default="{ row }">
          <el-tag :type="actionTagType(row.action)" size="small">{{ row.action }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="target_type" label="对象类型" width="120" />
      <el-table-column prop="target_id" label="对象ID" width="120" show-overflow-tooltip>
        <template #default="{ row }">
          <span style="font-family: monospace; font-size: 12px;">{{ row.target_id || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="详情" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ formatDetails(row.details || row.detail) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="ip_address" label="IP地址" width="140">
        <template #default="{ row }">{{ row.ip_address || '—' }}</template>
      </el-table-column>
      <el-table-column label="操作时间" width="180">
        <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
      </el-table-column>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Delete } from '@element-plus/icons-vue'

const loading = ref(false)
const logs = ref([])
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

function actionTagType(action) {
  const types = {
    '登录': 'success',
    '登出': 'info',
    '创建': 'primary',
    '更新': 'warning',
    '删除': 'danger',
    '导入数据': 'success',
    '导出数据': 'info'
  }
  return types[action] || 'info'
}

function formatDate(dateStr) {
  return dateStr ? new Date(dateStr).toLocaleString('zh-CN') : '—'
}

function formatDetails(details) {
  if (!details) return '—'
  if (typeof details === 'string') {
    try {
      return JSON.stringify(JSON.parse(details))
    } catch {
      return details
    }
  }
  return JSON.stringify(details)
}

// 获取日志列表
async function fetchLogs() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    const response = await api.get('/logs', { params })
    if (response.data.success) {
      logs.value = response.data.data.list || response.data.data
      pagination.total = response.data.data.total || logs.value.length
    }
  } catch {
    ElMessage.error('获取日志列表失败')
  } finally {
    loading.value = false
  }
}

// 导出日志
async function handleExport() {
  try {
    ElMessage.info('正在导出日志...')
    const response = await api.get('/logs/export', { responseType: 'blob' })
    const blob = new Blob([response.data], { type: 'application/json' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `logs_export_${Date.now()}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch {
    ElMessage.error('导出失败')
  }
}

// 清空日志
async function handleClear() {
  try {
    await ElMessageBox.confirm('确定要清空所有操作日志吗？此操作不可恢复。', '警告', { type: 'warning' })
    const response = await api.delete('/logs/clear')
    if (response.data.success) {
      ElMessage.success('日志已清空')
      logs.value = []
      pagination.total = 0
    }
  } catch (error) {
    if (error !== 'cancel') ElMessage.error('清空失败')
  }
}

function handleSizeChange() {
  pagination.page = 1
  fetchLogs()
}

function handlePageChange() {
  fetchLogs()
}

onMounted(() => {
  fetchLogs()
})
</script>

<style scoped>
.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  padding: 12px 0;
}
</style>
