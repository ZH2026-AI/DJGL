<template>
  <div class="dashboard module-page">
    <div class="page-header">
      <h1 class="page-title">数据看板</h1>
      <div class="page-header-actions">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 240px"
          @change="fetchData"
        />
      </div>
    </div>

    <div class="stats-grid dashboard-stats-grid" v-loading="loading">
      <div class="stat-card">
        <div class="stat-card-icon indigo">💰</div>
        <div class="stat-card-body">
          <div class="stat-value cost">{{ formatMoney(stats.cost) }}</div>
          <div class="stat-label">今日消耗</div>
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
      <div class="stat-card">
        <div class="stat-card-icon amber">📈</div>
        <div class="stat-card-body">
          <div class="stat-value" :class="stats.cost_change > 0 ? 'up' : stats.cost_change < 0 ? 'down' : ''">
            {{ stats.cost_change > 0 ? '+' : '' }}{{ stats.cost_change }}%
          </div>
          <div class="stat-label">环比变化</div>
        </div>
      </div>
    </div>

    <div class="chart-container panel" v-loading="loading">
      <div class="panel-header">
        <span class="panel-title">近7日趋势</span>
      </div>
      <div class="panel-body">
        <div ref="trendChartRef" style="width: 100%; height: 350px"></div>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="panel">
        <div class="panel-header">
          <span>产品排名（今日）</span>
        </div>
        <div class="panel-body">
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
          <div v-else class="empty">暂无数据</div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header">
          <span>链接更新记录</span>
        </div>
        <div class="panel-body">
          <div v-for="item in recentLinks" :key="item.drama_id" class="recent-item">
            <div class="recent-name">{{ item.drama_name }}</div>
            <div class="recent-meta">更新了 {{ item.count }} 条链接</div>
          </div>
          <div v-if="!recentLinks.length" class="empty">暂无数据</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import api from '../api'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
echarts.use([LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const loading = ref(false)
const dateRange = ref(null)
const stats = reactive({
  cost: 0,
  iap: 0,
  iaa: 0,
  profit: 0,
  roi: 0,
  cost_change: 0
})
const products = ref([])
const recentLinks = ref([])
const trendChartRef = ref(null)
let chart = null

function formatMoney(val) {
  const num = Number(val) || 0
  return num.toFixed(2)
}

async function fetchData() {
  loading.value = true
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await api.get('/stats', { params })
    if (res.data.success) {
      const data = res.data.data
      const s = data.stats || {}
      const cost = s.ad_cost_today ?? s.cost ?? 0
      const iap = s.ad_iap_today ?? s.iap ?? 0
      const iaa = s.ad_iaa_today ?? s.iaa ?? 0
      const profit = s.ad_profit_today ?? s.profit ?? (iap + iaa - cost)
      const roi = s.ad_roi_today ?? s.roi ?? 0
      const costChange = s.ad_cost_change ?? s.cost_change ?? 0
      Object.assign(stats, {
        cost: Number(cost).toFixed(2),
        iap: Number(iap).toFixed(2),
        iaa: Number(iaa).toFixed(2),
        profit: Number(profit).toFixed(2),
        roi: Number(roi).toFixed(1),
        cost_change: Number(costChange).toFixed(1)
      })
      products.value = (data.products || []).slice(0, 5).map(p => ({
        name: p.name || p.product || '',
        cost: Number(p.cost || p.ad_cost_today || 0).toFixed(2),
        revenue: Number((p.iap || p.iap_revenue || 0) + (p.iaa || p.iaa_revenue || 0)).toFixed(2),
        roi: Number(p.roi || p.ad_roi_today || 0).toFixed(1)
      }))
      recentLinks.value = data.recent_link_changes || []
      const trend = data.trend || []
      if (trend.length > 0) {
        await nextTick()
        renderChart(trend)
      }
    }
  } catch (e) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

function renderChart(data) {
  if (!trendChartRef.value) return
  if (!chart) {
    chart = echarts.init(trendChartRef.value)
  }
  chart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['消耗', 'IAP回收', 'IAA回收'] },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map(d => (d.date || '').slice(5)),
      boundaryGap: false
    },
    yAxis: { type: 'value' },
    series: [
      {
        name: '消耗',
        type: 'line',
        data: data.map(d => d.cost || 0),
        smooth: true,
        lineStyle: { width: 2 },
        areaStyle: { opacity: 0.1 }
      },
      {
        name: 'IAP回收',
        type: 'line',
        data: data.map(d => d.iap || 0),
        smooth: true,
        lineStyle: { width: 2 },
        areaStyle: { opacity: 0.1 }
      },
      {
        name: 'IAA回收',
        type: 'line',
        data: data.map(d => d.iaa || 0),
        smooth: true,
        lineStyle: { width: 2 },
        areaStyle: { opacity: 0.1 }
      }
    ]
  })
}

function handleResize() {
  chart?.resize()
}

onMounted(() => {
  fetchData().catch(err => console.error('[Dashboard] 初始化失败:', err))
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  chart?.dispose()
  chart = null
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.stat-value.cost { color: var(--color-primary); }
.stat-value.iap { color: var(--color-success); }
.stat-value.iaa { color: var(--color-warning); }
.stat-value.profit { color: var(--color-success); }
.stat-value.profit.negative { color: var(--color-danger); }
.stat-value.roi { color: var(--color-primary); }
.stat-value.up { color: var(--color-danger); }
.stat-value.down { color: var(--color-success); }
.chart-container { margin-bottom: 1.5rem; min-height: 320px; }
.dashboard-stats-grid {
  grid-template-columns: repeat(6, 1fr);
  gap: 1rem;
}
.mini-table { width: 100%; border-collapse: collapse; }
.mini-table th {
  text-align: left;
  padding: 8px 4px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  border-bottom: 1px solid var(--border-default);
}
.mini-table td {
  padding: 8px 4px;
  font-size: 13px;
  border-bottom: 1px solid var(--border-light);
}
.green { color: var(--color-success); font-weight: 600; }
.red { color: var(--color-danger); font-weight: 600; }
.recent-name { font-weight: 500; }
.recent-meta { font-size: 12px; color: var(--text-secondary); }
.empty { text-align: center; padding: 40px 0; color: var(--text-tertiary); }

@media (max-width: 1024px) {
  .dashboard-stats-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 640px) {
  .dashboard-stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
