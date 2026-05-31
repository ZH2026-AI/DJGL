export function useTableUtils() {
  function getColMinWidth(field) {
    if (field.type === 'select') return 100
    if (field.field_key === 'name' || field.field_key === 'drama_name') return 140
    if (field.field_key === 'drama_id') return 120
    if (field.field_key === 'url') return 160
    if (field.field_key === 'link_name') return 90
    if (field.field_key === 'quantity') return 70
    return 90
  }

  function formatTime(val) {
    if (!val) return '—'
    if (val.includes('T')) {
      const time = val.split('T')[1]?.substring(0, 5)
      return time || val
    }
    if (val.includes('-') || val.includes('/')) return '—'
    return val.substring(0, 5)
  }

  function extractPlayletId(drama, links) {
    if (drama?.drama_id) return drama.drama_id
    if (links && links.length > 0) {
      for (const link of links) {
        if (link.url) {
          const match = link.url.match(/playlet_id=(\d+)/)
          if (match) return match[1]
          const simpleMatch = link.url.match(/(\d{19,})/)
          if (simpleMatch) return simpleMatch[1]
        }
      }
    }
    return ''
  }

  function extractPlayletIdFromUrl(url) {
    if (!url) return ''
    const match = url.match(/playlet_id=(\d+)/)
    if (match) return match[1]
    const simpleMatch = url.match(/(\d{19,})/)
    if (simpleMatch) return simpleMatch[1]
    return ''
  }

  function getTomorrow() {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return d.toISOString().slice(0, 10)
  }

  return {
    getColMinWidth,
    formatTime,
    extractPlayletId,
    extractPlayletIdFromUrl,
    getTomorrow
  }
}
