<template>
  <div class="dashboard module-page">
    <!-- Page Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">数据看板</h1>
        <p class="page-subtitle">实时监控短剧投放与回收数据</p>
      </div>
      <div class="page-header-actions">
        <el-date-picker
          ref="pickerRef"
          v-model="trendDateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 230px"
          popper-class="system-date-popper"
          :shortcuts="dateShortcuts"
          @change="onDateChange"
        />
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="stats-grid dashboard-stats-grid" v-loading="loading">
      <div class="stat-card">
        <div class="stat-card-icon indigo">💰</div>
        <div class="stat-card-body">
          <div class="stat-value cost">{{ formatMoney(stats.cost) }}</div>
          <div class="stat-label">{{ isSingleDay ? '当日消耗' : '时段消耗' }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon emerald">📥</div>
        <div class="stat-card-body">
          <div class="stat-value iap">{{ formatMoney(stats.iap) }}</div>
          <div class="stat-label">IAP回收</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon amber">📤</div>
        <div class="stat-card-body">
          <div class="stat-value iaa">{{ formatMoney(stats.iaa) }}</div>
          <div class="stat-label">IAA回收</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon rose">💵</div>
        <div class="stat-card-body">
          <div class="stat-value profit" :class="{ negative: stats.profit < 0 }">
            {{ formatMoney(stats.profit) }}
          </div>
          <div class="stat-label">利润</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon indigo">📊</div>
        <div class="stat-card-body">
          <div class="stat-value roi">{{ stats.roi }}%</div>
          <div class="stat-label">ROI</div>
        </div>
      </div>
    </div>

    <!-- Trend Chart -->
    <div class="chart-section" v-loading="trendLoading">
      <div class="chart-section-header">
        <h3 class="chart-section-title">数据趋势</h3>
        <span class="chart-section-hint">消耗 / IAP回收 / IAA回收</span>
      </div>
      <div class="chart-section-body">
        <div ref="trendChartRef" class="trend-chart"></div>
      </div>
    </div>

    <!-- Bottom Panels -->
    <div class="dashboard-bottom-grid">
      <div class="dashboard-panel">
        <div class="dashboard-panel-header">
          <span class="dashboard-panel-title">产品排名（今日）</span>
        </div>
        <div class="dashboard-panel-body">
          <table class="mini-table" v-if="products.length">
            <thead>
              <tr>
                <th>产品</th>
                <th>消耗</th>
                <th>回收</th>
                <th>ROI</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in products" :key="p.name">
                <td>{{ p.name }}</td>
                <td>{{ formatMoney(p.cost) }}</td>
                <td>{{ formatMoney(p.revenue) }}</td>
                <td :class="p.roi >= 0 ? 'green' : 'red'">{{ p.roi }}%</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-state">
            <span class="empty-state-icon">📭</span>
            <p>暂无数据</p>
          </div>
        </div>
      </div>
      <div class="dashboard-panel">
        <div class="dashboard-panel-header">
          <span class="dashboard-panel-title">链接更新记录</span>
        </div>
        <div class="dashboard-panel-body">
          <div v-if="recentLinks.length">
            <div v-for="item in recentLinks" :key="item.drama_id" class="recent-item">
              <div class="recent-item-main">
                <div class="recent-item-name">{{ item.drama_name }}</div>
                <div class="recent-item-meta">更新了 {{ item.count }} 条链接</div>
              </div>
            </div>
          </div>
          <div v-else class="empty-state">
            <span class="empty-state-icon">📭</span>
            <p>暂无数据</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import api from '../api'
import { dateShortcuts } from '../utils/dateShortcuts'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
echarts.use([LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const loading = ref(false)
const trendLoading = ref(false)
const stats = reactive({
  cost: 0,
  iap: 0,
  iaa: 0,
  profit: 0,
  roi: 0
})
const products = ref([])
const recentLinks = ref([])
const trendChartRef = ref(null)
let chart = null

// ── Date picker with shortcuts ──
const trendDateRange = ref(null)
const isSingleDay = computed(() => {
  if (!trendDateRange.value || trendDateRange.value.length !== 2) return false
  return trendDateRange.value[0] === trendDateRange.value[1]
})

function fmt(d) { return d.toISOString().slice(0, 10) }

function onDateChange(dates) {
  if (dates && dates.length === 2) {
    loadAll(dates[0], dates[1])
  }
}

function formatMoney(val) {
  const num = Number(val) || 0
  return num.toFixed(2)
}

async function loadAll(startDate, endDate) {
  loading.value = true
  trendLoading.value = true
  try {
    const params = { startDate, endDate }
    const res = await api.get('/stats', { params })
    if (res.data.success) {
      const data = res.data.data
      // Stats cards
      const s = data.stats || {}
      const cost = s.ad_cost_today ?? s.cost ?? 0
      const iap = s.ad_iap_today ?? s.iap ?? 0
      const iaa = s.ad_iaa_today ?? s.iaa ?? 0
      const profit = s.ad_profit_today ?? s.profit ?? (iap + iaa - cost)
      const roi = s.ad_roi_today ?? s.roi ?? 0
      Object.assign(stats, {
        cost: Number(cost).toFixed(2),
        iap: Number(iap).toFixed(2),
        iaa: Number(iaa).toFixed(2),
        profit: Number(profit).toFixed(2),
        roi: Number(roi).toFixed(1)
      })
      products.value = (data.products || []).slice(0, 5).map(p => ({
        name: p.name || p.product || '',
        cost: Number(p.cost || p.ad_cost_today || 0).toFixed(2),
        revenue: Number((p.iap || p.iap_revenue || 0) + (p.iaa || p.iaa_revenue || 0)).toFixed(2),
        roi: Number(p.roi || p.ad_roi_today || 0).toFixed(1)
      }))
      recentLinks.value = data.recent_link_changes || []
      // Trend chart
      const trend = data.trend || []
      await nextTick()
      renderChart(trend)
    }
  } catch (e) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
    trendLoading.value = false
  }
}

function renderChart(data) {
  if (!trendChartRef.value) return
  if (!chart) {
    chart = echarts.init(trendChartRef.value)
  }
  if (!data.length) {
    chart.setOption({
      title: { text: '暂无数据', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 14, fontWeight: 400 } },
      legend: { show: false },
      series: []
    })
    return
  }
  chart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderColor: '#e2e8f0',
      borderWidth: 1,
      textStyle: { color: '#1e293b', fontSize: 13 },
      boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
      padding: [12, 16]
    },
    legend: {
      data: ['消耗', 'IAP回收', 'IAA回收'],
      bottom: 0,
      left: 'center',
      itemWidth: 16,
      itemHeight: 3,
      itemGap: 24,
      textStyle: {
        color: '#64748b',
        fontSize: 13,
        fontWeight: 500,
        padding: [0, 0, 0, 6]
      },
      icon: 'roundRect'
    },
    grid: {
      left: 8,
      right: 16,
      top: 8,
      bottom: 40,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: data.map(d => (d.date || '').slice(5)),
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#e2e8f0' } },
      axisTick: { show: false },
      axisLabel: { color: '#94a3b8', fontSize: 12 }
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } },
      axisLabel: { color: '#94a3b8', fontSize: 12 },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    color: ['#3b82f6', '#10b981', '#f97316'],
    series: [
      {
        name: '消耗',
        type: 'line',
        data: data.map(d => d.cost || 0),
        smooth: true,
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(59,130,246,0.15)' },
            { offset: 1, color: 'rgba(59,130,246,0.01)' }
          ])
        },
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: false,
        emphasis: { showSymbol: true, symbolSize: 7 }
      },
      {
        name: 'IAP回收',
        type: 'line',
        data: data.map(d => d.iap || 0),
        smooth: true,
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(16,185,129,0.15)' },
            { offset: 1, color: 'rgba(16,185,129,0.01)' }
          ])
        },
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: false,
        emphasis: { showSymbol: true, symbolSize: 7 }
      },
      {
        name: 'IAA回收',
        type: 'line',
        data: data.map(d => d.iaa || 0),
        smooth: true,
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(249,115,22,0.15)' },
            { offset: 1, color: 'rgba(249,115,22,0.01)' }
          ])
        },
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: false,
        emphasis: { showSymbol: true, symbolSize: 7 }
      }
    ]
  })
}

function handleResize() {
  chart?.resize()
}

onMounted(() => {
  // 默认加载当月
  const now = new Date()
  const end = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  loadAll(fmt(start), fmt(end)).catch(err => console.error('[Dashboard] 初始化失败:', err))
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  chart?.dispose()
  chart = null
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
/* ── Stat value colors ── */
.stat-value.cost { color: var(--color-primary); }
.stat-value.iap { color: var(--color-success); }
.stat-value.iaa { color: var(--color-warning); }
.stat-value.profit { color: var(--color-success); }
.stat-value.profit.negative { color: var(--color-danger); }
.stat-value.roi { color: var(--color-primary); }

/* ── Page header ── */
.page-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--text-tertiary);
}

/* ── Stats grid ── */
.dashboard-stats-grid {
  grid-template-columns: repeat(5, 1fr);
  gap: 1rem;
  margin-bottom: 1.75rem;
}

/* ── Chart section ── */
.chart-section {
  position: relative;
  overflow: hidden;
  background: var(--bg-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-2xl);
  margin-bottom: 1.75rem;
  background-image:
    radial-gradient(ellipse 80% 50% at 50% -20%, rgba(16, 185, 129, 0.08), transparent),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.02), transparent);
  transition: box-shadow 0.3s;
}
.chart-section:hover {
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.1);
}
.chart-section::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), transparent 50%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

.chart-section-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 16px 20px 0;
}
.chart-section-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: -0.2px;
}
.chart-section-hint {
  font-size: 11px;
  color: var(--text-tertiary);
  font-weight: 500;
}

/* ── Date picker: no focus ring ── */
:deep(.el-range-editor.is-active),
:deep(.el-range-editor.is-active .el-input__wrapper),
:deep(.el-range-editor .el-input__wrapper.is-focus) {
  box-shadow: none !important;
  border-color: var(--color-border) !important;
}

.chart-section-body {
  padding: 10px 16px 20px;
}

.trend-chart {
  width: 100%;
  height: 360px;
}

/* ── Bottom grid ── */
.dashboard-bottom-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

/* ── Mini table ── */
.mini-table {
  width: 100%;
  border-collapse: collapse;
}
.mini-table th {
  text-align: left;
  padding: 10px 12px;
  color: var(--text-tertiary);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 2px solid var(--color-border);
  white-space: nowrap;
}
.mini-table td {
  padding: 10px 12px;
  font-size: 13px;
  border-bottom: 1px solid var(--border-light);
}
.mini-table tbody tr:last-child td {
  border-bottom: none;
}
.mini-table tbody tr:hover td {
  background: var(--bg-page);
}
.green { color: var(--color-success); font-weight: 600; }
.red { color: var(--color-danger); font-weight: 600; }

/* ── Recent items ── */
.recent-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: var(--radius-lg);
  transition: background 0.2s;
}
.recent-item + .recent-item {
  border-top: 1px solid var(--border-light);
}
.recent-item:hover {
  background: var(--color-primary-light);
}
.recent-item-main {
  flex: 1;
  min-width: 0;
}
.recent-item-name {
  font-weight: 600;
  font-size: 14px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.recent-item-meta {
  font-size: 12px;
  color: var(--text-tertiary);
  margin-top: 2px;
}

/* ── Empty state ── */
.empty-state {
  text-align: center;
  padding: 40px 16px;
  color: var(--text-tertiary);
}
.empty-state-icon {
  font-size: 36px;
  display: block;
  margin-bottom: 8px;
  opacity: 0.6;
}
.empty-state p {
  margin: 0;
  font-size: 14px;
}

/* ── Responsive ── */
@media (max-width: 1200px) {
  .dashboard-stats-grid {
    grid-template-columns: repeat(5, 1fr);
  }
}

@media (max-width: 1024px) {
  .dashboard-stats-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  .dashboard-bottom-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .dashboard-stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 0.75rem;
  }
  .chart-section-header {
    flex-direction: column;
    gap: 4px;
    padding: 16px 16px 0;
  }
  .trend-presets {
    flex: 1;
    overflow-x: auto;
  }
  .chart-section-body {
    padding: 8px 8px 16px;
  }
  .trend-chart {
    height: 300px;
  }
  .dashboard-bottom-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}

@media (max-width: 480px) {
  .dashboard-stats-grid {
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }
  .trend-chart {
    height: 260px;
  }
}
</style>
