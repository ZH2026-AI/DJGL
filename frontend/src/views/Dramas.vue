<template>
  <div class="dramas-container module-page">
    <div class="page-header">
      <h1 class="page-title">剧目管理</h1>
      <div class="page-header-actions">
        <el-button size="small" @click="showCopyrightDialog = true">
          <el-icon><User /></el-icon>
          版权方管理
        </el-button>
        <el-button type="primary" @click="openCreateDialog">
          <el-icon><Plus /></el-icon>
          新建剧目
        </el-button>
      </div>
    </div>

    <div class="filter-section">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="剧目全称">
          <el-input v-model="filterForm.name" placeholder="搜索剧名…" clearable class="filter-input" />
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
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="选择状态…" clearable class="filter-select-sm">
            <el-option label="待上线" value="待上线" />
            <el-option label="过审中" value="过审中" />
            <el-option label="审核不通过" value="审核不通过" />
            <el-option label="下架" value="下架" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleFilter">搜索</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-container">
      <el-table :data="dramas" v-loading="loading" stripe border style="width: 100%" :key="tableKey" @dblclick="onHeaderDblClick">
        <template #empty>
          <div class="table-empty">暂无剧目数据</div>
        </template>
        <el-table-column v-for="col in DRAMA_COLUMNS" :key="col.key" :label="col.label" :width="columnWidths[col.key] || undefined" :min-width="columnWidths[col.key] ? undefined : 100" show-overflow-tooltip :align="col.align">
          <template #default="{ row }">
            <!-- 上线日期 -->
            <template v-if="col.key === 'online_date'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'online_date'">
                <el-date-picker ref="inlineDateRef" v-model="inlineCell.value" type="date" size="small" class="inline-input" value-format="YYYY-MM-DD" placeholder="选择日期" @change="saveCell(row, 'online_date')" />
              </template>
              <span v-else class="cell-highlight-date clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'online_date')}" @click.stop="startEdit(row, 'online_date')">{{ row.online_date || '—' }}</span>
            </template>
            <!-- 剧目全称 -->
            <template v-else-if="col.key === 'name'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'name'">
                <el-input ref="inlineInputRef" v-model="inlineCell.value" size="small" class="inline-input" @blur="saveCell(row, 'name')" @keyup.enter="saveCell(row, 'name')" />
              </template>
              <span v-else class="cell-highlight-name clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'name')}" @click.stop="copyText(row.name)" @dblclick.stop="startEdit(row, 'name')">{{ row.name || '—' }}</span>
            </template>
            <!-- 剧目ID -->
            <template v-else-if="col.key === 'drama_id'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'drama_id'">
                <el-input ref="inlineInputRef" v-model="inlineCell.value" size="small" class="inline-input" @blur="saveCell(row, 'drama_id')" @keyup.enter="saveCell(row, 'drama_id')" />
              </template>
              <span v-else class="cell-data-id clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'drama_id')}" @click.stop="copyText(row.drama_id)" @dblclick.stop="startEdit(row, 'drama_id')">{{ row.drama_id || '—' }}</span>
            </template>
            <!-- 总集数 -->
            <template v-else-if="col.key === 'total_episodes'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'total_episodes'">
                <el-input ref="inlineInputRef" v-model="inlineCell.value" type="number" size="small" class="inline-input" @blur="saveCell(row, 'total_episodes')" @keyup.enter="saveCell(row, 'total_episodes')" />
              </template>
              <span v-else class="cell-text clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'total_episodes')}" @click.stop="startEdit(row, 'total_episodes')">{{ row.total_episodes || '—' }}</span>
            </template>
            <!-- 付费集数 -->
            <template v-else-if="col.key === 'paid_episodes'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'paid_episodes'">
                <el-input ref="inlineInputRef" v-model="inlineCell.value" type="number" size="small" class="inline-input" @blur="saveCell(row, 'paid_episodes')" @keyup.enter="saveCell(row, 'paid_episodes')" />
              </template>
              <span v-else class="cell-text clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'paid_episodes')}" @click.stop="startEdit(row, 'paid_episodes')">{{ row.paid_episodes || '—' }}</span>
            </template>
            <!-- 剧目类型 -->
            <template v-else-if="col.key === 'type'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'type'">
                <el-select v-model="inlineCell.value" size="small" class="inline-select" @change="saveCell(row, 'type')" @visible-change="(v) => { if (!v) saveCell(row, 'type') }">
                  <el-option v-for="opt in typeOptions" :key="opt" :label="opt" :value="opt" />
                </el-select>
              </template>
              <span v-else :class="[getTypeTagClass(row.type), {'cell-selected': cellSelected(dramas.indexOf(row), 'type')}]" class="clickable-cell" @click.stop="startEdit(row, 'type')">{{ row.type || '—' }}</span>
            </template>
            <!-- 分类 -->
            <template v-else-if="col.key === 'category'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'category'">
                <el-select v-model="inlineCell.value" size="small" class="inline-select" @change="saveCell(row, 'category')" @visible-change="(v) => { if (!v) saveCell(row, 'category') }">
                  <el-option v-for="opt in categoryOptions" :key="opt" :label="opt" :value="opt" />
                </el-select>
              </template>
              <span v-else :class="[getCategoryTagClass(row.category), {'cell-selected': cellSelected(dramas.indexOf(row), 'category')}]" class="clickable-cell" @click.stop="startEdit(row, 'category')">{{ row.category || '—' }}</span>
            </template>
            <!-- 状态 -->
            <template v-else-if="col.key === 'status'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'status'">
                <el-select v-model="inlineCell.value" size="small" class="inline-select" @change="saveCell(row, 'status')" @visible-change="(v) => { if (!v) saveCell(row, 'status') }">
                  <el-option v-for="opt in statusOptions" :key="opt" :label="opt" :value="opt" />
                </el-select>
              </template>
              <span v-else :class="[getStatusTagClass(row.status), {'cell-selected': cellSelected(dramas.indexOf(row), 'status')}]" class="clickable-cell" @click.stop="startEdit(row, 'status')">{{ row.status || '—' }}</span>
            </template>
            <!-- 上线时间 -->
            <template v-else-if="col.key === 'online_time'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'online_time'">
                <el-time-picker v-model="inlineCell.value" size="small" class="inline-input" format="HH:mm" value-format="HH:mm" :default-value="new Date(2000, 0, 1, 10, 0)" @change="saveCell(row, 'online_time')" />
              </template>
              <span v-else class="cell-time clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'online_time')}" @click.stop="startEdit(row, 'online_time')">{{ row.online_time || '—' }}</span>
            </template>
            <!-- 描述 -->
            <template v-else-if="col.key === 'description'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'description'">
                <el-input ref="inlineInputRef" v-model="inlineCell.value" size="small" class="inline-input" @blur="saveCell(row, 'description')" @keyup.enter="saveCell(row, 'description')" />
              </template>
              <span v-else class="cell-text clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'description')}" @click.stop="startEdit(row, 'description')">{{ row.description || '—' }}</span>
            </template>
            <!-- 版权方 -->
            <template v-else-if="col.key === 'copyright'">
              <template v-if="inlineCell && inlineCell.rowId === row.id && inlineCell.fieldKey === 'copyright'">
                <el-select v-model="inlineCell.value" size="small" class="inline-select" filterable allow-create @change="saveCell(row, 'copyright')" @visible-change="(v) => { if (!v) saveCell(row, 'copyright') }">
                  <el-option v-for="c in copyrights" :key="c.id" :label="c.name" :value="c.name" />
                </el-select>
              </template>
              <span v-else class="cell-text clickable-cell" :class="{'cell-selected': cellSelected(dramas.indexOf(row), 'copyright')}" @click.stop="startEdit(row, 'copyright')">{{ row.copyright || '—' }}</span>
            </template>
            <!-- 版权全称 -->
            <template v-else-if="col.key === 'copyright_full_name'">
              <span class="cell-text">{{ row.copyright_full_name || '—' }}</span>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" fixed="right" align="center">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-tooltip content="链接" placement="top" :show-after="500">
                <el-button class="action-btn action-btn-success" size="small" @click="openLinksDialog(row)">
                  <el-icon><Link /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="删除" placement="top" :show-after="500">
                <el-button class="action-btn action-btn-danger" size="small" @click="handleDelete(row)">
                  <el-icon><Delete /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchDramas"
          @current-change="fetchDramas"
        />
      </div>
    </div>

    <el-dialog
      v-model="showCopyrightDialog"
      title="版权方管理"
      width="600px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div style="margin-bottom: 12px">
        <el-button type="primary" size="small" @click="addCopyrightRow">
          <el-icon><Plus /></el-icon>
          添加版权方
        </el-button>
      </div>
      <el-table :data="copyrightManageList" border stripe size="small">
        <el-table-column label="版权方（比对用）" prop="name" align="center">
          <template #default="{ row }">
            <el-input v-model="row.name" size="small" placeholder="输入版权方短名称…" />
          </template>
        </el-table-column>
        <el-table-column label="版权全称（展示用）" prop="full_name" align="center">
          <template #default="{ row }">
            <el-input v-model="row.full_name" size="small" placeholder="输入版权全称…" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="70" align="center">
          <template #default="{ $index }">
            <el-button size="small" type="danger" text @click="removeCopyrightRow($index)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="showCopyrightDialog = false">取消</el-button>
        <el-button type="primary" :loading="copyrightSaveLoading" @click="saveCopyrights">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑剧目' : '新建剧目'"
      width="720px"
      :close-on-click-modal="false"
      destroy-on-close
      top="6vh"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="90px" label-position="left">
        <el-row :gutter="24">
          <el-col :span="8">
            <el-form-item label="上线日期">
              <el-date-picker v-model="form.online_date" type="date" placeholder="选择日期…" style="width: 100%" value-format="YYYY-MM-DD" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="剧目全称" prop="name">
              <el-input v-model="form.name" placeholder="请输入剧名…" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="剧目ID">
              <el-input v-model="form.drama_id" placeholder="添加链接后将自动抓取" disabled />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="24">
          <el-col :span="6">
            <el-form-item label="版权方">
              <el-select v-model="form.copyright" placeholder="选择版权方…" filterable allow-create style="width: 100%" @change="onCopyrightChange">
                <el-option v-for="c in copyrights" :key="c.id" :label="c.name" :value="c.name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="版权全称">
              <el-input v-model="form.copyright_full_name" placeholder="自动匹配或手动输入…" />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="剧目类型">
              <el-select v-model="form.type" placeholder="选择类型…" style="width: 100%">
                <el-option v-for="opt in typeOptions" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="分类">
              <el-select v-model="form.category" placeholder="选择分类…" style="width: 100%">
                <el-option v-for="opt in categoryOptions" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="24">
          <el-col :span="8">
            <el-form-item label="总集数">
              <el-input-number v-model="form.total_episodes" :min="0" style="width: 100%" controls-position="right" placeholder="总集数" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="付费集数">
              <el-input-number v-model="form.paid_episodes" :min="0" style="width: 100%" controls-position="right" placeholder="付费集数" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="上线时间">
              <el-time-picker v-model="form.online_time" placeholder="选择时间…" style="width: 100%" format="HH:mm" value-format="HH:mm" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="24">
          <el-col :span="8">
            <el-form-item label="状态">
              <el-select v-model="form.status" placeholder="选择状态…" style="width: 100%">
                <el-option v-for="opt in statusOptions" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="请输入剧目描述…" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog
      v-model="linksDialogVisible"
      title="链接管理"
      width="960px"
      :close-on-click-modal="false"
      destroy-on-close
      top="8vh"
    >
      <div class="links-header">
        <div class="drama-info-grid">
          <div class="info-field">
            <label>上线日期</label>
            <el-date-picker v-model="dramaInfo.online_date" type="date" placeholder="选择日期…" value-format="YYYY-MM-DD" />
          </div>
          <div class="info-field">
            <label>剧名</label>
            <el-input v-model="dramaInfo.name" disabled />
          </div>
          <div class="info-field">
            <label>剧目ID</label>
            <el-input v-model="dramaInfo.drama_id" placeholder="自动从链接抓取" disabled />
          </div>
          <div class="info-field">
            <label>版权方</label>
            <el-select v-model="dramaInfo.copyright" placeholder="选择…" filterable allow-create @change="onDramaInfoCopyrightChange">
              <el-option v-for="c in copyrights" :key="c.id" :label="c.name" :value="c.name" />
            </el-select>
          </div>
          <div class="info-field">
            <label>版权全称</label>
            <el-input v-model="dramaInfo.copyright_full_name" placeholder="自动匹配或手动输入…" />
          </div>
          <div class="info-field">
            <label>剧目类型</label>
            <el-select v-model="dramaInfo.type" placeholder="选择…">
              <el-option v-for="opt in typeOptions" :key="opt" :label="opt" :value="opt" />
            </el-select>
          </div>
          <div class="info-field">
            <label>分类</label>
            <el-select v-model="dramaInfo.category" placeholder="选择…">
              <el-option v-for="opt in categoryOptions" :key="opt" :label="opt" :value="opt" />
            </el-select>
          </div>
          <div class="info-field">
            <label>上线时间</label>
            <el-time-picker v-model="dramaInfo.online_time" placeholder="选择时间…" format="HH:mm" value-format="HH:mm" />
          </div>
        </div>
      </div>

      <div class="links-section">
        <div class="links-section-header">
          <span class="section-title">链接列表</span>
          <el-button type="primary" size="small" plain @click="addLink">
            <el-icon><Plus /></el-icon>
            添加链接
          </el-button>
        </div>

        <div class="links-grid">
          <div v-for="(link, index) in currentLinks" :key="index" class="link-card">
            <div class="link-card-header">
              <span v-if="link.url" class="link-url-clickable" @click.stop="copyText(link.url)" @dblclick.stop="copyText(link.url)">{{ link.url }}</span>
              <span v-else class="link-url-empty">暂无链接</span>
              <el-button type="danger" link size="small" @click="removeLink(index)" aria-label="删除链接">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <el-input
              v-model="link.url"
              placeholder="请输入链接地址…"
              type="textarea"
              :rows="2"
              resize="none"
            />
          </div>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="linksDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="linksSubmitLoading" @click="saveLinks">保存</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, watch, computed, nextTick } from 'vue'
import api from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Link } from '@element-plus/icons-vue'
import { useFieldConfig } from '../composables/useFieldConfig'
import { useClipboard } from '../composables/useClipboard'
import { useTableUtils } from '../composables/useTableUtils'
import { useCloudLink } from '../composables/useCloudLink'

const DRAMA_COLUMNS = [
  { key: 'online_date', label: '上线日期', align: 'left' },
  { key: 'name', label: '剧目全称', align: 'left' },
  { key: 'drama_id', label: '剧目ID', align: 'center' },
  { key: 'total_episodes', label: '总集数', align: 'center' },
  { key: 'paid_episodes', label: '付费集数', align: 'center' },
  { key: 'type', label: '剧目类型', align: 'center' },
  { key: 'category', label: '分类', align: 'center' },
  { key: 'status', label: '状态', align: 'center' },
  { key: 'online_time', label: '上线时间', align: 'center' },
  { key: 'description', label: '描述', align: 'center' },
  { key: 'copyright', label: '版权方', align: 'center' },
  { key: 'copyright_full_name', label: '版权全称', align: 'center' }
]

const loading = ref(false)
const dramas = ref([])
const copyrights = ref([])
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })
const filterForm = reactive({ name: '', status: '', dateRange: null })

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
const { typeOptions, categoryOptions, statusOptions, getTypeTagClass, getCategoryTagClass, getStatusTagClass } = useFieldConfig()

const { copyText } = useClipboard()
const { getColMinWidth, getTomorrow, extractPlayletIdFromUrl } = useTableUtils()
const { hasCloudLink, linkifyText } = useCloudLink()

// ── Excel-like cell selection ──
const selectedCell = ref(null)
const editingCell = ref(null)
let cancelingEdit = false

function selectCell(rowIdx, colKey) {
  if (editingCell.value && (editingCell.value.rowIdx !== rowIdx || editingCell.value.colKey !== colKey)) {
    saveCurrentInlineCell()
  }
  selectedCell.value = { rowIdx, colKey }
  editingCell.value = null
}

function startEdit(row, fieldKey) {
  const rowIdx = dramas.value.indexOf(row)
  selectedCell.value = { rowIdx, colKey: fieldKey }
  inlineCell.value = { rowId: row.id, fieldKey, value: row[fieldKey] ?? '' }
  editingCell.value = { rowIdx, colKey: fieldKey }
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

function saveCurrentInlineCell() {
  if (!inlineCell.value) return
  const row = dramas.value.find(r => r.id === inlineCell.value.rowId)
  if (row) saveCell(row, inlineCell.value.fieldKey)
  else inlineCell.value = null
  editingCell.value = null
}

function cellSelected(r, c) {
  return selectedCell.value && selectedCell.value.rowIdx === r && selectedCell.value.colKey === c
}

function cellEditing(r, c) {
  return editingCell.value && editingCell.value.rowIdx === r && editingCell.value.colKey === c
}

function nextEditableCell(rowIdx, colKey, direction) {
  const fields = DRAMA_COLUMNS
  let colIdx = fields.findIndex(f => f.key === colKey)
  if (colIdx < 0) return null
  const nonEditable = ['copyright_full_name']
  const isEditable = (f) => !nonEditable.includes(f.key)
  if (direction === 'next') {
    for (let ci = colIdx + 1; ci < fields.length; ci++) {
      if (isEditable(fields[ci])) return { rowIdx, colKey: fields[ci].key }
    }
    if (rowIdx + 1 < dramas.value.length) {
      for (let ci = 0; ci < fields.length; ci++) {
        if (isEditable(fields[ci])) return { rowIdx: rowIdx + 1, colKey: fields[ci].key }
      }
    }
  } else {
    for (let ci = colIdx - 1; ci >= 0; ci--) {
      if (isEditable(fields[ci])) return { rowIdx, colKey: fields[ci].key }
    }
    if (rowIdx > 0) {
      for (let ci = fields.length - 1; ci >= 0; ci--) {
        if (isEditable(fields[ci])) return { rowIdx: rowIdx - 1, colKey: fields[ci].key }
      }
    }
  }
  return null
}

function handleCellKeydown(e) {
  if (!selectedCell.value) return
  const { rowIdx, colKey } = selectedCell.value
  const isEditing = editingCell.value !== null

  if (isEditing) {
    if (e.key === 'Escape') {
      cancelingEdit = true
      editingCell.value = null
      inlineCell.value = null
      cancelingEdit = false
      e.preventDefault()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      saveCurrentInlineCell()
      const next = nextEditableCell(rowIdx, colKey, e.shiftKey ? 'prev' : 'next')
      if (next) selectedCell.value = next
    }
    return
  }

  if (e.key === 'Enter' || e.key === 'F2') {
    const col = DRAMA_COLUMNS.find(c => c.key === colKey)
    if (col && col.key !== 'copyright_full_name') {
      e.preventDefault()
      startEdit(dramas.value[rowIdx], colKey)
    }
  } else if (e.key === 'Tab') {
    e.preventDefault()
    const next = nextEditableCell(rowIdx, colKey, e.shiftKey ? 'prev' : 'next')
    if (next) selectedCell.value = next
  } else if (e.key === 'Escape') {
    selectedCell.value = null
  } else if (e.key === 'ArrowUp' && rowIdx > 0) {
    e.preventDefault()
    selectedCell.value = { rowIdx: rowIdx - 1, colKey }
  } else if (e.key === 'ArrowDown' && rowIdx + 1 < dramas.value.length) {
    e.preventDefault()
    selectedCell.value = { rowIdx: rowIdx + 1, colKey }
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const fields = DRAMA_COLUMNS
    const ci = fields.findIndex(f => f.key === colKey)
    const ni = e.key === 'ArrowLeft' ? ci - 1 : ci + 1
    if (ni >= 0 && ni < fields.length) {
      e.preventDefault()
      selectedCell.value = { rowIdx, colKey: fields[ni].key }
    }
  }
}

function onTableClickOutside(e) {
  if (!selectedCell.value) return
  const tableEl = document.querySelector('.dramas-container .el-table')
  if (tableEl && !tableEl.contains(e.target)) {
    if (editingCell.value) saveCurrentInlineCell()
    selectedCell.value = null
  }
}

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
  // 找到点击的 th
  const th = e.target.closest('th.el-table__cell')
  if (!th) return
  // 跳过固定列（操作列）
  if (th.closest('.el-table__fixed')) return
  // 必须在右边界 14px 范围内
  const rect = th.getBoundingClientRect()
  if (rect.right - e.clientX > 14) return

  const tableEl = th.closest('.el-table')
  if (!tableEl) return

  // 在主表头行中确定列索引
  const headerRow = th.closest('tr')
  if (!headerRow) return
  const index = Array.from(headerRow.children).indexOf(th)
  if (index < 0 || index >= DRAMA_COLUMNS.length) return

  const col = DRAMA_COLUMNS[index]
  const key = col.key

  // 计算表头内容宽度
  const headerCell = th.querySelector('.cell')
  let maxWidth = headerCell ? headerCell.scrollWidth : 50

  // 扫描所有数据行该列的内容宽度
  const bodyWrapper = tableEl.querySelector('.el-table__body-wrapper')
  if (bodyWrapper) {
    // 尝试主表体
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

  // 保存宽度 + 28px 内边距
  columnWidths[key] = Math.ceil(maxWidth) + 16
  persistWidths()
  // 强制表格重建让 Element Plus 重新布局
  tableKey.value++
}

const dialogVisible = ref(false)
const isEdit = ref(false)
const editingId = ref(null)
const formRef = ref()
const submitLoading = ref(false)
const form = reactive({
  name: '',
  description: '',
  copyright: '',
  copyright_full_name: '',
  drama_id: '',
  online_date: '',
  type: 'AI真人',
  category: '首发',
  total_episodes: '',
  paid_episodes: '',
  online_time: '',
  status: '待上线',
  custom_fields: {}
})
const formRules = { name: [{ required: true, message: '请输入剧名', trigger: 'blur' }] }

const linksDialogVisible = ref(false)
const currentDrama = ref(null)
const currentLinks = ref([])
const linksSubmitLoading = ref(false)

const dramaInfo = reactive({
  name: '',
  drama_id: '',
  online_date: '',
  copyright: '',
  copyright_full_name: '',
  type: '',
  total_episodes: '',
  paid_episodes: '',
  category: '',
  online_time: ''
})

const defaultLinkNames = ['3.9全集', '9.9全集', '19.9全集', '39.9全集', '默认', '第二集']
const oldToNewNameMap = { '3.9': '3.9全集', '9.9': '9.9全集', '19.9': '19.9全集', '39.9': '39.9全集', '一卡': '默认' }

const inlineCell = ref(null)
const inlineInputRef = ref(null)
const inlineDateRef = ref(null)

// ── 版权方管理 ──
const showCopyrightDialog = ref(false)
const copyrightManageList = ref([])
const copyrightSaveLoading = ref(false)

function addCopyrightRow() {
  copyrightManageList.value.push({ id: '', name: '', full_name: '' })
}

function removeCopyrightRow(index) {
  copyrightManageList.value.splice(index, 1)
}

async function saveCopyrights() {
  copyrightSaveLoading.value = true
  try {
    for (const item of copyrightManageList.value) {
      if (!item.name.trim()) continue
      if (item.id) {
        await api.put(`/copyrights/${item.id}`, { name: item.name.trim(), full_name: (item.full_name || '').trim() })
      } else {
        await api.post('/copyrights', { name: item.name.trim(), full_name: (item.full_name || '').trim() })
      }
    }
    await fetchCopyrights()
    ElMessage.success('版权方保存成功')
    showCopyrightDialog.value = false
  } catch (error) {
    ElMessage.error('保存版权方失败')
  } finally {
    copyrightSaveLoading.value = false
  }
}

const showCopyrightDialogWatcher = watch(showCopyrightDialog, (val) => {
  if (val) {
    copyrightManageList.value = copyrights.value.map(c => ({ ...c }))
  }
})

async function saveCell(row, fieldKey) {
  if (!inlineCell.value || cancelingEdit) return
  const newVal = inlineCell.value.value
  inlineCell.value = null
  const oldVal = row[fieldKey] ?? ''
  if (String(newVal) === String(oldVal)) return
  row[fieldKey] = newVal
  await api.put(`/dramas/${row.id}`, { [fieldKey]: newVal })
}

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

async function fetchDramas() {
  loading.value = true

  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      name: filterForm.name || undefined,
      status: filterForm.status || undefined
    }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.dateStart = filterForm.dateRange[0]
      params.dateEnd = filterForm.dateRange[1]
    }
    const response = await api.get('/dramas', { params })
    if (response.data.success) {
      dramas.value = response.data.data.list
      pagination.total = response.data.data.total
    }
  } catch (error) {
    ElMessage.error('获取剧目列表失败')
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  isEdit.value = false
  editingId.value = null
  Object.assign(form, {
    name: '', description: '', copyright: '', copyright_full_name: '', drama_id: '',
    online_date: getTomorrow(), type: 'AI真人',
    category: '首发', total_episodes: '', paid_episodes: '', online_time: '10:00', status: '待上线', custom_fields: {}
  })
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEdit.value = true
  editingId.value = row.id
  Object.assign(form, {
    name: row.name,
    description: row.description || '',
    copyright: row.copyright || '',
    copyright_full_name: row.copyright_full_name || '',
    drama_id: row.drama_id || '',
    online_date: row.online_date || '',
    type: row.type || '',
    category: row.category || '',
    total_episodes: row.total_episodes || '',
    paid_episodes: row.paid_episodes || '',
    online_time: row.online_time || '',
    status: row.status || '待上线',
    custom_fields: row.custom_fields ? { ...row.custom_fields } : {}
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const url = isEdit.value ? `/dramas/${editingId.value}` : '/dramas'
      const method = isEdit.value ? 'put' : 'post'
      const payload = { ...form }
      if (Array.isArray(payload.editing)) {
        payload.editing = payload.editing.join(',')
      }
      payload.custom_fields = form.custom_fields
      const response = await api[method](url, payload)
      if (response.data.success) {
        ElMessage.success(isEdit.value ? '剧目更新成功' : '剧目创建成功')
        dialogVisible.value = false
        fetchDramas()
      }
    } catch (error) {
      ElMessage.error('保存剧目失败')
    } finally {
      submitLoading.value = false
    }
  })
}

async function openLinksDialog(row) {
  currentDrama.value = row
  Object.assign(dramaInfo, {
    name: row.name,
    drama_id: row.drama_id || '',
    online_date: row.online_date || '',
    copyright: row.copyright || '',
    copyright_full_name: row.copyright_full_name || '',
    type: row.type || '',
    total_episodes: row.total_episodes || '',
    paid_episodes: row.paid_episodes || '',
    category: row.category || '',
    online_time: row.online_time || ''
  })

  try {
    const response = await api.get(`/dramas/${row.id}`)
    if (response.data.success) {
      const existingLinks = response.data.data.links || []
      const linkMap = new Map()
      existingLinks.forEach(l => {
        const mappedName = oldToNewNameMap[l.link_name] || l.link_name
        if (!linkMap.has(mappedName)) {
          linkMap.set(mappedName, { ...l, link_name: mappedName })
        }
      })

      currentLinks.value = defaultLinkNames.map(name => ({
        link_name: name,
        url: linkMap.get(name)?.url || ''
      }))

      existingLinks.forEach(l => {
        const mappedName = oldToNewNameMap[l.link_name] || l.link_name
        if (!defaultLinkNames.includes(mappedName) && !currentLinks.value.find(c => c.link_name === mappedName)) {
          currentLinks.value.push({ link_name: mappedName, url: l.url || '' })
        }
      })

      const firstUrl = existingLinks.find(l => l.url)?.url
      if (firstUrl && !dramaInfo.drama_id) {
        const id = extractPlayletIdFromUrl(firstUrl)
        if (id) dramaInfo.drama_id = id
      }
    }
  } catch (error) {
    currentLinks.value = defaultLinkNames.map(name => ({ link_name: name, url: '' }))
  }
  linksDialogVisible.value = true
}

function addLink() {
  currentLinks.value.push({ link_name: '', url: '' })
}

function removeLink(index) {
  currentLinks.value.splice(index, 1)
}

async function saveLinks() {
  linksSubmitLoading.value = true
  try {
    const validLinks = currentLinks.value.filter(l => l.url).map(l => ({
      link_name: l.link_name,
      url: l.url,
      online_date: dramaInfo.online_date,
      copyright: dramaInfo.copyright,
      type: dramaInfo.type,
      category: dramaInfo.category,
      test_time: dramaInfo.online_time
    }))

    let dramaId = dramaInfo.drama_id
    if (!dramaId && validLinks.length > 0) {
      dramaId = extractPlayletIdFromUrl(validLinks[0].url) || ''
      if (dramaId) dramaInfo.drama_id = dramaId
    }

    const response = await api.put(`/dramas/${currentDrama.value.id}`, {
      drama_id: dramaId,
      online_date: dramaInfo.online_date,
      copyright: dramaInfo.copyright,
      copyright_full_name: dramaInfo.copyright_full_name,
      type: dramaInfo.type,
      category: dramaInfo.category,
      online_time: dramaInfo.online_time,
      links: validLinks
    })

    if (response.data.success) {
      ElMessage.success('保存成功')
      linksDialogVisible.value = false
      fetchDramas()
    }
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    linksSubmitLoading.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定要删除剧目"${row.name}"吗？`, '删除确认', { type: 'warning' })
    const response = await api.delete(`/dramas/${row.id}`)
    if (response.data.success) {
      ElMessage.success('删除成功')
      fetchDramas()
    }
  } catch (error) {
    if (error !== 'cancel') ElMessage.error('删除失败')
  }
}

function handleFilter() {
  pagination.page = 1
  fetchDramas()
}

function resetFilter() {
  filterForm.name = ''
  filterForm.status = ''
  filterForm.copyright = ''
  filterForm.dateRange = null
  handleFilter()
}

function onCopyrightChange(val) {
  const found = copyrights.value.find(c => c.name === val)
  form.copyright_full_name = found ? (found.full_name || '') : ''
}

function onDramaInfoCopyrightChange(val) {
  const found = copyrights.value.find(c => c.name === val)
  dramaInfo.copyright_full_name = found ? (found.full_name || '') : ''
}

function onDramaIdInput(val) {
  const id = extractPlayletIdFromUrl(val)
  if (id) {
    form.drama_id = id
  }
}

watch(currentLinks, (links) => {
  for (const link of links) {
    if (link.url) {
      const id = extractPlayletIdFromUrl(link.url)
      if (id) {
        dramaInfo.drama_id = id
        break
      }
    }
  }
}, { deep: true })

onMounted(() => {
  fetchCopyrights()
  fetchDramas()
  document.addEventListener('keydown', handleCellKeydown)
  document.addEventListener('mousedown', onTableClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleCellKeydown)
  document.removeEventListener('mousedown', onTableClickOutside)
})
</script>

<style scoped>
.dramas-container {
  padding: 0;
}

.filter-input {
  width: 180px;
}

.filter-select {
  width: 160px;
}

.filter-select-sm {
  width: 120px;
}

.links-header {
  margin-bottom: 20px;
  padding: 20px;
  background: var(--bg-subtle);
  border-radius: var(--radius);
  border: 1px solid var(--border-default);
}

.drama-info-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.info-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.info-field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-tertiary);
  letter-spacing: 0.02em;
}

.info-field :deep(.el-input),
.info-field :deep(.el-select),
.info-field :deep(.el-date-editor),
.info-field :deep(.el-time-picker),
.info-field :deep(.el-input-number) {
  width: 100%;
}

.links-section {
  background: var(--bg-surface);
  border-radius: var(--radius);
}

.links-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-light);
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.links-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
  padding-right: 4px;
}

.link-card {
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  padding: 12px;
  background: var(--link-bg);
  border-left: 3px solid var(--link-color);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.link-card:hover {
  border-color: var(--link-color);
  box-shadow: var(--shadow-xs);
}

.link-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.link-url-clickable {
  font-size: 12px;
  color: var(--color-primary);
  font-family: var(--font-mono);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 700px;
}
.link-url-clickable:hover {
  text-decoration: underline;
}
.link-url-empty {
  font-size: 12px;
  color: var(--text-tertiary);
}

.link-card :deep(.el-textarea__inner) {
  font-size: 12px;
  line-height: 1.5;
  font-family: var(--font-mono);
}

@media (max-width: 1200px) {
  .links-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .drama-info-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .links-grid {
    grid-template-columns: 1fr;
  }
}

/* ── 字段之间淡淡竖线 ── */
.table-container :deep(.el-table--border .el-table__cell) {
  border-right: 1px solid var(--border-light);
}
.table-container :deep(.el-table__cell:last-child) {
  border-right: none !important;
}

/* ── Select dropdown manage option ── */
.select-manage-opt {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  font-size: 12px;
  color: var(--color-accent);
  cursor: pointer;
  border-top: 1px solid var(--border-light);
  margin-top: 4px;
}
.select-manage-opt:hover {
  background: var(--bg-subtle);
}
</style>
