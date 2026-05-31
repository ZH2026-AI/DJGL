const db = require('../config/database')
const ALL_GROUPS = ['深圳一组', '深圳二组', '剪辑组']

function getUserGroups(req) {
  const user = db.users.getById(req.user.userId)
  if (!user) return []
  if (user.role === 'superadmin') return ALL_GROUPS
  if (user.role === 'admin') {
    const visible = user.visible_groups || []
    return visible.length > 0 ? visible : ALL_GROUPS
  }
  return user.user_groups || []
}

function filterDramasByGroups(dramas, userGroups) {
  const hasGroupOne = userGroups.includes('深圳一组')
  const hasGroupTwo = userGroups.includes('深圳二组')
  if (hasGroupTwo && !hasGroupOne) {
    return dramas.filter(d => d.type !== '2D动态漫' && d.type !== '3D动态漫')
  }
  return dramas
}

function filterLinksByGroups(links, userGroups) {
  const hasGroupOne = userGroups.includes('深圳一组')
  const hasGroupTwo = userGroups.includes('深圳二组')
  if (hasGroupTwo && !hasGroupOne) {
    return links.filter(l => {
      const drama = l.drama_id ? db.dramas.getById(l.drama_id) : null
      return !drama || (drama.type !== '2D动态漫' && drama.type !== '3D动态漫')
    })
  }
  return links
}

module.exports = { ALL_GROUPS, getUserGroups, filterDramasByGroups, filterLinksByGroups }