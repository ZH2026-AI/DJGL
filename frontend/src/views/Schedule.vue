<template>
  <div class="schedule-container module-page">
    <div class="page-header">
      <h1 class="page-title">短剧排期</h1>
    </div>

    <div class="filter-section">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="剧目全称">
          <el-input v-model="filterForm.search" placeholder="搜索剧名…" clearable style="width: 160px" />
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
        <el-form-item label="剧目类型">
          <el-select v-model="filterForm.type" placeholder="选择类型…" clearable style="width: 120px">
            <el-option v-for="opt in typeOptions" :key="opt" :label="opt" :value="opt" />
          </el-select>
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="filterForm.category" placeholder="选择分类…" clearable style="width: 100px">
            <el-option v-for="opt in categoryOptions" :key="opt" :label="opt" :value="opt" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleFilter">搜索</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-container" @mousedown="onTableMouseDown" @mousemove="onTableMouseMove" @mouseup="onTableMouseUp">
      <el-table ref="scheduleTableRef" :data="scheduleData" v-loading="loading" stripe border style="width: 100%" :key="tableKey" @dblclick="onHeaderDblClick">
        <template #empty>
          <div class="table-empty">暂无排期数据</div>
        </template>
        <el-table-column v-for="col in SCHEDULE_COLUMNS" :key="col.key" :label="col.label" :width="columnWidths[col.key] || undefined" :min-width="columnWidths[col.key] ? undefined : 100" show-overflow-tooltip :align="col.align" :cell-class-name="({ row }) => cellSelected(row, col.key) ? 'cell-selected' : ''">
          <template #default="{ row }">
            <!-- 上线日期 -->
            <template v-if="col.key === 'date'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'date'">
                <el-date-picker ref="inlineDateRef" v-model="inlineCell.value" type="date" size="small" class="inline-input" value-format="YYYY-MM-DD" placeholder="选择日期" @change="saveSystemCell(row, 'date', $event)" />
              </template>
              <span v-else class="cell-highlight-date clickable-cell" :class="{'cell-selected': cellSelected(row, 'date')}" @click.stop="startEditing(row, 'date')">{{ row.date || '—' }}</span>
            </template>
            <!-- 剧目全称 -->
            <template v-else-if="col.key === 'name'">
              <span class="cell-highlight-name clickable-copy" @click.stop="copyText(row.name)">{{ row.name || '—' }}</span>
            </template>
            <!-- 剧目ID -->
            <template v-else-if="col.key === 'drama_id'">
              <span class="cell-data-id clickable-copy" @click.stop="copyText(row.drama_id)">{{ row.drama_id || '—' }}</span>
            </template>
            <!-- 总集数 -->
            <template v-else-if="col.key === 'total_episodes'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'total_episodes'">
                <el-input ref="inlineInputRef" v-model="inlineCell.value" type="number" size="small" class="inline-input" @blur="saveSystemCell(row, 'total_episodes', inlineCell.value)" @keyup.enter="saveSystemCell(row, 'total_episodes', inlineCell.value)" />
              </template>
              <span v-else class="cell-text clickable-cell" :class="{'cell-selected': cellSelected(row, 'total_episodes')}" @click.stop="startEditing(row, 'total_episodes')">{{ row.total_episodes || '—' }}</span>
            </template>
            <!-- 付费集数 -->
            <template v-else-if="col.key === 'paid_episodes'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'paid_episodes'">
                <el-input ref="inlineInputRef" v-model="inlineCell.value" type="number" size="small" class="inline-input" @blur="saveSystemCell(row, 'paid_episodes', inlineCell.value)" @keyup.enter="saveSystemCell(row, 'paid_episodes', inlineCell.value)" />
              </template>
              <span v-else class="cell-text clickable-cell" :class="{'cell-selected': cellSelected(row, 'paid_episodes')}" @click.stop="startEditing(row, 'paid_episodes')">{{ row.paid_episodes || '—' }}</span>
            </template>
            <!-- 剧目类型 -->
            <template v-else-if="col.key === 'type'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'type'">
                <el-select v-model="inlineCell.value" size="small" class="inline-select" @change="saveSystemCell(row, 'type', $event)" @visible-change="(v) => { if (!v) saveSystemCell(row, 'type', inlineCell.value) }">
                  <el-option v-for="opt in typeOptions" :key="opt" :label="opt" :value="opt" />
                </el-select>
              </template>
              <span v-else :class="[getTypeTagClass(row.type), {'cell-selected': cellSelected(row, 'type')}]" class="clickable-cell" @click.stop="startEditing(row, 'type')">{{ row.type || '—' }}</span>
            </template>
            <!-- 分类 -->
            <template v-else-if="col.key === 'category'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'category'">
                <el-select v-model="inlineCell.value" size="small" class="inline-select" @change="saveSystemCell(row, 'category', $event)" @visible-change="(v) => { if (!v) saveSystemCell(row, 'category', inlineCell.value) }">
                  <el-option v-for="opt in categoryOptions" :key="opt" :label="opt" :value="opt" />
                </el-select>
              </template>
              <span v-else :class="[getCategoryTagClass(row.category), {'cell-selected': cellSelected(row, 'category')}]" class="clickable-cell" @click.stop="startEditing(row, 'category')">{{ row.category || '—' }}</span>
            </template>
            <!-- 状态 -->
            <template v-else-if="col.key === 'status'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'status'">
                <el-select v-model="inlineCell.value" size="small" class="inline-select" @change="saveSystemCell(row, 'status', $event)" @visible-change="(v) => { if (!v) saveSystemCell(row, 'status', inlineCell.value) }">
                  <el-option v-for="opt in statusOptions" :key="opt" :label="opt" :value="opt" />
                </el-select>
              </template>
              <span v-else :class="[getStatusTagClass(row.group_values?.[userGroups[0]]?.status ?? row.status), {'cell-selected': cellSelected(row, 'status')}]" class="clickable-cell" @click.stop="startEditing(row, 'status')">{{ (row.group_values?.[userGroups[0]]?.status ?? row.status) || '—' }}</span>
            </template>
            <!-- 上线时间 -->
            <template v-else-if="col.key === 'online_time'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'online_time'">
                <el-time-picker v-model="inlineCell.value" size="small" class="inline-input" format="HH:mm" value-format="HH:mm" :default-value="new Date(2000, 0, 1, 10, 0)" @change="saveSystemCell(row, 'online_time', $event)" />
              </template>
              <span v-else class="cell-time clickable-cell" :class="{'cell-selected': cellSelected(row, 'online_time')}" @click.stop="startEditing(row, 'online_time')">{{ row.online_time || '—' }}</span>
            </template>
            <!-- 数量 -->
            <template v-else-if="col.key === 'quantity'">
              <el-select :model-value="(row.group_values?.[userGroups[0]]?.quantity ?? row.quantity)" size="small" style="width: 70px" @change="(val) => updateCell(row.id, 'quantity', val, userGroups[0])">
                <el-option v-for="n in quantityOptions" :key="n" :label="n" :value="n" />
              </el-select>
            </template>
            <!-- 版权方 -->
            <template v-else-if="col.key === 'copyright'">
              <span class="cell-text">{{ row.copyright || '—' }}</span>
            </template>
            <!-- 版权全称 -->
            <template v-else-if="col.key === 'copyright_full_name'">
              <span class="cell-text">{{ row.copyright_full_name || '—' }}</span>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <!-- 填充手柄 -->
      <div
        v-if="showFillHandle"
        class="fill-handle"
        :style="fillHandlePos"
        @mousedown.stop="onFillMouseDown"
      />

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchSchedule"
          @current-change="fetchSchedule"
        />
      </div>
    </div>

    <el-dialog v-model="editDialogVisible" title="编辑排期" width="600px" :close-on-click-modal="false" destroy-on-close>
      <el-form :model="editForm" label-width="90px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="上线日期">
              <el-date-picker v-model="editForm.date" type="date" placeholder="选择日期…" style="width: 100%" value-format="YYYY-MM-DD" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="剧目全称">
              <el-input v-model="editForm.name" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="剧目ID">
              <el-input v-model="editForm.drama_id" placeholder="自动从链接抓取" disabled />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="总集数">
              <el-input-number v-model="editForm.total_episodes" :min="0" style="width: 100%" controls-position="right" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="付费集数">
              <el-input-number v-model="editForm.paid_episodes" :min="0" style="width: 100%" controls-position="right" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="剧目类型">
              <el-select v-model="editForm.type" placeholder="选择类型…" style="width: 100%">
                <el-option v-for="opt in typeOptions" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="分类">
              <el-select v-model="editForm.category" placeholder="选择分类…" style="width: 100%">
                <el-option v-for="opt in categoryOptions" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="上线时间">
              <el-time-picker v-model="editForm.online_time" placeholder="选择时间…" style="width: 100%" format="HH:mm" value-format="HH:mm" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="数量">
              <el-input-number v-model="editForm.quantity" :min="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="状态">
              <el-select v-model="editForm.status" style="width: 100%">
                <el-option v-for="opt in statusOptions" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="版权方">
              <el-select v-model="editForm.copyright" placeholder="选择版权方…" filterable allow-create style="width: 100%" @change="onEditCopyrightChange">
                <el-option v-for="c in copyrights" :key="c.id" :label="c.name" :value="c.name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="版权全称">
              <el-input v-model="editForm.copyright_full_name" placeholder="自动匹配或手动输入…" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="handleSave">保存</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import api from '../api'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '../stores/auth'
import { useFieldConfig } from '../composables/useFieldConfig'
import { useClipboard } from '../composables/useClipboard'
import { useTableUtils } from '../composables/useTableUtils'
import { useCloudLink } from '../composables/useCloudLink'

const SCHEDULE_COLUMNS = [
  { key: 'date', label: '上线日期', align: 'left' },
  { key: 'name', label: '剧目全称', align: 'left' },
  { key: 'drama_id', label: '剧目ID', align: 'center' },
  { key: 'total_episodes', label: '总集数', align: 'center' },
  { key: 'paid_episodes', label: '付费集数', align: 'center' },
  { key: 'type', label: '剧目类型', align: 'center' },
  { key: 'category', label: '分类', align: 'center' },
  { key: 'status', label: '状态', align: 'center' },
  { key: 'online_time', label: '上线时间', align: 'center' },
  { key: 'quantity', label: '数量', align: 'center' },
  { key: 'copyright', label: '版权方', align: 'center' },
  { key: 'copyright_full_name', label: '版权全称', align: 'center' }
]

const authStore = useAuthStore()
const userGroups = computed(() => authStore.user?.user_groups || [])
const loading = ref(false)
const scheduleData = ref([])
const copyrights = ref([])
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })
const filterForm = reactive({ search: '', type: '', category: '', dateRange: null })

const dateShortcuts = [
  {
    text: '今天',
    value: () => {
      const today = new Date().toISOString().slice(0, 10)
      return [today, today]
    }
  },
  {
    text: '近7天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 7)
      return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)]
    }
  },
  {
    text: '近30天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 30)
      return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)]
    }
  },
  {
    text: '本月',
    value: () => {
      const now = new Date()
      const start = new Date(now.getFullYear(), now.getMonth(), 1)
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)]
    }
  }
]
const { typeOptions, categoryOptions, statusOptions, quantityOptions, getTypeTagClass, getCategoryTagClass, getStatusTagClass } = useFieldConfig()

const { copyText } = useClipboard()
const { getColMinWidth } = useTableUtils()
const { hasCloudLink, linkifyText } = useCloudLink()

// ── 双击表头列边界自适应列宽 ──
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
  if (index < 0 || index >= SCHEDULE_COLUMNS.length) return

  const col = SCHEDULE_COLUMNS[index]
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

const editDialogVisible = ref(false)
const submitLoading = ref(false)
const editForm = reactive({
  id: '',
  date: '',
  name: '',
  drama_id: '',
  copyright: '',
  copyright_full_name: '',
  total_episodes: '',
  paid_episodes: '',
  type: '',
  category: '',
  online_time: '',
  quantity: 0,
  status: '待上线',
  custom_fields: {}
})

async function fetchCopyrights() {
  try {
    const response = await api.get('/copyrights')
    if (response.data.success) {
      copyrights.value = response.data.data || []
    }
  } catch (error) {
    ElMessage.error('获取版权方列表失败')
  }
}

// ═══════════════════════════════════════
//  Excel 多选选区引擎
// ═══════════════════════════════════════
const selectionRange = ref(null)  // null | { startRow, startCol, endRow, endCol }
const isSelecting = ref(false)

function rowIdx(rowId) {
  return scheduleData.value.findIndex(r => r.id === rowId)
}
function colIdx(colKey) {
  return SCHEDULE_COLUMNS.findIndex(f => f.key === colKey)
}

function normalize(r) {
  if (!r) return null
  const minR = Math.min(r.startRow, r.endRow)
  const maxR = Math.max(r.startRow, r.endRow)
  const minC = Math.min(r.startCol, r.endCol)
  const maxC = Math.max(r.startCol, r.endCol)
  return { startRow: minR, startCol: minC, endRow: maxR, endCol: maxC }
}

function cellInRange(rowId, colKey) {
  if (!selectionRange.value) return false
  const r = normalize(selectionRange.value)
  if (!r) return false
  const ri = rowIdx(rowId)
  const ci = colIdx(colKey)
  if (ri === -1 || ci === -1) return false
  return ri >= r.startRow && ri <= r.endRow && ci >= r.startCol && ci <= r.endCol
}

function selectCell(row, colKey) {
  const ri = rowIdx(row.id)
  const ci = colIdx(colKey)
  if (ri === -1 || ci === -1) return
  selectionRange.value = { startRow: ri, startCol: ci, endRow: ri, endCol: ci }
}

function cellSelected(row, colKey) {
  return cellInRange(row.id, colKey)
}

function clearSelection() {
  selectionRange.value = null
  isSelecting.value = false
}

// ── 鼠标拖拽选区 ──
function getCellFromEvent(e) {
  const td = e.target.closest('td.el-table__cell')
  if (!td) return null
  if (td.closest('thead')) return null
  const tr = td.closest('tr.el-table__row')
  if (!tr) return null
  const tbodyEl = tr.closest('tbody')
  if (!tbodyEl) return null
  const rows = Array.from(tbodyEl.querySelectorAll('tr.el-table__row'))
  const rowIndex = rows.indexOf(tr)
  const cols = Array.from(tr.children).filter(c => c.tagName === 'TD')
  const colIndex = cols.indexOf(td)
  if (rowIndex === -1 || colIndex === -1) return null
  if (colIndex >= SCHEDULE_COLUMNS.length) return null
  return { rowIdx: rowIndex, colIdx: colIndex }
}

function onTableMouseDown(e) {
  if (inlineCell.value) return
  const cell = getCellFromEvent(e)
  if (!cell) { clearSelection(); return }
  isSelecting.value = true
  selectionRange.value = { startRow: cell.rowIdx, startCol: cell.colIdx, endRow: cell.rowIdx, endCol: cell.colIdx }
}

function onTableMouseMove(e) {
  if (!isSelecting.value) return
  const cell = getCellFromEvent(e)
  if (!cell) return
  if (!selectionRange.value) return
  selectionRange.value = {
    startRow: selectionRange.value.startRow,
    startCol: selectionRange.value.startCol,
    endRow: cell.rowIdx,
    endCol: cell.colIdx
  }
}

function onTableMouseUp() {
  isSelecting.value = false
}

function onGlobalMouseUp() {
  isSelecting.value = false
}

// 点击排期页背景清除选区（但点对话框/弹窗不触发）
function onGlobalMouseDown(e) {
  // 只在排期页根容器内检查点击目标
  const container = e.target.closest('.schedule-container')
  if (!container) return  // 点击在排期页外（弹窗/侧边栏）不清除
  if (!selectionRange.value) return
  const td = e.target.closest('td.el-table__cell')
  if (!td) {
    clearSelection()
  }
}

function onKeyDown(e) {
  if (e.key === 'Escape') clearSelection()
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undoLast() }
  if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); redoLast() }
  if ((e.ctrlKey || e.metaKey) && e.key === 'c') copySelectionToClipboard()
  if ((e.ctrlKey || e.metaKey) && e.key === 'v') { e.preventDefault(); pasteFromClipboard() }
}

// ── 填充手柄位置计算（在 inlineCell 声明之后初始化） ──
let _fillWatchCleanup = null
let _fillPosInited = false

function initFillFeatures() {
  if (_fillPosInited) return
  _fillPosInited = true
  
  if (!_fillWatchCleanup) {
    _fillWatchCleanup = watch([() => selectionRange.value, () => isSelecting.value, () => isFilling.value, () => inlineCell?.value], async () => {
      await nextTick()
      updateFillHandlePos()
    })
  }
}

const fillHandlePos = ref({ display: 'none', left: '0px', top: '0px' })
const showFillHandle = computed(() => !!selectionRange.value && !isSelecting.value && !isFilling.value && !inlineCell?.value)
const isFilling = ref(false)
const fillEndCell = ref(null)

function updateFillHandlePos() {
  if (!selectionRange.value) { fillHandlePos.value = { display: 'none', left: '0px', top: '0px' }; return }
  const r = normalize(selectionRange.value)
  if (!r) { fillHandlePos.value = { display: 'none', left: '0px', top: '0px' }; return }
  try {
    const tableBody = document.querySelector('.schedule-container .el-table__body')
    if (!tableBody) { fillHandlePos.value = { display: 'none', left: '0px', top: '0px' }; return }
    const rows = tableBody.querySelectorAll('tr.el-table__row')
    const lastRow = rows[r.endRow]
    if (!lastRow) { fillHandlePos.value = { display: 'none', left: '0px', top: '0px' }; return }
    const tds = Array.from(lastRow.children).filter(c => c.tagName === 'TD')
    const lastTd = tds[r.endCol]
    if (!lastTd) { fillHandlePos.value = { display: 'none', left: '0px', top: '0px' }; return }
    const tdRect = lastTd.getBoundingClientRect()
    const container = document.querySelector('.schedule-container .table-container')
    if (!container) { fillHandlePos.value = { display: 'none', left: '0px', top: '0px' }; return }
    const containerRect = container.getBoundingClientRect()
    fillHandlePos.value = {
      display: 'block',
      left: (tdRect.right - containerRect.left - 4) + 'px',
      top: (tdRect.bottom - containerRect.top - 4) + 'px'
    }
  } catch (e) {
    fillHandlePos.value = { display: 'none', left: '0px', top: '0px' }
  }
}

function onFillMouseDown(e) {
  isFilling.value = true
  document.addEventListener('mousemove', onFillMouseMove)
  document.addEventListener('mouseup', onFillMouseUp)
}

function onFillMouseMove(e) {
  const container = document.querySelector('.schedule-container .table-container')
  if (!container) return
  const tableBody = container.querySelector('.el-table__body')
  if (!tableBody) return
  const rows = tableBody.querySelectorAll('tr.el-table__row')
  if (!rows.length) return
  let targetRow = -1
  for (let i = 0; i < rows.length; i++) {
    const rr = rows[i].getBoundingClientRect()
    if (e.clientY >= rr.top && e.clientY <= rr.bottom) { targetRow = i; break }
  }
  let targetCol = -1
  if (targetRow >= 0) {
    const tds = Array.from(rows[targetRow].children).filter(c => c.tagName === 'TD')
    for (let i = 0; i < tds.length; i++) {
      const tr = tds[i].getBoundingClientRect()
      if (e.clientX >= tr.left && e.clientX <= tr.right) { targetCol = i; break }
    }
  }
  if (targetRow >= 0 && targetCol >= 0 && targetCol < SCHEDULE_COLUMNS.length) {
    fillEndCell.value = { rowIdx: targetRow, colIdx: targetCol }
  }
}

async function onFillMouseUp() {
  document.removeEventListener('mousemove', onFillMouseMove)
  document.removeEventListener('mouseup', onFillMouseUp)
  if (!fillEndCell.value || !selectionRange.value) {
    isFilling.value = false
    fillEndCell.value = null
    return
  }
  await executeFill()
  isFilling.value = false
  fillEndCell.value = null
}

function getCellValue(row, fieldKey) {
  const ug = userGroups.value[0]
  if (ug && row.group_values?.[ug]?.[fieldKey] !== undefined) return row.group_values[ug][fieldKey]
  return row[fieldKey]
}

// ── 撤销/重做栈 ──
const undoStack = ref([])
const redoStack = ref([])
const MAX_UNDO = 50

function pushUndo(snapshot) {
  undoStack.value.push(snapshot)
  if (undoStack.value.length > MAX_UNDO) undoStack.value.shift()
  redoStack.value = []  // 新操作清空重做栈
}

async function undoLast() {
  const snapshot = undoStack.value.pop()
  if (!snapshot) { ElMessage.info('没有可撤销的操作'); return }
  redoStack.value.push(snapshot)
  let restored = 0
  for (const item of snapshot) {
    try {
      await setCellValue(item.row, item.fieldKey, item.oldValue, false)
      restored++
    } catch (e) { console.error('撤销失败:', e) }
  }
  if (restored > 0) ElMessage.success(`已撤销 ${restored} 个单元格 (Ctrl+Y 重做)`)
}

async function redoLast() {
  const snapshot = redoStack.value.pop()
  if (!snapshot) { ElMessage.info('没有可重做的操作'); return }
  undoStack.value.push(snapshot)
  let restored = 0
  for (const item of snapshot) {
    try {
      await setCellValue(item.row, item.fieldKey, item.newValue, false)
      restored++
    } catch (e) { console.error('重做失败:', e) }
  }
  if (restored > 0) ElMessage.success(`已重做 ${restored} 个单元格`)
}

async function setCellValue(row, fieldKey, value, recordUndo = true) {
  const ug = userGroups.value[0]
  if (ug) {
    if (!row.group_values) row.group_values = {}
    if (!row.group_values[ug]) row.group_values[ug] = {}
    row.group_values[ug][fieldKey] = value
  } else {
    row[fieldKey] = value
  }
  try {
    const payload = { [fieldKey]: value }
    if (ug) payload.group_name = ug
    await api.put(`/schedule/${row.id}`, payload)
  } catch (e) {
    console.error('保存到后端失败:', e)
  }
}

async function executeFill() {
  const src = normalize(selectionRange.value)
  const dst = fillEndCell.value
  if (!src || !dst) return
  
  // 支持四向填充：上/下/左/右
  // 目标区域 = 源区域 ∪ 拖拽方向上的扩展区域
  const minRow = Math.min(src.startRow, dst.rowIdx)
  const maxRow = Math.max(src.endRow, dst.rowIdx)
  const minCol = Math.min(src.startCol, dst.colIdx)
  const maxCol = Math.max(src.endCol, dst.colIdx)
  
  // 确定拖拽方向（鼠标所在的扩展侧）
  const goRight = dst.colIdx > src.endCol
  const goLeft = dst.colIdx < src.startCol
  const goDown = dst.rowIdx > src.endRow
  const goUp = dst.rowIdx < src.startRow
  
  const fillOps = []
  
  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      // 跳过源区域
      if (r >= src.startRow && r <= src.endRow && c >= src.startCol && c <= src.endCol) continue
      
      const row = scheduleData.value[r]
      const col = SCHEDULE_COLUMNS[c]
      if (!row || !col) continue
      
      // 确定源单元格：与拖拽边垂直方向对齐
      let srcRow = r, srcCol = c
      if (goRight) srcCol = src.endCol    // 源取源区域右侧列
      else if (goLeft) srcCol = src.startCol  // 源取源区域左侧列
      else srcCol = Math.min(Math.max(c, src.startCol), src.endCol)  // 列居中
      
      if (goDown) srcRow = src.endRow     // 源取源区域底部行
      else if (goUp) srcRow = src.startRow  // 源取源区域顶部行
      else srcRow = Math.min(Math.max(r, src.startRow), src.endRow)  // 行居中
      
      const srcRowData = scheduleData.value[srcRow]
      const srcColDef = SCHEDULE_COLUMNS[srcCol]
      if (!srcRowData || !srcColDef) continue

      fillOps.push({ row, fieldKey: col.key, value: getCellValue(srcRowData, srcColDef.key) })
    }
  }
  
  if (!fillOps.length) return
  
  // 批量保存 + 撤销快照
  const snapshot = []
  for (const op of fillOps) {
    snapshot.push({
      row: op.row,
      fieldKey: op.fieldKey,
      oldValue: getCellValue(op.row, op.fieldKey),
      newValue: op.value
    })
  }

  let saved = 0
  for (const op of fillOps) {
    try {
      await setCellValue(op.row, op.fieldKey, op.value, false)
      saved++
    } catch (e) {
      console.error('填充保存失败:', e)
    }
  }
  
  if (saved > 0) {
    pushUndo(snapshot)
    ElMessage.success(`已填充 ${saved} 个单元格 (Ctrl+Z 撤销)`)
  }
}

// ── Ctrl+C / Ctrl+V 剪贴板 ──
async function copySelectionToClipboard() {
  const r = normalize(selectionRange.value)
  if (!r) return
  const lines = []
  for (let row = r.startRow; row <= r.endRow; row++) {
    const rowData = scheduleData.value[row]
    if (!rowData) continue
    const cells = []
    for (let col = r.startCol; col <= r.endCol; col++) {
      const colDef = SCHEDULE_COLUMNS[col]
      if (!colDef) continue
      cells.push(getCellValue(rowData, colDef.key) ?? '')
    }
    lines.push(cells.join('\t'))
  }
  if (!lines.length) return
  try {
    await navigator.clipboard.writeText(lines.join('\n'))
    ElMessage.success(`已复制 ${r.endRow - r.startRow + 1} 行 × ${r.endCol - r.startCol + 1} 列`)
  } catch {
    ElMessage.error('复制失败')
  }
}

async function pasteFromClipboard() {
  const r = normalize(selectionRange.value)
  if (!r) { ElMessage.warning('请先选中目标区域'); return }
  let text
  try {
    text = await navigator.clipboard.readText()
  } catch {
    ElMessage.error('读取剪贴板失败')
    return
  }
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== '')
  if (!lines.length) return
  const rows = lines.map(l => l.split('\t'))
  
  const snapshot = []
  let filled = 0
  for (let ri = 0; ri < rows.length; ri++) {
    const targetRowIdx = r.startRow + ri
    if (targetRowIdx >= scheduleData.value.length) break
    const targetRow = scheduleData.value[targetRowIdx]
    for (let ci = 0; ci < rows[ri].length; ci++) {
      const targetColIdx = r.startCol + ci
      if (targetColIdx >= SCHEDULE_COLUMNS.length) break
      const colDef = SCHEDULE_COLUMNS[targetColIdx]
      if (!colDef) continue
      const value = rows[ri][ci]
      const oldValue = getCellValue(targetRow, colDef.key)
      try {
        await setCellValue(targetRow, colDef.key, value, false)
        snapshot.push({ row: targetRow, fieldKey: colDef.key, oldValue, newValue: value })
        filled++
      } catch (e) {
        console.error('粘贴保存失败:', e)
      }
    }
  }
  if (filled > 0) {
    pushUndo(snapshot)
    ElMessage.success(`已粘贴 ${filled} 个单元格 (Ctrl+Z 撤销)`)
  }
  // 粘贴后扩展选区到粘贴区域
  const lastRow = Math.min(r.startRow + rows.length - 1, scheduleData.value.length - 1)
  const lastCol = Math.min(r.startCol + (rows[0]?.length || 0) - 1, SCHEDULE_COLUMNS.length - 1)
  selectionRange.value = { startRow: r.startRow, startCol: r.startCol, endRow: lastRow, endCol: lastCol }
}

async function fetchSchedule() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      search: filterForm.search || undefined,
      type: filterForm.type || undefined,
      category: filterForm.category || undefined
    }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.dateStart = filterForm.dateRange[0]
      params.dateEnd = filterForm.dateRange[1]
    }
    const response = await api.get('/schedule', { params })
    if (response.data.success) {
      scheduleData.value = response.data.data.list
      pagination.total = response.data.data.total
    }
  } catch (error) {
    ElMessage.error('获取排期表失败')
  } finally {
    loading.value = false
  }
}

function onEditCopyrightChange(val) {
  const found = copyrights.value.find(c => c.name === val)
  editForm.copyright_full_name = found ? (found.full_name || '') : ''
}

function openEditDialog(row) {
  const ug = userGroups.value[0]
  const gv = ug ? (row.group_values?.[ug] || {}) : {}
  editForm.id = row.id
  editForm.name = row.name
  editForm.drama_id = row.drama_id || ''
  editForm.copyright = row.copyright || ''
  editForm.copyright_full_name = row.copyright_full_name || ''
  editForm.total_episodes = row.total_episodes || ''
  editForm.paid_episodes = row.paid_episodes || ''
  editForm.date = row.date
  editForm.type = row.type
  editForm.category = row.category
  editForm.online_time = row.online_time
  editForm.quantity = gv.quantity ?? row.quantity ?? 0
  editForm.status = gv.status || row.status || '待上线'
  editForm.custom_fields = gv.custom_fields ? { ...gv.custom_fields } : (row.custom_fields ? { ...row.custom_fields } : {})
  editForm.group_name = ug
  editDialogVisible.value = true
}

async function handleSave() {
  submitLoading.value = true
  try {
    const response = await api.put(`/schedule/${editForm.id}`, {
      date: editForm.date,
      type: editForm.type,
      total_episodes: editForm.total_episodes,
      paid_episodes: editForm.paid_episodes,
      copyright: editForm.copyright,
      copyright_full_name: editForm.copyright_full_name,
      category: editForm.category,
      online_time: editForm.online_time,
      drama_id: editForm.drama_id,
      quantity: editForm.quantity,
      status: editForm.status,
      custom_fields: editForm.custom_fields,
      group_name: editForm.group_name
    })
    if (response.data.success) {
      ElMessage.success('保存成功')
      editDialogVisible.value = false
      fetchSchedule()
    }
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    submitLoading.value = false
  }
}

function handleFilter() {
  pagination.page = 1
  fetchSchedule()
}

function resetFilter() {
  filterForm.search = ''
  filterForm.type = ''
  filterForm.category = ''
  filterForm.dateRange = null
  handleFilter()
}

async function updateCell(id, field, value, groupName) {
  try {
    const payload = { [field]: value }
    if (groupName) payload.group_name = groupName
    await api.put(`/schedule/${id}`, payload)
    ElMessage.success('已保存')
  } catch (error) {
    ElMessage.error('更新失败')
  }
}



const inlineCell = ref(null)
const inlineInputRef = ref(null)
const inlineDateRef = ref(null)

function startEditing(row, fieldKey) {
  const val = fieldKey === 'status'
    ? ((row.group_values?.[userGroups.value[0]]?.status ?? row.status) || '')
    : (row[fieldKey] || '')
  inlineCell.value = { rowId: row.id, fieldKey, value: val }
  nextTick(() => focusEditor())
}

function focusEditor() {
  const el = inlineInputRef.value?.$el || inlineDateRef.value?.$el
  if (!el) return
  const inp = el.querySelector('input')
  if (!inp) return
  inp.focus()
  setTimeout(() => inp.click(), 80)
}

function startInlineCell(row, fieldKey) {
  const val = row[fieldKey] || ''
  inlineCell.value = { rowId: row.id, fieldKey, value: val }
  nextTick(() => focusEditor())
}

async function saveSystemCell(row, fieldKey, newVal) {
  if (!inlineCell.value) return
  const oldVal = fieldKey === 'status'
    ? (row.group_values?.[userGroups.value[0]]?.status ?? row.status)
    : row[fieldKey]
  inlineCell.value = null
  if (newVal === oldVal || (newVal === '' && !oldVal)) return
  const ug = userGroups.value[0]
  if (fieldKey === 'status') {
    const payload = { status: newVal, group_name: ug }
    await api.put(`/schedule/${row.id}`, payload)
    if (row.group_values?.[ug]) row.group_values[ug].status = newVal
    else row.status = newVal
  } else {
    const payload = { [fieldKey]: newVal }
    if (ug) payload.group_name = ug
    await api.put(`/schedule/${row.id}`, payload)
    row[fieldKey] = newVal
  }
}


onMounted(() => {
  fetchCopyrights()
  fetchSchedule()
  document.addEventListener('mouseup', onGlobalMouseUp)
  document.addEventListener('mousedown', onGlobalMouseDown)
  document.addEventListener('keydown', onKeyDown)
  // 延迟初始化填充功能（等 inlineCell 等变量就绪）
  nextTick(() => { initFillFeatures() })
})

onUnmounted(() => {
  document.removeEventListener('mouseup', onGlobalMouseUp)
  document.removeEventListener('mousedown', onGlobalMouseDown)
  document.removeEventListener('keydown', onKeyDown)
  if (_fillWatchCleanup) { _fillWatchCleanup(); _fillWatchCleanup = null }
})
</script>

<style scoped>
.editor-tags-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
}

.editor-options {
  max-height: 200px;
  overflow-y: auto;
}

/* ── 填充手柄定位容器 ── */
.table-container {
  position: relative;
}

/* ── 字段之间淡淡竖线 ── */
.table-container :deep(.el-table--border .el-table__cell) {
  border-right: 1px solid var(--border-light);
}
.table-container :deep(.el-table__cell:last-child) {
  border-right: none !important;
}

/* ── Excel Range Selection ── */
.table-container :deep(td.el-table__cell) {
  user-select: none;
  transition: background 0.12s, box-shadow 0.12s;
}
/* 悬停整行高亮 */
.table-container :deep(tr.el-table__row:hover td.el-table__cell) {
  background: rgba(0, 122, 255, 0.025) !important;
}
/* 悬停单元格放大效果 */
.table-container :deep(td.el-table__cell:hover) {
  box-shadow: inset 0 0 0 1px rgba(0, 122, 255, 0.15);
}
/* 选中单元格 — 整格高亮 */
.table-container :deep(td.el-table__cell.cell-selected) {
  background: rgba(0, 122, 255, 0.1) !important;
  box-shadow: inset 0 0 0 2px var(--color-primary) !important;
}
/* 覆盖全局 .cell-selected 在 span 上的边框，防止内容外蓝框 */
.table-container :deep(.cell-selected) {
  box-shadow: none !important;
  border-radius: 0 !important;
}

/* ── Fill Handle ── */
.fill-handle {
  position: absolute;
  width: 7px;
  height: 7px;
  background: var(--color-primary);
  border: 1.5px solid #fff;
  box-shadow: 0 0 0 1px var(--color-primary);
  cursor: crosshair;
  z-index: 10;
  pointer-events: auto;
}
.fill-handle:hover {
  transform: scale(1.3);
}

/* 填充预览高亮 */
.table-container :deep(.cell-fill-preview) {
  background: rgba(0, 122, 255, 0.06) !important;
  outline: 1px dashed var(--color-primary);
  outline-offset: -1px;
}
</style>
