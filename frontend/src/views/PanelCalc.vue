<template>
  <div class="panel-page module-page">
    <div class="page-header">
      <h1 class="page-title">面板核算</h1>
      <div class="page-header-actions">
        <el-button size="small" @click="takeScreenshot('real')">导出真人剧截图</el-button>
        <el-button size="small" @click="takeScreenshot('man')">导出漫剧截图</el-button>
      </div>
    </div>

    <div v-loading="loading" class="panel-columns">
      <div ref="realColumnRef" class="panel-column">
        <div class="column-header">
          <h2 class="column-title">真人剧</h2>
          <el-button type="primary" size="small" @click="addPanel('real')">添加面板</el-button>
        </div>
        <div class="global-params">
          <el-form :inline="true" size="small">
            <el-form-item label="剧名">
              <el-input v-model="globalParams.real.dramaName" placeholder="输入剧名" @change="onGlobalChange('real')" />
            </el-form-item>
            <el-form-item label="总集数">
              <el-input-number v-model="globalParams.real.totalEpisodes" :min="1" controls-position="right" @change="onGlobalChange('real')" />
            </el-form-item>
            <el-form-item label="开始付费集">
              <el-input-number v-model="globalParams.real.startPayEpisode" :min="1" controls-position="right" @change="onGlobalChange('real')" />
            </el-form-item>
            <el-form-item label="单集价格">
              <el-input-number v-model="globalParams.real.pricePerEpisode" :min="0" :precision="2" controls-position="right" @change="onGlobalChange('real')" />
            </el-form-item>
          </el-form>
        </div>
        <div class="panel-list">
          <div v-for="panel in realPanels" :key="panel.id" class="panel-card">
            <div class="panel-card-header">
              <el-input v-model="panel.panel_name" size="small" class="panel-name-input" @change="onPanelNameChange(panel)" />
              <el-button type="danger" size="small" link @click="deletePanel(panel)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <el-table :data="panel.tiers" size="small" border class="tier-table">
              <el-table-column label="档位名称" min-width="100">
                <template #default="{ row }">
                  <el-input v-model="row.name" size="small" @change="onTierChange(panel)" />
                </template>
              </el-table-column>
              <el-table-column label="参考值" min-width="90">
                <template #default="{ row }">
                  <el-input-number v-model="row.target" size="small" :min="0" :precision="2" controls-position="right" style="width: 100%" @change="onTierChange(panel)" />
                </template>
              </el-table-column>
              <el-table-column label="解锁集数" min-width="90">
                <template #default="{ row }">
                  <el-input-number v-model="row.unlock" size="small" :min="1" controls-position="right" style="width: 100%" @change="onTierChange(panel)" />
                </template>
              </el-table-column>
              <el-table-column label="折扣" min-width="80" align="center">
                <template #default="{ row }">
                  <span class="calc-value">{{ formatNumber(calcDiscount(row, panel)) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="总价" min-width="90" align="center">
                <template #default="{ row }">
                  <span class="calc-value">{{ formatNumber(calcTotalPrice(row, panel)) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="全集" min-width="70" align="center">
                <template #default="{ row }">
                  <el-select v-model="row.is_full_set" size="small" style="width: 70px" @change="onTierChange(panel)">
                    <el-option label="是" :value="true" />
                    <el-option label="否" :value="false" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="50" align="center">
                <template #default="{ $index }">
                  <el-button type="danger" size="small" link @click="removeTier(panel, $index)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
            <div class="tier-footer">
              <el-button size="small" :disabled="panel.tiers.length >= MAX_TIERS" @click="addTier(panel)">添加档位</el-button>
              <span class="full-set-label">全集档位：</span>
              <el-select v-model="panel.full_set_gear_id" size="small" placeholder="选择" style="width: 100px" @change="onFullSetGearChange(panel)">
                <el-option v-for="(tier, idx) in panel.tiers" :key="idx" :label="tier.name || ('档位' + (idx + 1))" :value="idx" />
              </el-select>
            </div>
          </div>
          <div v-if="!realPanels.length" class="empty-hint">暂无真人剧面板</div>
        </div>
      </div>

      <div ref="manColumnRef" class="panel-column">
        <div class="column-header">
          <h2 class="column-title">漫剧</h2>
          <el-button type="primary" size="small" @click="addPanel('man')">添加面板</el-button>
        </div>
        <div class="global-params">
          <el-form :inline="true" size="small">
            <el-form-item label="剧名">
              <el-input v-model="globalParams.man.dramaName" placeholder="输入剧名" @change="onGlobalChange('man')" />
            </el-form-item>
            <el-form-item label="总集数">
              <el-input-number v-model="globalParams.man.totalEpisodes" :min="1" controls-position="right" @change="onGlobalChange('man')" />
            </el-form-item>
            <el-form-item label="开始付费集">
              <el-input-number v-model="globalParams.man.startPayEpisode" :min="1" controls-position="right" @change="onGlobalChange('man')" />
            </el-form-item>
            <el-form-item label="单集价格">
              <el-input-number v-model="globalParams.man.pricePerEpisode" :min="0" :precision="2" controls-position="right" @change="onGlobalChange('man')" />
            </el-form-item>
          </el-form>
        </div>
        <div class="panel-list">
          <div v-for="panel in manPanels" :key="panel.id" class="panel-card">
            <div class="panel-card-header">
              <el-input v-model="panel.panel_name" size="small" class="panel-name-input" @change="onPanelNameChange(panel)" />
              <el-button type="danger" size="small" link @click="deletePanel(panel)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <el-table :data="panel.tiers" size="small" border class="tier-table">
              <el-table-column label="档位名称" min-width="100">
                <template #default="{ row }">
                  <el-input v-model="row.name" size="small" @change="onTierChange(panel)" />
                </template>
              </el-table-column>
              <el-table-column label="参考值" min-width="90">
                <template #default="{ row }">
                  <el-input-number v-model="row.target" size="small" :min="0" :precision="2" controls-position="right" style="width: 100%" @change="onTierChange(panel)" />
                </template>
              </el-table-column>
              <el-table-column label="解锁集数" min-width="90">
                <template #default="{ row }">
                  <el-input-number v-model="row.unlock" size="small" :min="1" controls-position="right" style="width: 100%" @change="onTierChange(panel)" />
                </template>
              </el-table-column>
              <el-table-column label="折扣" min-width="80" align="center">
                <template #default="{ row }">
                  <span class="calc-value">{{ formatNumber(calcDiscount(row, panel)) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="总价" min-width="90" align="center">
                <template #default="{ row }">
                  <span class="calc-value">{{ formatNumber(calcTotalPrice(row, panel)) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="全集" min-width="70" align="center">
                <template #default="{ row }">
                  <el-select v-model="row.is_full_set" size="small" style="width: 70px" @change="onTierChange(panel)">
                    <el-option label="是" :value="true" />
                    <el-option label="否" :value="false" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="50" align="center">
                <template #default="{ $index }">
                  <el-button type="danger" size="small" link @click="removeTier(panel, $index)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
            <div class="tier-footer">
              <el-button size="small" :disabled="panel.tiers.length >= MAX_TIERS" @click="addTier(panel)">添加档位</el-button>
              <span class="full-set-label">全集档位：</span>
              <el-select v-model="panel.full_set_gear_id" size="small" placeholder="选择" style="width: 100px" @change="onFullSetGearChange(panel)">
                <el-option v-for="(tier, idx) in panel.tiers" :key="idx" :label="tier.name || ('档位' + (idx + 1))" :value="idx" />
              </el-select>
            </div>
          </div>
          <div v-if="!manPanels.length" class="empty-hint">暂无漫剧面板</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import { formatNumber } from '../utils/format'
import html2canvas from 'html2canvas'

const MAX_TIERS = 5
const MIN_DISCOUNT = 0.01
const MAX_DISCOUNT = 1.0
const DEBOUNCE_DELAY = 300

const loading = ref(false)
const allPanels = ref([])
const realColumnRef = ref(null)
const manColumnRef = ref(null)
const debounceTimers = {}

const globalParams = reactive({
  real: { dramaName: '', totalEpisodes: 100, startPayEpisode: 1, pricePerEpisode: 0 },
  man: { dramaName: '', totalEpisodes: 100, startPayEpisode: 1, pricePerEpisode: 0 }
})

const realPanels = computed(() => allPanels.value.filter(p => p.drama_type === 'real'))
const manPanels = computed(() => allPanels.value.filter(p => p.drama_type === 'man'))

function parseTiers(panelsStr) {
  try {
    const arr = JSON.parse(panelsStr)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

function getPriceForPanel(panel) {
  const type = panel.drama_type
  return globalParams[type].pricePerEpisode || 0
}

function calcDiscount(tier, panel) {
  const price = getPriceForPanel(panel)
  const unlock = tier.unlock || 0
  const target = tier.target || 0
  if (!price || !unlock) return 0
  return Math.min(MAX_DISCOUNT, Math.max(MIN_DISCOUNT, target / (price * unlock)))
}

function calcTotalPrice(tier, panel) {
  const price = getPriceForPanel(panel)
  const unlock = tier.unlock || 0
  const discount = calcDiscount(tier, panel)
  return price * unlock * discount
}

async function fetchData() {
  loading.value = true
  try {
    const res = await api.get('/panel')
    if (res.data.success) {
      const data = res.data.data || []
      allPanels.value = data.map(p => ({
        ...p,
        tiers: parseTiers(p.panels),
        full_set_gear_id: p.full_set_gear_id ?? null
      }))
      syncGlobalParams()
    }
  } catch {
    ElMessage.error('获取面板数据失败')
  } finally {
    loading.value = false
  }
}

function syncGlobalParams() {
  for (const type of ['real', 'man']) {
    const panels = allPanels.value.filter(p => p.drama_type === type)
    if (panels.length) {
      const first = panels[0]
      globalParams[type].dramaName = first.drama_name || ''
      globalParams[type].totalEpisodes = first.total_episodes || 100
      globalParams[type].startPayEpisode = first.start_pay_episode || 1
      globalParams[type].pricePerEpisode = first.price_per_episode || 0
    }
  }
}

function debounceSave(key, fn) {
  if (debounceTimers[key]) clearTimeout(debounceTimers[key])
  debounceTimers[key] = setTimeout(fn, DEBOUNCE_DELAY)
}

async function savePanel(panel) {
  try {
    const type = panel.drama_type
    await api.post('/panel', {
      id: panel.id,
      drama_type: type,
      drama_name: globalParams[type].dramaName,
      total_episodes: globalParams[type].totalEpisodes,
      start_pay_episode: globalParams[type].startPayEpisode,
      price_per_episode: globalParams[type].pricePerEpisode,
      panel_name: panel.panel_name,
      panels: JSON.stringify(panel.tiers),
      full_set_gear_id: panel.full_set_gear_id
    })
  } catch {
    ElMessage.error('保存失败')
  }
}

function onGlobalChange(type) {
  const panels = allPanels.value.filter(p => p.drama_type === type)
  panels.forEach(panel => {
    panel.drama_name = globalParams[type].dramaName
    panel.total_episodes = globalParams[type].totalEpisodes
    panel.start_pay_episode = globalParams[type].startPayEpisode
    panel.price_per_episode = globalParams[type].pricePerEpisode
    debounceSave(`panel-${panel.id}`, () => savePanel(panel))
  })
}

function onTierChange(panel) {
  debounceSave(`panel-${panel.id}`, () => savePanel(panel))
}

function onFullSetGearChange(panel) {
  panel.tiers.forEach((tier, idx) => {
    tier.is_full_set = idx === panel.full_set_gear_id
  })
  debounceSave(`panel-${panel.id}`, () => savePanel(panel))
}

function onPanelNameChange(panel) {
  debounceSave(`panel-name-${panel.id}`, async () => {
    try {
      await api.put('/panel/name', { id: panel.id, panel_name: panel.panel_name })
    } catch {
      ElMessage.error('更新名称失败')
    }
  })
}

async function addPanel(type) {
  try {
    const res = await api.post('/panel', {
      drama_type: type,
      drama_name: globalParams[type].dramaName,
      total_episodes: globalParams[type].totalEpisodes,
      start_pay_episode: globalParams[type].startPayEpisode,
      price_per_episode: globalParams[type].pricePerEpisode,
      panel_name: '新面板',
      panels: JSON.stringify([]),
      full_set_gear_id: null
    })
    if (res.data.success) {
      await fetchData()
    } else {
      ElMessage.error(res.data.message || '创建失败')
    }
  } catch {
    ElMessage.error('创建面板失败')
  }
}

async function deletePanel(panel) {
  try {
    await ElMessageBox.confirm(
      `确定删除面板「${panel.panel_name || '未命名'}」吗？`,
      '确认删除',
      { type: 'warning' }
    )
    const res = await api.delete(`/panel/${panel.id}`)
    if (res.data.success) {
      allPanels.value = allPanels.value.filter(p => p.id !== panel.id)
    } else {
      ElMessage.error(res.data.message || '删除失败')
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('删除失败')
  }
}

function addTier(panel) {
  if (panel.tiers.length >= MAX_TIERS) return
  panel.tiers.push({ name: '', target: 0, unlock: 1, discount: 0, is_full_set: false })
  debounceSave(`panel-${panel.id}`, () => savePanel(panel))
}

function removeTier(panel, index) {
  panel.tiers.splice(index, 1)
  if (panel.full_set_gear_id === index) {
    panel.full_set_gear_id = null
  } else if (panel.full_set_gear_id !== null && panel.full_set_gear_id > index) {
    panel.full_set_gear_id--
  }
  debounceSave(`panel-${panel.id}`, () => savePanel(panel))
}

async function takeScreenshot(type) {
  const container = type === 'real' ? realColumnRef.value : manColumnRef.value
  if (!container) return
  container.classList.add('screenshot-mode')
  try {
    const canvas = await html2canvas(container, { backgroundColor: '#ffffff', scale: 2 })
    const link = document.createElement('a')
    link.download = `${type === 'real' ? '真人剧' : '漫剧'}_面板_${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  } finally {
    container.classList.remove('screenshot-mode')
  }
}

onMounted(() => fetchData())

onUnmounted(() => {
  Object.values(debounceTimers).forEach(t => clearTimeout(t))
})
</script>

<style scoped>
.panel-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}
.panel-column {
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-2xl);
  padding: 20px;
}
.column-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.column-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}
.global-params {
  background: var(--bg-subtle);
  border-radius: var(--radius-lg);
  padding: 12px 16px;
  margin-bottom: 16px;
}
.global-params :deep(.el-form-item) {
  margin-bottom: 0;
  margin-right: 12px;
}
.global-params :deep(.el-form-item:last-child) {
  margin-right: 0;
}
.panel-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.panel-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xl);
  padding: 16px;
}
.panel-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.panel-name-input {
  max-width: 200px;
}
.panel-name-input :deep(.el-input__wrapper) {
  font-weight: 600;
  font-size: 15px;
}
.tier-table {
  margin-bottom: 12px;
}
.tier-table :deep(.el-input-number) {
  width: 100%;
}
.calc-value {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--text-primary);
}
.tier-footer {
  display: flex;
  align-items: center;
  gap: 12px;
}
.full-set-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-left: auto;
}

.screenshot-mode .panel-card-header .el-button,
.screenshot-mode .tier-footer .el-button,
.screenshot-mode .tier-table .el-button,
.screenshot-mode .column-header .el-button,
.screenshot-mode .page-header-actions {
  display: none !important;
}
.screenshot-mode .el-input__wrapper,
.screenshot-mode .el-input-number .el-input__wrapper,
.screenshot-mode .el-select .el-input__wrapper {
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
}
.screenshot-mode .el-table {
  --el-table-border-color: #e2e8f0;
}
.screenshot-mode .panel-column {
  background: #ffffff;
  border: none;
}
</style>
