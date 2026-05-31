<template>
  <div class="links-container module-page">
    <div class="page-header">
      <h3 class="list-title">链接管理</h3>
      <div class="page-header-actions">
        <el-button size="small" @click="expandAll">{{ expandedDramas.size === dramaGroups.length ? '全部收拢' : '全部展开' }}</el-button>
      </div>
    </div>

    <div class="links-stats-bar" v-if="dramaGroups.length">
      <div class="links-stats-item">
        <span class="links-stats-number">{{ dramaGroups.length }}</span>
        <span class="links-stats-label">剧目</span>
      </div>
      <div class="links-stats-divider"></div>
      <div class="links-stats-item">
        <span class="links-stats-number">{{ allLinks.length }}</span>
        <span class="links-stats-label">总链接</span>
      </div>
      <div class="links-stats-divider"></div>
      <div class="links-stats-item">
        <span class="links-stats-number">{{ iapCount }}</span>
        <span class="links-stats-label">IAP</span>
      </div>
      <div class="links-stats-divider"></div>
      <div class="links-stats-item">
        <span class="links-stats-number">{{ iaaCount }}</span>
        <span class="links-stats-label">IAA</span>
      </div>
    </div>

    <div class="filter-section">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="剧目">
          <el-select v-model="filterForm.drama_id" placeholder="选择剧目…" clearable filterable style="width: 200px">
            <el-option v-for="d in dramas" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="上线日期">
          <el-date-picker
            v-model="filterForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 240px"
            :shortcuts="dateShortcuts"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleFilter">搜索</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="drama-groups" v-loading="loading">
      <template v-if="dramaGroups.length">
        <div v-for="group in dramaGroups" :key="group.drama_id" class="drama-group">
          <div class="drama-group-header" @click="toggleDrama(group.drama_id)">
            <div class="drama-group-left">
              <el-icon class="expand-icon" :class="{ expanded: expandedDramas.has(group.drama_id) }"><ArrowRight /></el-icon>
              <span class="drama-group-name">{{ group.drama_name }}</span>
              <span class="drama-group-badge">{{ group.links.length }} 链接</span>
            </div>
            <div class="drama-group-right" @click.stop>
              <span class="drama-group-date">{{ group.links[0]?.online_date || '—' }}</span>
              <el-button size="small" text type="primary" @click.stop="copyAllUrls(group)">
                <el-icon><CopyDocument /></el-icon>
                复制全部
              </el-button>
              <el-button size="small" text type="primary" @click.stop="openCreateDialog(group)">
                <el-icon><Plus /></el-icon>
                添加链接
              </el-button>
            </div>
          </div>
          <div v-if="expandedDramas.has(group.drama_id)" class="drama-group-body">
              <el-table :data="group.links" size="small" class="link-sub-table" style="width:100%" :key="tableKey + '-' + group.drama_id" @dblclick="onHeaderDblClick">
                <el-table-column
                  v-for="col in LINK_COLUMNS"
                  :key="col.key"
                  :label="col.label"
                  :width="columnWidths[col.key] || undefined"
                  :min-width="columnWidths[col.key] ? undefined : 100"
                  :align="col.align"
                >
                  <template #default="{ row }">
                    <template v-if="col.key === 'online_date'">
                      <span class="cell-highlight-date">{{ row.online_date || '—' }}</span>
                    </template>
                    <template v-else-if="col.key === 'drama_id'">
                      <span class="cell-data-id clickable-copy" @click.stop="copyText(row.drama_id)">{{ row.drama_id || '—' }}</span>
                    </template>
                    <template v-else-if="col.key === 'type'">
                      <span :class="getTypeTagClass(row.type)">{{ row.type || '—' }}</span>
                    </template>
                    <template v-else-if="col.key === 'category'">
                      <span :class="getCategoryTagClass(row.category)">{{ row.category || '—' }}</span>
                    </template>
                    <template v-else-if="col.key === 'status'">
                      <span :class="getStatusTagClass(row.status)">{{ row.status || '—' }}</span>
                    </template>
                    <template v-else-if="col.key === 'online_time'">
                      <span class="cell-time">{{ formatTime(row.online_time) || '—' }}</span>
                    </template>
                    <template v-else-if="col.key === 'link_name'">
                      <span :class="getLinkNameClass(row.link_name)">{{ formatLinkName(row.link_name) }}</span>
                    </template>
                    <template v-else-if="col.key === 'url'">
                      <span class="link-url-clickable" @click.stop="copyUrl(row.url)" :title="row.url">{{ truncateUrl(row.url) }}</span>
                    </template>
                    <template v-else-if="col.key === 'copyright'">
                      <span>{{ row.copyright || '—' }}</span>
                    </template>
                    <template v-else-if="col.key === 'copyright_full_name'">
                      <span>{{ row.copyright_full_name || '—' }}</span>
                    </template>
                    <template v-else>
                      <span>{{ row[col.key] || '—' }}</span>
                    </template>
                  </template>
                </el-table-column>
                <el-table-column label="链接类型" width="100" align="center">
                  <template #default="{ row }">
                    <span :class="getLinkTypeClass(row.link_name)">{{ getLinkTypeLabel(row.link_name) }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
        </div>
      </template>
      <div v-else-if="!loading" class="table-empty">暂无链接数据</div>
    </div>

    <el-dialog v-model="createDialog.visible" title="添加链接" width="420px" :close-on-click-modal="false" destroy-on-close>
      <el-form :model="createDialog.form" label-width="80px">
        <el-form-item label="剧目">
          <el-input :model-value="createDialog.dramaName" disabled />
        </el-form-item>
        <el-form-item label="链接名称">
          <el-select v-model="createDialog.form.link_name" placeholder="选择链接名称…" filterable allow-create>
            <el-option v-for="name in allLinkNames" :key="name" :label="name" :value="name" />
          </el-select>
        </el-form-item>
        <el-form-item label="链接地址">
          <el-input v-model="createDialog.form.url" placeholder="输入链接地址…" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="createLink" :loading="createDialog.loading">确定</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowRight, Setting, CopyDocument, Plus, Delete } from '@element-plus/icons-vue'
import { useFieldConfig } from '../composables/useFieldConfig'
import { useClipboard } from '../composables/useClipboard'
import { useTableUtils } from '../composables/useTableUtils'

const LINK_COLUMNS = [
  { key: 'online_date', label: '上线日期', align: 'left' },
  { key: 'drama_id', label: '剧目ID', align: 'center' },
  { key: 'type', label: '剧目类型', align: 'center' },
  { key: 'category', label: '分类', align: 'center' },
  { key: 'status', label: '状态', align: 'center' },
  { key: 'online_time', label: '上线时间', align: 'center' },
  { key: 'link_name', label: '链接名称', align: 'center' },
  { key: 'url', label: '链接地址', align: 'left' },
  { key: 'copyright', label: '版权方', align: 'center' },
  { key: 'copyright_full_name', label: '版权全称', align: 'center' }
]

const LINK_TYPE_MAP = {
  '3.9':  { label: 'IAP 3.9',  type: 'iap' },
  '9.9':  { label: 'IAP 9.9',  type: 'iap' },
  '19.9': { label: 'IAP 19.9', type: 'iap' },
  '39.9': { label: 'IAP 39.9', type: 'iap' },
  '一卡':  { label: 'IAA 默认', type: 'iaa' },
  '第二集': { label: 'IAA 第二集', type: 'iaa' },
}
const ALL_LINK_NAMES = Object.keys(LINK_TYPE_MAP)

function getLinkTypeLabel(name) {
  return LINK_TYPE_MAP[name]?.label || (name || '其他')
}
function getLinkTypeClass(name) {
  const t = LINK_TYPE_MAP[name]?.type
  return t === 'iap' ? 'link-type-tag link-type-tag--iap' : t === 'iaa' ? 'link-type-tag link-type-tag--iaa' : 'link-type-tag link-type-tag--other'
}
function getLinkNameClass(name) {
  const t = LINK_TYPE_MAP[name]?.type
  return t === 'iap' ? 'link-name-tag link-name-tag--iap' : t === 'iaa' ? 'link-name-tag link-name-tag--iaa' : 'link-name-tag link-name-tag--other'
}
function truncateUrl(url) {
  if (!url) return '—'
  return url.length > 50 ? url.slice(0, 47) + '...' : url
}

const loading = ref(false)
const allLinks = ref([])
const dramas = ref([])
const expandedDramas = ref(new Set())
const filterForm = reactive({ drama_id: '', dateRange: null })
const allLinkNames = ref(ALL_LINK_NAMES)

const dateShortcuts = [
  { text: '今天', value: () => { const today = new Date().toISOString().slice(0, 10); return [today, today] } },
  { text: '近7天', value: () => { const end = new Date(); const start = new Date(); start.setTime(start.getTime() - 3600 * 1000 * 24 * 7); return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)] } },
  { text: '近30天', value: () => { const end = new Date(); const start = new Date(); start.setTime(start.getTime() - 3600 * 1000 * 24 * 30); return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)] } },
  { text: '本月', value: () => { const now = new Date(); const start = new Date(now.getFullYear(), now.getMonth(), 1); const end = new Date(now.getFullYear(), now.getMonth() + 1, 0); return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)] } }
]

const createDialog = reactive({
  visible: false,
  loading: false,
  dramaId: '',
  dramaName: '',
  form: { link_name: '', url: '' }
})

const dramaGroups = computed(() => {
  const map = new Map()
  for (const link of allLinks.value) {
    const key = link.drama_id || 'unknown'
    if (!map.has(key)) {
      map.set(key, { drama_id: key, drama_name: link.drama_name || '未知剧目', links: [] })
    }
    map.get(key).links.push(link)
  }
  return Array.from(map.values())
})

const iapCount = computed(() => allLinks.value.filter(l => LINK_TYPE_MAP[l.link_name]?.type === 'iap').length)
const iaaCount = computed(() => allLinks.value.filter(l => LINK_TYPE_MAP[l.link_name]?.type === 'iaa').length)

function toggleDrama(dramaId) {
  const s = new Set(expandedDramas.value)
  s.has(dramaId) ? s.delete(dramaId) : s.add(dramaId)
  expandedDramas.value = s
}

function expandAll() {
  if (expandedDramas.value.size === dramaGroups.value.length) {
    expandedDramas.value = new Set()
  } else {
    expandedDramas.value = new Set(dramaGroups.value.map(g => g.drama_id))
  }
}

const { getTypeTagClass, getCategoryTagClass, getStatusTagClass } = useFieldConfig()
const { copyText, copyUrl } = useClipboard()
const { getColMinWidth, formatTime, extractPlayletIdFromUrl } = useTableUtils()

// ── Column width auto-fit ──
const GLOBAL_WIDTH_KEY = 'global_column_widths_v3'
const columnWidths = reactive({})
const tableKey = ref(0)

try {
  const raw = sessionStorage.getItem(GLOBAL_WIDTH_KEY)
  if (raw) Object.assign(columnWidths, JSON.parse(raw))
} catch {}

function persistWidths() {
  try { sessionStorage.setItem(GLOBAL_WIDTH_KEY, JSON.stringify(columnWidths)) } catch {}
}

function onHeaderDblClick(e) {
  const th = e.target.closest('th.el-table__cell')
  if (!th) return
  if (th.closest('.el-table__fixed')) return
  const rect = th.getBoundingClientRect()
  if (rect.right - e.clientX > 14) return

  const tableEl = th.closest('.el-table')
  if (!tableEl) return

  const headerRow = th.closest('tr')
  if (!headerRow) return
  const index = Array.from(headerRow.children).indexOf(th)
  if (index < 0 || index >= LINK_COLUMNS.length) return

  const col = LINK_COLUMNS[index]
  const key = col.key

  const headerCell = th.querySelector('.cell')
  let maxWidth = headerCell ? headerCell.scrollWidth : 50

  const bodyWrapper = tableEl.querySelector('.el-table__body-wrapper')
  if (bodyWrapper) {
    const mainBody = bodyWrapper.querySelector('.el-table__body')
    if (mainBody) {
      mainBody.querySelectorAll('tr.el-table__row').forEach(row => {
        const cell = row.children[index]
        if (cell) {
          const content = cell.querySelector('.cell') || cell
          maxWidth = Math.max(maxWidth, content.scrollWidth)
        }
      })
    }
  }

  columnWidths[key] = Math.ceil(maxWidth) + 16
  persistWidths()
  tableKey.value++
}

async function fetchDramas() {
  try {
    const response = await api.get('/dramas', { params: { page: 1, pageSize: 1000 } })
    if (response.data.success) dramas.value = response.data.data.list
  } catch (error) { console.error('获取剧目列表失败') }
}

async function fetchLinks() {
  loading.value = true
  try {
    const params = { page: 1, pageSize: 9999, drama_id: filterForm.drama_id || undefined }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.dateStart = filterForm.dateRange[0]
      params.dateEnd = filterForm.dateRange[1]
    }
    const response = await api.get('/links', { params })
    if (response.data.success) {
      allLinks.value = response.data.data.list
      // Collect unique link names for the create dialog
      const names = new Set(ALL_LINK_NAMES)
      response.data.data.list.forEach(l => { if (l.link_name) names.add(l.link_name) })
      allLinkNames.value = Array.from(names)
    }
  } catch (error) {
    ElMessage.error('获取链接列表失败')
  } finally { loading.value = false }
}

function extractLinkId(row) {
  if (row.drama_id) return row.drama_id
  return extractPlayletIdFromUrl(row.url) || null
}

function formatLinkName(name) {
  if (!name) return '—'
  if (name.includes('第二集')) return name
  if (name === '一卡' || name.includes('一卡')) return '默认'
  if (/^\d/.test(name) && !name.endsWith('全集')) return name + '全集'
  return name
}

// ── Create link ──
function openCreateDialog(group) {
  createDialog.dramaId = group.drama_id
  createDialog.dramaName = group.drama_name
  createDialog.form = { link_name: '', url: '' }
  createDialog.visible = true
}

async function createLink() {
  if (!createDialog.form.url.trim()) {
    ElMessage.warning('请输入链接地址')
    return
  }
  createDialog.loading = true
  try {
    await api.post('/links', {
      drama_id: createDialog.dramaId,
      link_name: createDialog.form.link_name,
      url: createDialog.form.url
    })
    ElMessage.success('链接添加成功')
    createDialog.visible = false
    await fetchLinks()
  } catch (error) {
    ElMessage.error('添加链接失败')
  } finally {
    createDialog.loading = false
  }
}

// ── Delete link ──
async function deleteLink(row) {
  try {
    await ElMessageBox.confirm(`确定要删除链接"${formatLinkName(row.link_name)}"吗？`, '确认删除', { type: 'warning' })
  } catch { return }
  try {
    await api.delete(`/links/${row.id}`)
    ElMessage.success('链接已删除')
    await fetchLinks()
  } catch (error) {
    ElMessage.error('删除链接失败')
  }
}

// ── Copy all URLs ──
async function copyAllUrls(group) {
  const urls = group.links.map(l => l.url).filter(Boolean).join('\n')
  if (!urls) {
    ElMessage.warning('该剧目下暂无链接')
    return
  }
  try {
    await navigator.clipboard.writeText(urls)
    ElMessage.success(`已复制 ${group.links.length} 个链接`)
  } catch {
    copyText(urls)
  }
}

function handleFilter() { fetchLinks() }

function resetFilter() {
  filterForm.drama_id = ''
  filterForm.dateRange = null
  handleFilter()
}

onMounted(() => {
  fetchDramas()
  fetchLinks()
})

onUnmounted(() => {
  expandedDramas.value.clear()
})
</script>

<style scoped>
/* ── Stats Bar (moved to top) ── */
.links-stats-bar {
  display: flex;
  align-items: center;
  gap: 0;
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: var(--radius);
  padding: 14px 24px;
  margin-bottom: 24px;
  box-shadow: var(--shadow-xs);
}
.links-stats-item {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 0 20px;
}
.links-stats-item:first-child {
  padding-left: 0;
}
.links-stats-number {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.5px;
  line-height: 1;
}
.links-stats-label {
  font-size: 13px;
  color: var(--text-tertiary);
  font-weight: 500;
}
.links-stats-divider {
  width: 1px;
  height: 28px;
  background: var(--border-light);
  flex-shrink: 0;
}

/* ── Filter Section ── */
.filter-section {
  margin-bottom: 24px;
}

/* ── Drama Groups ── */
.drama-groups {
  min-height: 200px;
}
.drama-group {
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: var(--radius);
  margin-bottom: 12px;
  overflow: hidden;
  transition: box-shadow var(--transition-normal), transform var(--transition-normal), border-color var(--transition-normal);
}
.drama-group:hover {
  box-shadow: var(--shadow-sm);
  border-color: var(--border-strong);
}
.drama-group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  cursor: pointer;
  user-select: none;
  transition: background var(--transition-fast);
  position: relative;
}
.drama-group-header::after {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: transparent;
  transition: background var(--transition-normal);
}
.drama-group-header:hover::after {
  background: var(--color-primary);
}
.drama-group-header:hover {
  background: var(--bg-subtle);
}
.drama-group-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex: 1;
}
.expand-icon {
  font-size: 14px;
  color: var(--text-tertiary);
  transition: transform 0.25s, color var(--transition-fast);
  flex-shrink: 0;
}
.expand-icon.expanded {
  transform: rotate(90deg);
  color: var(--color-primary);
}
.drama-group-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.drama-group-badge {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-tertiary);
  background: var(--bg-subtle);
  padding: 3px 10px;
  border-radius: var(--radius-full);
  white-space: nowrap;
  flex-shrink: 0;
}
.drama-group-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: 12px;
}
.drama-group-date {
  font-size: 12px;
  color: var(--text-tertiary);
  font-weight: 500;
  white-space: nowrap;
}

/* ── Group Body ── */
.drama-group-body {
  border-top: 1px solid var(--border-light);
  padding: 16px 20px;
  background: var(--bg-subtle);
}

/* ── Sub Table ── */
.link-sub-table {
  border-collapse: separate;
  border-spacing: 0;
}
.link-sub-table :deep(.el-table__header-wrapper th.el-table__cell) {
  background: var(--bg-surface);
  color: var(--text-tertiary);
  font-weight: 600;
  font-size: 12px;
  padding: 10px 0;
  letter-spacing: 0.02em;
  border-bottom: 1px solid var(--border-light);
}
.link-sub-table :deep(.el-table__body td.el-table__cell) {
  padding: 10px 0;
  border-bottom: 1px solid var(--border-light);
  transition: background var(--transition-fast);
}
.link-sub-table :deep(.el-table__row:hover td.el-table__cell) {
  background: var(--color-primary-light) !important;
}
.link-sub-table :deep(.el-table__body tr.el-table__row:last-child td.el-table__cell) {
  border-bottom: none;
}
.link-sub-table :deep(th.el-table__cell),
.link-sub-table :deep(td.el-table__cell) {
  border-right: 1px solid var(--border-light);
}
.link-sub-table :deep(th.el-table__cell:last-child),
.link-sub-table :deep(td.el-table__cell:last-child) {
  border-right: none;
}
.link-sub-table :deep(.el-table__inner-wrapper::before) {
  display: none;
}

/* ── Link Type Tags ── */
.link-type-tag {
  display: inline-block;
  padding: 2px 10px;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
}
.link-type-tag--iap {
  background: var(--color-primary-light);
  color: var(--color-primary);
}
.link-type-tag--iaa {
  background: var(--color-accent-light);
  color: var(--color-accent);
}
.link-type-tag--other {
  background: var(--bg-subtle);
  color: var(--text-tertiary);
}

/* ── Link Name Tags ── */
.link-name-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 500;
}
.link-name-tag--iap {
  background: var(--color-primary-light);
  color: var(--color-primary);
}
.link-name-tag--iaa {
  background: var(--color-accent-light);
  color: var(--color-accent);
}
.link-name-tag--other {
  color: var(--text-primary);
}

/* ── Empty State ── */
.table-empty {
  padding: 60px 16px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 14px;
}
</style>
