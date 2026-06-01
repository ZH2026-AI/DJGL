<template>
  <!-- 产品概览页面 -->
  <div class="products-page module-page">
    <!-- 页面头部：标题 + 日期选择器 + 刷新/导出按钮 -->
    <div class="page-header">
      <h1 class="page-title">产品概览</h1>
      <div class="page-header-actions">
        <!-- 日期范围选择器 -->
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
        <!-- 刷新按钮 -->
        <el-button size="small" @click="fetchData">
          <el-icon><Refresh /></el-icon> 刷新
        </el-button>
        <!-- 导出Excel按钮 -->
        <el-button size="small" @click="handleExport">
          <el-icon><Download /></el-icon> 导出
        </el-button>
      </div>
    </div>

    <!-- 产品卡片列表 -->
    <div v-loading="loading">
      <div class="product-cards" v-if="products.length">
        <div
          v-for="product in products"
          :key="product.product"
          class="product-card"
        >
          <!-- 折叠头部：点击可展开/收起 -->
          <div class="product-collapse-header" @click="toggleProduct(product.product)">
            <div class="product-header-left">
              <!-- 产品名称 -->
              <span class="product-name">{{ product.product }}</span>
              <!-- 链路类型标签 -->
              <el-tag size="small" :type="getTagType(product.type)">{{ product.type || '通用' }}</el-tag>
            </div>
            <div class="product-header-right">
              <!-- 总消耗 -->
              <div class="product-stat">
                <span class="stat-label">消耗</span>
                <span class="stat-value cost">{{ formatNumber(product.total_cost) }}</span>
              </div>
              <!-- 总利润 -->
              <div class="product-stat">
                <span class="stat-label">利润</span>
                <span class="stat-value" :class="getProfitClass(product.total_profit)">{{ formatProfit(product.total_profit) }}</span>
              </div>
              <!-- ROI -->
              <div class="product-stat">
                <span class="stat-label">ROI</span>
                <span class="stat-value" :class="getRoiClass(product.total_roi)">{{ formatRoi(product.total_roi) }}</span>
              </div>
              <!-- 展开/收起箭头 -->
              <el-icon class="collapse-icon" :class="{ expanded: expandedProducts[product.product] }">
                <ArrowDown />
              </el-icon>
            </div>
          </div>

          <!-- 展开内容：投手明细表格 -->
          <div class="product-detail" v-show="expandedProducts[product.product]">
            <!-- 投手明细表格 -->
            <el-table
              v-if="product.pitchers && product.pitchers.length"
              :data="product.pitchers"
              stripe
              size="small"
              style="width: 100%"
            >
              <el-table-column prop="name" label="投手" min-width="80" />
              <el-table-column label="消耗" width="120">
                <template #default="{ row }">{{ formatNumber(row.cost) }}</template>
              </el-table-column>
              <el-table-column label="IAP回收" width="120">
                <template #default="{ row }">{{ formatNumber(row.iap) }}</template>
              </el-table-column>
              <el-table-column label="IAA回收" width="120">
                <template #default="{ row }">{{ formatNumber(row.iaa) }}</template>
              </el-table-column>
              <el-table-column label="赠款消耗" width="120">
                <template #default="{ row }">{{ formatNumber(row.grant_cost) }}</template>
              </el-table-column>
              <el-table-column label="ROI" width="100">
                <template #default="{ row }">
                  <span :class="getRoiClass(row.roi)">{{ formatRoi(row.roi) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="利润" width="120">
                <template #default="{ row }">
                  <span :class="getProfitClass(row.profit)">{{ formatProfit(row.profit) }}</span>
                </template>
              </el-table-column>
            </el-table>

            <!-- 产品汇总行 -->
            <div class="product-summary">
              <span class="summary-label">汇总</span>
              <span class="summary-item">消耗: <strong>{{ formatNumber(product.total_cost) }}</strong></span>
              <span class="summary-item">IAP: <strong>{{ formatNumber(product.total_iap) }}</strong></span>
              <span class="summary-item">IAA: <strong>{{ formatNumber(product.total_iaa) }}</strong></span>
              <span class="summary-item">赠款: <strong>{{ formatNumber(product.total_grant) }}</strong></span>
              <span class="summary-item">ROI: <strong :class="getRoiClass(product.total_roi)">{{ formatRoi(product.total_roi) }}</strong></span>
              <span class="summary-item">利润: <strong :class="getProfitClass(product.total_profit)">{{ formatProfit(product.total_profit) }}</strong></span>
            </div>
          </div>
        </div>
      </div>
      <!-- 空数据提示 -->
      <div v-if="!products.length && !loading" class="empty-state">暂无产品数据</div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import api from '../api'
import { ElMessage } from 'element-plus'
import { Download, Refresh, ArrowDown } from '@element-plus/icons-vue'
import { formatNumber, formatRoi, formatProfit, getRoiClass, getProfitClass } from '../utils/format'
import { dateShortcuts } from '../utils/dateShortcuts'

const loading = ref(false)
const dateRange = ref(null)
const products = ref([])
const expandedProducts = reactive({})

function toggleProduct(name) {
  expandedProducts[name] = !expandedProducts[name]
}

function getTagType(type) {
  const map = { 'IAP': 'success', 'IAA': 'warning', '混合': 'primary' }
  return map[type] || 'info'
}

async function fetchData() {
  loading.value = true
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await api.get('/products', { params })
    if (res.data.success) {
      const list = res.data.data || []
      list.forEach(p => {
        if (p.pitchers) {
          p.pitchers.sort((a, b) => (b.cost || 0) - (a.cost || 0))
        }
      })
      list.sort((a, b) => (b.total_cost || 0) - (a.total_cost || 0))
      products.value = list
      list.forEach(p => {
        if (expandedProducts[p.product] === undefined) {
          expandedProducts[p.product] = true
        }
      })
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
    const res = await api.get('/products/export', {
      params,
      responseType: 'blob'
    })
    const url = window.URL.createObjectURL(new Blob([res.data]))
    const link = document.createElement('a')
    link.href = url
    link.download = `products_${new Date().toISOString().slice(0, 10)}.xlsx`
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) {
    ElMessage.error('导出失败')
  }
}

onMounted(() => fetchData())
</script>

<style scoped>
.product-cards {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.product-card {
  background: var(--bg-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-2xl);
  overflow: hidden;
  transition: all 0.3s;
}

.product-card:hover {
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.1);
  border-color: var(--color-primary);
}

.product-collapse-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  cursor: pointer;
  transition: background 0.2s;
  user-select: none;
}

.product-collapse-header:hover {
  background: var(--bg-subtle);
}

.product-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.product-name {
  font-weight: 700;
  font-size: 15px;
  color: var(--text-primary);
}

.product-header-right {
  display: flex;
  align-items: center;
  gap: 24px;
}

.product-stat {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.product-stat .stat-label {
  font-size: 11px;
  color: var(--text-tertiary);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.product-stat .stat-value {
  font-size: 15px;
  font-weight: 700;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.product-stat .stat-value.cost {
  color: var(--color-primary);
}

.collapse-icon {
  font-size: 14px;
  color: var(--text-tertiary);
  transition: transform 0.3s;
}

.collapse-icon.expanded {
  transform: rotate(180deg);
}

.product-detail {
  border-top: 1px solid var(--border-light);
  padding: 0 20px 16px;
}

.product-summary {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 12px 16px;
  margin-top: 8px;
  background: var(--bg-subtle);
  border-radius: var(--radius-lg);
  font-size: 13px;
  color: var(--text-secondary);
}

.summary-label {
  font-weight: 700;
  color: var(--text-primary);
  margin-right: 8px;
}

.summary-item strong {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.empty-state {
  text-align: center;
  padding: 48px 0;
  color: var(--text-tertiary);
}
</style>
