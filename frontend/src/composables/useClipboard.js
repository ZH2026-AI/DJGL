import { ElMessage } from 'element-plus'

function fallbackCopy(text) {
  const el = document.createElement('textarea')
  el.value = text
  el.style.position = 'fixed'
  el.style.left = '-9999px'
  el.style.top = '-9999px'
  document.body.appendChild(el)
  el.focus()
  el.select()
  try {
    document.execCommand('copy')
    return true
  } catch (e) {
    return false
  } finally {
    document.body.removeChild(el)
  }
}

async function clipboardWrite(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (e) {
      return fallbackCopy(text)
    }
  }
  return fallbackCopy(text)
}

export function useClipboard() {
  function copyText(text, successMsg = '已复制') {
    if (!text || text === '—') return false
    clipboardWrite(text).then(ok => {
      ElMessage[ok ? 'success' : 'error'](ok ? successMsg : '复制失败')
    })
    return true
  }

  function copyUrl(url, successMsg = '链接已复制') {
    if (!url) return false
    clipboardWrite(url).then(ok => {
      ElMessage[ok ? 'success' : 'error'](ok ? successMsg : '复制失败')
    })
    return true
  }

  return { copyText, copyUrl }
}