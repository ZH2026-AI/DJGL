<template>
  <div class="data-list-page module-page">
    <!-- 页面标题区 -->
    <div class="page-header">
      <div>
        <h1 class="page-title">数据列表</h1>
        <p class="page-subtitle">导入并管理投放数据</p>
      </div>
      <div class="page-header-actions">
        <el-button type="primary" @click="showUpload = true">
          <el-icon><Upload /></el-icon> 导入Excel
        </el-button>
        <el-button @click="openImportRecords">
          <el-icon><List /></el-icon> 导入记录
        </el-button>
        <el-button @click="handleExportDetail">
          <el-icon><Download /></el-icon> 导出明细
        </el-button>
        <el-button @click="handleExportSummary">
          <el-icon><Document /></el-icon> 导出汇总
        </el-button>
        <el-button type="danger" @click="handleClearAll">
          <el-icon><Delete /></el-icon> 一键清除
        </el-button>
      </div>
    </div>

    <!-- 筛选区 -->
    <div class="filter-section">
      <div class="filter-row">
        <div class="date-presets">
          <el-button
            v-for="p in datePresets"
            :key="p.label"
            :type="activePreset === p.label ? 'primary' : 'default'"
            size="small"
            @click="applyPreset(p)"
          >{{ p.label }}</el-button>
        </div>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 260px"
          @change="onDateChange"
        />
        <el-input
          v-model="searchText"
          placeholder="搜索账户/投手/产品"
          clearable
          style="width: 200px"
          @clear="handleSearch"
          @keyup.enter="handleSearch"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-card-icon indigo">📊</div>
        <div class="stat-card-body">
          <div class="stat-number">{{ formatNumber(summary.total_rows) }}</div>
          <div class="stat-label">总数据行</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon indigo">💰</div>
        <div class="stat-card-body">
          <div class="stat-number">{{ formatNumber(summary.total_cost) }}</div>
          <div class="stat-label">总消耗</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon emerald">📱</div>
        <div class="stat-card-body">
          <div class="stat-number">{{ formatNumber(summary.total_iap) }}</div>
          <div class="stat-label">总IAP回收</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon amber">📺</div>
        <div class="stat-card-body">
          <div class="stat-number">{{ formatNumber(summary.total_iaa) }}</div>
          <div class="stat-label">总IAA回收</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon rose">🎁</div>
        <div class="stat-card-body">
          <div class="stat-number">{{ formatNumber(summary.total_grant) }}</div>
          <div class="stat-label">总赠款消耗</div>
        </div>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="table-container">
      <el-table
        :data="tableData"
        v-loading="loading"
        stripe
        style="width: 100%"
        :default-sort="{ prop: '数据日期', order: 'descending' }"
        @sort-change="handleSortChange"
      >
        <el-table-column prop="数据日期" label="数据日期" width="120" sortable="custom" />
        <el-table-column prop="账户名称" label="账户名称" min-width="140" show-overflow-tooltip />
        <el-table-column prop="名字" label="投手" width="100" />
        <el-table-column prop="产品名称" label="产品名称" min-width="140" show-overflow-tooltip />
        <el-table-column prop="代理商" label="代理商" width="100" />
        <el-table-column prop="类型" label="类型" width="90" />
        <el-table-column prop="消耗" label="消耗" width="120" sortable="custom" align="right">
          <template #default="{ row }">{{ formatNumber(row['消耗']) }}</template>
        </el-table-column>
        <el-table-column prop="IAP回收" label="IAP回收" width="120" sortable="custom" align="right">
          <template #default="{ row }">{{ formatNumber(row['IAP回收']) }}</template>
        </el-table-column>
        <el-table-column prop="IAA回收" label="IAA回收" width="120" sortable="custom" align="right">
          <template #default="{ row }">{{ formatNumber(row['IAA回收']) }}</template>
        </el-table-column>
        <el-table-column prop="赠款消耗" label="赠款消耗" width="120" sortable="custom" align="right">
          <template #default="{ row }">{{ formatNumber(row['赠款消耗']) }}</template>
        </el-table-column>
        <el-table-column label="ROI" width="100" sortable="custom" align="center">
          <template #default="{ row }">
            <span :class="getRoiClass(row._roi)">{{ formatRoi(row._roi) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="利润" width="130" sortable="custom" align="right">
          <template #default="{ row }">
            <span :class="getProfitClass(row._profit)">{{ formatProfit(row._profit) }}</span>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, sizes, prev, pager, next"
          :page-sizes="[10, 30, 50, 100, 200]"
          @current-change="fetchData"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- 导入Excel弹窗 -->
    <el-dialog v-model="showUpload" title="导入Excel" width="500px" :close-on-click-modal="false">
      <el-upload
        drag
        :action="uploadUrl"
        :headers="uploadHeaders"
        :on-success="onUploadSuccess"
        :on-error="onUploadError"
        :before-upload="beforeUpload"
        accept=".xlsx,.xls"
      >
        <el-icon class="el-icon--upload"><Upload /></el-icon>
        <div class="el-upload__text">拖拽文件到这里或 <em>点击选择</em></div>
        <template #tip>
          <div class="el-upload__tip">支持 .xlsx / .xls 文件</div>
        </template>
      </el-upload>
      <template #footer>
        <el-button @click="showUpload = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 导入记录弹窗 -->
    <el-dialog v-model="showImportRecords" title="导入记录" width="650px">
      <div v-loading="recordsLoading">
        <el-table :data="importRecords" stripe style="width: 100%">
          <el-table-column prop="import_time" label="导入时间" width="180" />
          <el-table-column prop="row_count" label="数据条数" width="100" />
          <el-table-column prop="total_cost" label="总消耗" width="120">
            <template #default="{ row }">{{ formatNumber(row.total_cost) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="80" align="center">
            <template #default="{ row }">
              <el-button type="danger" link size="small" @click="handleDeleteRecord(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div v-if="!importRecords.length && !recordsLoading" class="empty-hint">暂无导入记录</div>
      </div>
      <template #footer>
        <el-button type="danger" @click="handleClearAllRecords">一键清除全部</el-button>
        <el-button @click="showImportRecords = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Upload, Download, List, Delete, Search, Document } from '@element-plus/icons-vue'
import { formatNumber, formatRoi, formatProfit, getRoiClass, getProfitClass } from '../utils/format'

const FORMULA_SAFE_RE = /^[0-9a-zA-Z_.+\-*/() ]+$/
const DEFAULT_ROI_FORMULA = '(iap+iaa)/cost'
const DEFAULT_PROFIT_FORMULA = '(iap+iaa)-cost'

function safeEval(formula, values) {
  if (!formula) return null
  let s = formula.trim()
  if (!FORMULA_SAFE_RE.test(s)) return null
  for (const [k, v] of Object.entries(values)) {
    s = s.replace(new RegExp(`\\b${k}\\b`, 'g'), String(parseFloat(v) || 0))
  }
  if (!/^[0-9+\-*/(). ]+$/.test(s)) return null
  try {
    const r = new Function(`"use strict"; return (${s});`)()
    return typeof r === 'number' && isFinite(r) ? Math.round(r * 10000) / 10000 : null
  } catch { return null }
}

function enrichRows(rows) {
  return rows.map(r => {
    const vals = {
      cost: Number(r['消耗']) || 0,
      iap: Number(r['IAP回收']) || 0,
      iaa: Number(r['IAA回收']) || 0,
      grant: Number(r['赠款消耗']) || 0
    }
    return {
      ...r,
      _roi: safeEval(DEFAULT_ROI_FORMULA, vals),
      _profit: safeEval(DEFAULT_PROFIT_FORMULA, vals)
    }
  })
}

const loading = ref(false)
const recordsLoading = ref(false)
const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(30)
const summary = ref({ total_rows: 0, total_cost: 0, total_iap: 0, total_iaa: 0, total_grant: 0 })
const dateRange = ref(null)
const searchText = ref('')
const showUpload = ref(false)
const showImportRecords = ref(false)
const importRecords = ref([])
const sortProp = ref('')
const sortOrder = ref('')
const activePreset = ref('')

const datePresets = [
  { label: '今天', getRange: () => { const d = new Date(); const s = d.toISOString().slice(0, 10); return [s, s]; } },
  { label: '昨天', getRange: () => { const d = new Date(); d.setDate(d.getDate() - 1); const s = d.toISOString().slice(0, 10); return [s, s]; } },
  { label: '最近7天', getRange: () => { const e = new Date(); const s = new Date(); s.setDate(s.getDate() - 6); return [s.toISOString().slice(0, 10), e.toISOString().slice(0, 10)]; } },
  { label: '最近30天', getRange: () => { const e = new Date(); const s = new Date(); s.setDate(s.getDate() - 29); return [s.toISOString().slice(0, 10), e.toISOString().slice(0, 10)]; } },
  { label: '本月', getRange: () => { const d = new Date(); const s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; return [s, d.toISOString().slice(0, 10)]; } },
  { label: '上月', getRange: () => { const d = new Date(); d.setDate(0); const end = d.toISOString().slice(0, 10); const s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; return [s, end]; } }
]

const uploadUrl = '/api/ad-data/upload'
const uploadHeaders = computed(() => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
})

function applyPreset(preset) {
  activePreset.value = preset.label
  dateRange.value = preset.getRange()
  handleSearch()
}

function onDateChange() {
  activePreset.value = ''
  handleSearch()
}

function handleSearch() {
  page.value = 1
  fetchData()
}

function handleSizeChange() {
  page.value = 1
  fetchData()
}

function handleSortChange({ prop, order }) {
  sortProp.value = prop || ''
  sortOrder.value = order || ''
  fetchData()
}

async function fetchData() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    if (searchText.value) params.search = searchText.value
    if (sortProp.value) {
      params.sortBy = sortProp.value
      params.sortOrder = sortOrder.value === 'ascending' ? 'asc' : 'desc'
    }
    const [dataRes, summaryRes] = await Promise.all([
      api.get('/ad-data', { params }),
      api.get('/ad-data/summary', { params: dateRange.value && dateRange.value.length === 2 ? { startDate: dateRange.value[0], endDate: dateRange.value[1] } : {} })
    ])
    if (dataRes.data.success) {
      const payload = dataRes.data.data || {}
      const list = Array.isArray(payload) ? payload : (payload.list || [])
      tableData.value = enrichRows(list)
      total.value = payload.total ?? dataRes.data.total ?? 0
    }
    if (summaryRes.data.success) {
      summary.value = summaryRes.data.data || {}
    }
  } catch (e) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

function beforeUpload(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  if (!['xlsx', 'xls'].includes(ext)) {
    ElMessage.error('只能上传 .xlsx / .xls 文件')
    return false
  }
  return true
}

function onUploadSuccess(res) {
  if (res.success) {
    ElMessage.success('导入成功')
    showUpload.value = false
    fetchData()
  } else {
    ElMessage.error(res.message || '导入失败')
  }
}

function onUploadError() {
  ElMessage.error('导入失败')
}

async function handleExportDetail() {
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    if (searchText.value) params.search = searchText.value
    const res = await api.get('/ad-data/export', { params, responseType: 'blob' })
    downloadBlob(res.data, `投放明细_${new Date().toISOString().slice(0, 10)}.xlsx`)
    ElMessage.success('导出成功')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}

async function handleExportSummary() {
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await api.get('/ad-data/export-summary', { params, responseType: 'blob' })
    downloadBlob(res.data, `投放汇总_${new Date().toISOString().slice(0, 10)}.xlsx`)
    ElMessage.success('导出成功')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}

function downloadBlob(data, filename) {
  const url = window.URL.createObjectURL(new Blob([data]))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.URL.revokeObjectURL(url)
}

async function openImportRecords() {
  showImportRecords.value = true
  await fetchImportRecords()
}

async function fetchImportRecords() {
  recordsLoading.value = true
  try {
    const res = await api.get('/ad-data/import-records')
    if (res.data.success) importRecords.value = res.data.data || []
  } catch (e) {
    ElMessage.error('获取导入记录失败')
  } finally {
    recordsLoading.value = false
  }
}

async function handleDeleteRecord(row) {
  try {
    await ElMessageBox.confirm('确定删除该导入批次的数据吗？', '确认删除', { type: 'warning' })
    const res = await api.delete(`/ad-data/import-records/${encodeURIComponent(row.import_time)}`)
    if (res.data.success) {
      ElMessage.success('删除成功')
      fetchImportRecords()
      fetchData()
    } else {
      ElMessage.error(res.data.message || '删除失败')
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('删除失败')
  }
}

async function handleClearAllRecords() {
  try {
    await ElMessageBox.confirm('确定清除所有导入记录及对应数据吗？此操作不可恢复！', '一键清除', { type: 'warning' })
    const res = await api.post('/ad-data/clear-all')
    if (res.data.success) {
      ElMessage.success('已清除全部记录')
      fetchImportRecords()
      fetchData()
    } else {
      ElMessage.error(res.data.message || '清除失败')
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('清除失败')
  }
}

async function handleClearAll() {
  try {
    await ElMessageBox.confirm('确定清除所有投放数据吗？此操作不可恢复！', '一键清除', { type: 'warning' })
    const res = await api.post('/ad-data/clear-all')
    if (res.data.success) {
      ElMessage.success('清除成功')
      fetchData()
    } else {
      ElMessage.error(res.data.message || '清除失败')
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('清除失败')
  }
}

onMounted(() => fetchData())
</script>

<style scoped>
.page-subtitle {
  font-size: 0.875rem;
  color: var(--text-tertiary);
  margin: 4px 0 0;
}

.filter-section {
  margin-bottom: 1.25rem;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.date-presets {
  display: flex;
  gap: 4px;
}
</style>
