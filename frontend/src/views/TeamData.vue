<template>
  <div class="team-page module-page">
    <!-- 页面标题区 -->
    <div class="page-header">
      <div>
        <h1 class="page-title">团队数据</h1>
      </div>
      <div class="page-header-actions">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 260px"
          popper-class="system-date-popper"
          :shortcuts="dateShortcuts"
          @change="fetchData"
        />
        <el-button @click="fetchData">
          <el-icon><Refresh /></el-icon> 刷新
        </el-button>
        <el-button @click="handleExport">
          <el-icon><Download /></el-icon> 导出
        </el-button>
        <el-button type="warning" @click="handleClearCache">
          <el-icon><Delete /></el-icon> 清除缓存
        </el-button>
      </div>
    </div>

    <!-- 顶部指标卡片 -->
    <div class="stats-grid team-stats-grid">
      <div class="stat-card">
        <div class="stat-card-icon indigo">💰</div>
        <div class="stat-card-body">
          <div class="stat-number">{{ formatNumber(topMetrics.totalCost) }}</div>
          <div class="stat-label">总消耗</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon emerald">📈</div>
        <div class="stat-card-body">
          <div class="stat-number">{{ formatNumber(topMetrics.totalRevenue) }}</div>
          <div class="stat-label">总收入(IAP+IAA)</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon amber">📊</div>
        <div class="stat-card-body">
          <div class="stat-number" :class="getRoiClass(topMetrics.avgRoi)">{{ formatRoi(topMetrics.avgRoi) }}</div>
          <div class="stat-label">平均ROI</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon rose">💵</div>
        <div class="stat-card-body">
          <div class="stat-number" :class="getProfitClass(topMetrics.totalProfit)">{{ formatProfit(topMetrics.totalProfit) }}</div>
          <div class="stat-label">总利润</div>
        </div>
      </div>
    </div>

    <!-- 投手业绩表 -->
    <div class="table-container team-table-section">
      <div class="section-header">投手业绩</div>
      <div class="table-scroll-wrap">
        <el-table :data="pitchers" v-loading="loading" stripe style="width: 100%" @sort-change="(s) => handleSort(s, 'pitchers')">
          <el-table-column prop="name" label="投手" min-width="140" fixed="left" />
          <el-table-column prop="cost" label="消耗" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.cost) }}</template>
          </el-table-column>
          <el-table-column prop="iap" label="IAP回收" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.iap) }}</template>
          </el-table-column>
          <el-table-column prop="iaa" label="IAA回收" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.iaa) }}</template>
          </el-table-column>
          <el-table-column prop="grant_cost" label="赠款消耗" min-width="110" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.grant_cost) }}</template>
          </el-table-column>
          <el-table-column prop="roi" label="ROI" min-width="100" sortable="custom" align="center">
            <template #default="{ row }">
              <span :class="getRoiClass(row.roi)">{{ formatRoi(row.roi) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="profit" label="利润" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">
              <span :class="getProfitClass(row.profit)">{{ formatProfit(row.profit) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="roi" label="趋势" min-width="70" align="center">
            <template #default="{ row }">
              <span :style="{ color: getTrendColor(row.roi), fontWeight: 700, fontSize: '16px' }">{{ getTrendIcon(row.roi) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div v-if="pitchersSummary" class="summary-row">
        <span class="summary-label">合计</span>
        <span class="summary-val">{{ formatNumber(pitchersSummary.cost) }}</span>
        <span class="summary-val">{{ formatNumber(pitchersSummary.iap) }}</span>
        <span class="summary-val">{{ formatNumber(pitchersSummary.iaa) }}</span>
        <span class="summary-val">{{ formatNumber(pitchersSummary.grant_cost) }}</span>
        <span class="summary-val" :class="getRoiClass(pitchersSummary.roi)">{{ formatRoi(pitchersSummary.roi) }}</span>
        <span class="summary-val" :class="getProfitClass(pitchersSummary.profit)">{{ formatProfit(pitchersSummary.profit) }}</span>
        <span></span>
      </div>
    </div>

    <!-- 代理商汇总表 -->
    <div class="table-container team-table-section">
      <div class="section-header">代理商汇总</div>
      <div class="table-scroll-wrap">
        <el-table :data="agency" v-loading="loading" stripe style="width: 100%" @sort-change="(s) => handleSort(s, 'agency')">
          <el-table-column prop="name" label="代理商" min-width="140" fixed="left" />
          <el-table-column prop="cost" label="消耗" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.cost) }}</template>
          </el-table-column>
          <el-table-column prop="iap" label="IAP回收" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.iap) }}</template>
          </el-table-column>
          <el-table-column prop="iaa" label="IAA回收" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.iaa) }}</template>
          </el-table-column>
          <el-table-column prop="grant_cost" label="赠款消耗" min-width="110" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.grant_cost) }}</template>
          </el-table-column>
          <el-table-column prop="roi" label="ROI" min-width="100" sortable="custom" align="center">
            <template #default="{ row }">
              <span :class="getRoiClass(row.roi)">{{ formatRoi(row.roi) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="profit" label="利润" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">
              <span :class="getProfitClass(row.profit)">{{ formatProfit(row.profit) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div v-if="agencySummary" class="summary-row">
        <span class="summary-label">合计</span>
        <span class="summary-val">{{ formatNumber(agencySummary.cost) }}</span>
        <span class="summary-val">{{ formatNumber(agencySummary.iap) }}</span>
        <span class="summary-val">{{ formatNumber(agencySummary.iaa) }}</span>
        <span class="summary-val">{{ formatNumber(agencySummary.grant_cost) }}</span>
        <span class="summary-val" :class="getRoiClass(agencySummary.roi)">{{ formatRoi(agencySummary.roi) }}</span>
        <span class="summary-val" :class="getProfitClass(agencySummary.profit)">{{ formatProfit(agencySummary.profit) }}</span>
      </div>
    </div>

    <!-- 链路类型表 -->
    <div class="table-container team-table-section">
      <div class="section-header">链路类型</div>
      <div class="table-scroll-wrap">
        <el-table :data="typeData" v-loading="loading" stripe style="width: 100%" @sort-change="(s) => handleSort(s, 'typeData')">
          <el-table-column prop="name" label="类型" min-width="140" fixed="left" />
          <el-table-column prop="cost" label="消耗" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.cost) }}</template>
          </el-table-column>
          <el-table-column prop="iap" label="IAP回收" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.iap) }}</template>
          </el-table-column>
          <el-table-column prop="iaa" label="IAA回收" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.iaa) }}</template>
          </el-table-column>
          <el-table-column prop="grant_cost" label="赠款消耗" min-width="110" sortable="custom" align="right">
            <template #default="{ row }">{{ formatNumber(row.grant_cost) }}</template>
          </el-table-column>
          <el-table-column prop="roi" label="ROI" min-width="100" sortable="custom" align="center">
            <template #default="{ row }">
              <span :class="getRoiClass(row.roi)">{{ formatRoi(row.roi) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="profit" label="利润" min-width="120" sortable="custom" align="right">
            <template #default="{ row }">
              <span :class="getProfitClass(row.profit)">{{ formatProfit(row.profit) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div v-if="typeSummary" class="summary-row">
        <span class="summary-label">合计</span>
        <span class="summary-val">{{ formatNumber(typeSummary.cost) }}</span>
        <span class="summary-val">{{ formatNumber(typeSummary.iap) }}</span>
        <span class="summary-val">{{ formatNumber(typeSummary.iaa) }}</span>
        <span class="summary-val">{{ formatNumber(typeSummary.grant_cost) }}</span>
        <span class="summary-val" :class="getRoiClass(typeSummary.roi)">{{ formatRoi(typeSummary.roi) }}</span>
        <span class="summary-val" :class="getProfitClass(typeSummary.profit)">{{ formatProfit(typeSummary.profit) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Refresh, Delete } from '@element-plus/icons-vue'
import { formatNumber, formatRoi, formatProfit, getRoiClass, getProfitClass, getTrendIcon, getTrendColor } from '../utils/format'
import { dateShortcuts } from '../utils/dateShortcuts'

const loading = ref(false)
const dateRange = ref(null)
const pitchers = ref([])
const agency = ref([])
const typeData = ref([])

const sortState = ref({ pitchers: {}, agency: {}, typeData: {} })

const topMetrics = computed(() => {
  const list = pitchers.value
  if (!list.length) return { totalCost: 0, totalRevenue: 0, avgRoi: null, totalProfit: 0 }
  const totalCost = list.reduce((s, r) => s + (Number(r.cost) || 0), 0)
  const totalRevenue = list.reduce((s, r) => s + (Number(r.iap) || 0) + (Number(r.iaa) || 0), 0)
  const totalProfit = totalRevenue - totalCost
  const avgRoi = totalCost > 0 ? totalRevenue / totalCost : null
  return { totalCost, totalRevenue, avgRoi, totalProfit }
})

function calcSummary(list) {
  if (!list.length) return null
  const cost = list.reduce((s, r) => s + (Number(r.cost) || 0), 0)
  const iap = list.reduce((s, r) => s + (Number(r.iap) || 0), 0)
  const iaa = list.reduce((s, r) => s + (Number(r.iaa) || 0), 0)
  const grant_cost = list.reduce((s, r) => s + (Number(r.grant_cost) || 0), 0)
  const revenue = iap + iaa
  const roi = cost > 0 ? revenue / cost : null
  const profit = revenue - cost
  return { cost, iap, iaa, grant_cost, roi, profit }
}

const pitchersSummary = computed(() => calcSummary(pitchers.value))
const agencySummary = computed(() => calcSummary(agency.value))
const typeSummary = computed(() => calcSummary(typeData.value))

function handleSort({ prop, order }, key) {
  sortState.value[key] = { prop, order }
  const list = key === 'pitchers' ? pitchers.value : key === 'agency' ? agency.value : typeData.value
  if (!prop || !order) return
  const dir = order === 'ascending' ? 1 : -1
  list.sort((a, b) => {
    const va = Number(a[prop]) || 0
    const vb = Number(b[prop]) || 0
    return (va - vb) * dir
  })
}

async function fetchData() {
  loading.value = true
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await api.get('/team', { params })
    if (res.data.success) {
      const data = res.data.data || {}
      pitchers.value = data.pitchers || []
      agency.value = data.agency || []
      typeData.value = data.type || []
    }
  } catch (e) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

async function handleExport() {
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await api.get('/team/export', { params, responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([res.data]))
    const link = document.createElement('a')
    link.href = url
    link.download = `团队数据_${new Date().toISOString().slice(0, 10)}.xlsx`
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}

async function handleClearCache() {
  try {
    await ElMessageBox.confirm('确定清除团队数据缓存吗？', '清除缓存', { type: 'warning' })
    const res = await api.post('/team/clear-cache')
    if (res.data.success) {
      ElMessage.success('缓存已清除')
      fetchData()
    } else {
      ElMessage.error(res.data.message || '清除失败')
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('清除失败')
  }
}

onMounted(() => fetchData().catch(err => console.error('[TeamData] 初始化失败:', err)))
</script>

<style scoped>
.team-stats-grid {
  grid-template-columns: repeat(4, 1fr);
  margin-bottom: 1.5rem;
  gap: 1rem;
}

.team-table-section {
  margin-bottom: 1.5rem;
}

.team-table-section .el-table {
  font-size: 0.85rem;
}

.table-scroll-wrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

@media (max-width: 1024px) {
  .team-stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .team-stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
