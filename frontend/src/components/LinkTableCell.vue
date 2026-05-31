<template>
  <template v-if="field.field_key === 'online_date'">
    <span class="cell-highlight-date">{{ row.online_date || '—' }}</span>
  </template>
  <template v-else-if="field.field_key === 'drama_name'">
    <span class="cell-drama-name clickable-copy" @click.stop="copyText(row.drama_name)">{{ row.drama_name || '—' }}</span>
  </template>
  <template v-else-if="field.field_key === 'drama_id'">
    <span class="cell-data-id clickable-copy" @click.stop="copyText(extractLinkId(row))">{{ extractLinkId(row) || '—' }}</span>
  </template>
  <template v-else-if="field.field_key === 'type'">
    <span v-if="row.type" :class="getTypeTagClass(row.type)">{{ row.type }}</span>
    <span v-else>—</span>
  </template>
  <template v-else-if="field.field_key === 'category'">
    <span v-if="row.category" :class="getCategoryTagClass(row.category)">{{ row.category }}</span>
    <span v-else>—</span>
  </template>
  <template v-else-if="field.field_key === 'status'">
    <span v-if="row.status" :class="getStatusTagClass(row.status)">{{ row.status }}</span>
    <span v-else>—</span>
  </template>
  <template v-else-if="field.field_key === 'online_time'">
    <span class="cell-time">{{ formatTime(row.online_time) }}</span>
  </template>
  <template v-else-if="field.field_key === 'url'">
    <el-tooltip popper-class="link-url-tip" placement="top" :show-after="400" effect="dark">
      <template #content>
        <div class="link-tip-text">{{ row.url || '暂无链接' }}</div>
      </template>
      <div class="link-cell-box" @click.stop="copyUrl(row.url)" @dblclick.stop="copyUrl(row.url)">
        <span class="link-url-text link-url-clickable" :title="row.url">{{ truncateUrl(row.url) }}</span>
        <el-icon class="link-copy-icon"><CopyDocument /></el-icon>
      </div>
    </el-tooltip>
  </template>
  <template v-else>
    <span v-if="isFieldMulti(field)">
      <span v-for="tag in getFieldArrayValue(row, field)" :key="tag" :class="getTagClass(tag, getFieldOptions(field))">{{ tag }}</span>
      <span v-if="!getFieldArrayValue(row, field).length">—</span>
    </span>
    <span v-else-if="field.type === 'select' && isNumericSelect(field)">
      <span v-for="opt in getFieldOptions(field)" :key="opt" :class="getTagClass(opt,getFieldOptions(field))" :style="{cursor:'pointer',opacity:getFieldValue(row,field.field_key||field.id)===opt?1:0.55}" @click.stop="$emit('quickSelect', row, field, opt)">{{ opt }}</span>
      <span v-if="!getFieldValue(row,field.field_key||field.id)" class="cell-text-muted" style="cursor:pointer" @click.stop="$emit('quickSelect', row, field, getFieldOptions(field)[0])">点击选择</span>
    </span>
    <span v-else-if="field.type === 'select'">
      <template v-if="isEditing(field)">
        <el-select v-model="inlineCell.value" size="small" class="inline-select" @change="$emit('saveCell', row, field)" @blur="$emit('saveCell', row, field)" @visible-change="(v) => { if (!v) $emit('saveCell', row, field) }">
          <el-option v-for="opt in getFieldOptions(field)" :key="opt" :label="opt" :value="opt" />
        </el-select>
      </template>
      <span v-else :class="getTagClass(getFieldValue(row, field.field_key || field.id), getFieldOptions(field))" @click.stop="$emit('startCell', row, field)" style="cursor:pointer">{{ getFieldValue(row, field.field_key || field.id) || '点击选择…' }}</span>
    </span>
    <span v-else-if="field.type === 'text'" class="cell-text-wrapper">
      <template v-if="isEditing(field)">
        <input
          ref="inputRef"
          v-model="inlineCell.value"
          class="cell-text-input"
          @blur="$emit('saveCell', row, field)"
          @keydown.enter.prevent="$emit('saveCell', row, field)"
          @keydown.esc.prevent="$emit('cancelCell')"
          @keydown.tab.prevent="$emit('saveCell', row, field)"
        />
      </template>
      <template v-else>
        <template v-if="getFieldValue(row, field.field_key || field.id) && hasCloudLink(getFieldValue(row, field.field_key || field.id))">
          <span class="cell-text cloud-link-text" v-html="linkifyText(getFieldValue(row, field.field_key || field.id))" @dblclick.stop="$emit('startCell', row, field)"></span>
          <span class="cell-edit-hint" @click.stop="$emit('startCell', row, field)">✎</span>
        </template>
        <span v-else class="cell-text-display" @dblclick.stop="$emit('startCell', row, field)" :class="{ 'cell-text-empty': !getFieldValue(row, field.field_key || field.id) }">
          {{ getFieldValue(row, field.field_key || field.id) || '' }}
        </span>
      </template>
    </span>
    <span v-else>{{ getFieldValue(row, field.field_key || field.id) || '—' }}</span>
  </template>
</template>

<script setup>
import { ref, watch, nextTick, onUnmounted } from 'vue'
import { CopyDocument } from '@element-plus/icons-vue'
import { useCloudLink } from '../composables/useCloudLink'

const { hasCloudLink, linkifyText } = useCloudLink()

const props = defineProps({
  field: { type: Object, required: true },
  row: { type: Object, required: true },
  inlineCell: { type: Object, default: null },
  getFieldValue: { type: Function, required: true },
  getFieldArrayValue: { type: Function, required: true },
  getFieldOptions: { type: Function, required: true },
  isFieldMulti: { type: Function, required: true },
  isNumericSelect: { type: Function, required: true },
  getTagClass: { type: Function, required: true },
  getTypeTagClass: { type: Function, required: true },
  getCategoryTagClass: { type: Function, required: true },
  getStatusTagClass: { type: Function, required: true },
  formatTime: { type: Function, required: true },
  formatLinkName: { type: Function, required: true },
  copyText: { type: Function, required: true },
  copyUrl: { type: Function, required: true },
  extractLinkId: { type: Function, required: true },
  getLinkTypeLabel: { type: Function, required: true },
  getLinkTypeClass: { type: Function, required: true },
  getLinkNameClass: { type: Function, required: true },
  truncateUrl: { type: Function, required: true }
})

const emit = defineEmits(['startCell', 'saveCell', 'cancelCell', 'quickSelect'])

const inputRef = ref(null)
let docMousedownCleanup = null

function isEditing(field) {
  const key = field.field_key || field.id
  return props.inlineCell && props.inlineCell.rowId === props.row.id && props.inlineCell.fieldKey === key
}

// 进入编辑模式时自动聚焦并全选文本；离开时清理 document 监听
watch(() => props.inlineCell, async (val) => {
  const myKey = props.field.field_key || props.field.id
  // 任意类型字段进入编辑时自动聚焦（非 select 类型使用 inputRef）
  const editing = val && val.rowId === props.row.id && val.fieldKey === myKey

  if (editing) {
    await nextTick()
    if (inputRef.value) {
      inputRef.value.focus()
      inputRef.value.select()
    }
    if (!docMousedownCleanup) {
      const handler = (e) => {
        if (inputRef.value && !inputRef.value.contains(e.target)) {
          emit('saveCell', props.row, props.field)
        }
      }
      document.addEventListener('mousedown', handler)
      docMousedownCleanup = () => document.removeEventListener('mousedown', handler)
    }
  } else {
    if (docMousedownCleanup) {
      docMousedownCleanup()
      docMousedownCleanup = null
    }
  }
})

onUnmounted(() => {
  if (docMousedownCleanup) {
    docMousedownCleanup()
    docMousedownCleanup = null
  }
})
</script>

<style scoped>
.cell-highlight-date {
  color: var(--color-primary);
  font-weight: 600;
  font-size: 13px;
}
.cell-drama-name {
  font-weight: 500;
  color: var(--text-primary);
  font-size: 13px;
}
.cell-data-id {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: all;
}
.cell-data-id:hover {
  color: var(--color-primary);
}
.cell-time {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-secondary);
}
.cell-text {
  font-size: 13px;
  color: var(--text-primary);
}
.cell-text-muted {
  font-size: 13px;
  color: var(--text-tertiary);
}
.cell-auto-link {
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
  text-decoration-style: dashed;
  cursor: pointer;
  font-size: 12px;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: inline-block;
  vertical-align: middle;
}
.cell-auto-link:hover {
  text-decoration-style: solid;
  color: var(--color-primary);
}
.cell-edit-hint {
  font-size: 11px;
  color: var(--text-tertiary);
  cursor: pointer;
  margin-left: 4px;
  opacity: 0;
  transition: opacity 0.15s;
}
.cell-auto-link:hover + .cell-edit-hint,
.cell-edit-hint:hover {
  opacity: 1;
}

/* ── Text Cell (Excel-style) ── */
.cell-text-wrapper {
  display: block;
  width: 100%;
  height: 100%;
}
.cell-text-display {
  display: block;
  width: 100%;
  min-height: 22px;
  padding: 2px 6px;
  font-size: 13px;
  color: var(--text-primary);
  cursor: cell;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: border-color 0.15s, background 0.15s;
}
.cell-text-display:hover {
  border-color: var(--border-default);
  background: var(--bg-subtle);
}
.cell-text-empty {
  min-height: 22px;
}
.cell-text-input {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 26px;
  padding: 2px 6px;
  font-size: 13px;
  font-family: inherit;
  color: var(--text-primary);
  background: var(--bg-surface);
  border: 2px solid var(--color-primary);
  border-radius: var(--radius-sm);
  outline: none;
  box-sizing: border-box;
  box-shadow: 0 0 0 2px var(--color-primary-glow);
}

/* ── URL Cell ── */
.link-cell-box {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  transition: background var(--transition-fast);
  max-width: 100%;
}
.link-cell-box:hover {
  background: var(--bg-subtle);
}
.link-url-text {
  font-size: 12px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
}
.link-url-clickable {
  text-decoration: none;
  color: var(--color-primary);
  font-weight: 500;
}
.link-url-clickable:hover {
  text-decoration: underline;
  color: var(--color-primary-hover);
}
.link-copy-icon {
  font-size: 13px;
  color: var(--text-tertiary);
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.15s;
}
.link-cell-box:hover .link-copy-icon {
  opacity: 1;
}

/* ── Inline Select ── */
.inline-select {
  width: 100%;
}

/* ── Cloud link in v-html (text cells) ── */
.cloud-link-text :deep(.cloud-link) {
  color: var(--color-primary);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
.cloud-link-text :deep(.cloud-link:hover) {
  color: var(--color-primary-hover);
}
</style>
