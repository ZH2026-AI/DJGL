const db = require('../config/database')

function shouldAutoOnline(drama) {
  if (!drama || !drama.online_date) return false
  if (drama.status === '已上线' || drama.status === '审核不通过') return false

  const now = new Date()
  const [year, month, day] = drama.online_date.split('-').map(Number)
  if (!year || !month || !day) return false

  let hour = 0
  let minute = 0
  if (drama.online_time) {
    const parts = drama.online_time.split(':')
    if (parts.length >= 2) {
      hour = parseInt(parts[0], 10) || 0
      minute = parseInt(parts[1], 10) || 0
    }
  }

  const targetTime = new Date(year, month - 1, day, hour, minute)
  return now >= targetTime
}

function runAutoOnline() {
  const dramas = db.dramas.getAll()
  let updated = 0

  dramas.forEach(drama => {
    if (!shouldAutoOnline(drama)) return
    db.dramas.update(drama.id, { status: '已上线' })
    updated += 1
  })

  if (updated > 0) {
    console.log(`[auto-online] 已自动上线 ${updated} 个剧目`)
  }
}

function startAutoOnlineScheduler(intervalMs = 60000) {
  runAutoOnline()
  return setInterval(runAutoOnline, intervalMs)
}

module.exports = { runAutoOnline, startAutoOnlineScheduler }
