const express = require('express');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { filterDramasByGroups, getUserGroups } = require('../utils/userFilter');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  try {
    const allDramas = db.dramas.getAll();
    const allLinks = db.links.getAll();
    const visibleDramas = filterDramasByGroups(allDramas, getUserGroups(req));

    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    // --- Base stats ---
    const stats = {
      drama_count: allDramas.length,
      link_count: allLinks.length,
      schedule_count: allDramas.length,
      // ad_data placeholders filled below
      ad_cost_today: 0,
      ad_iap_today: 0,
      ad_iaa_today: 0,
      ad_profit_today: 0,
      ad_roi_today: 0,
      ad_cost_change: 0,
      ad_iap_change: 0,
      ad_iaa_change: 0,
      ad_profit_change: 0,
      ad_roi_change: 0
    };

    // --- Ad data stats (today vs yesterday) ---
    if (db.db && db.db.prepare) {
      try {
        const todayStats = db.db.prepare(`
          SELECT
            COALESCE(SUM("消耗"), 0) as cost,
            COALESCE(SUM("IAP回收"), 0) as iap,
            COALESCE(SUM("IAA回收"), 0) as iaa
          FROM ad_data
          WHERE "数据日期" = ?
        `).get(today);

        const yesterdayStats = db.db.prepare(`
          SELECT
            COALESCE(SUM("消耗"), 0) as cost,
            COALESCE(SUM("IAP回收"), 0) as iap,
            COALESCE(SUM("IAA回收"), 0) as iaa
          FROM ad_data
          WHERE "数据日期" = ?
        `).get(yesterday);

        if (todayStats) {
          stats.ad_cost_today = todayStats.cost;
          stats.ad_iap_today = todayStats.iap;
          stats.ad_iaa_today = todayStats.iaa;
          stats.ad_profit_today = todayStats.iap + todayStats.iaa - todayStats.cost;
          stats.ad_roi_today = todayStats.cost > 0
            ? ((todayStats.iap + todayStats.iaa) / todayStats.cost * 100)
            : 0;
        }

        if (yesterdayStats) {
          const yesterdayProfit = yesterdayStats.iap + yesterdayStats.iaa - yesterdayStats.cost;
          const yesterdayRoi = yesterdayStats.cost > 0
            ? ((yesterdayStats.iap + yesterdayStats.iaa) / yesterdayStats.cost * 100)
            : 0;

          // Day-over-day change (percentage points for roi, absolute for others)
          stats.ad_cost_change = yesterdayStats.cost > 0
            ? ((stats.ad_cost_today - yesterdayStats.cost) / yesterdayStats.cost * 100) : 0;
          stats.ad_iap_change = yesterdayStats.iap > 0
            ? ((stats.ad_iap_today - yesterdayStats.iap) / yesterdayStats.iap * 100) : 0;
          stats.ad_iaa_change = yesterdayStats.iaa > 0
            ? ((stats.ad_iaa_today - yesterdayStats.iaa) / yesterdayStats.iaa * 100) : 0;
          stats.ad_profit_change = Math.abs(yesterdayProfit) > 0
            ? ((stats.ad_profit_today - yesterdayProfit) / Math.abs(yesterdayProfit) * 100) : 0;
          stats.ad_roi_change = stats.ad_roi_today - yesterdayRoi;
        }
      } catch (e) {
        // ad_data table may not exist yet — that's fine
        console.warn('ad_data stats query failed:', e.message);
      }
    }

    // --- Trend data: last 7 days of ad_data ---
    let trend = [];
    if (db.db && db.db.prepare) {
      try {
        trend = db.db.prepare(`
          SELECT "数据日期" as date,
            COALESCE(SUM("消耗"), 0) as cost,
            COALESCE(SUM("IAP回收"), 0) as iap,
            COALESCE(SUM("IAA回收"), 0) as iaa
          FROM ad_data
          WHERE "数据日期" >= date('now', '-7 days')
          GROUP BY "数据日期"
          ORDER BY "数据日期"
        `).all();
      } catch (e) {
        console.warn('ad_data trend query failed:', e.message);
      }
    }

    // --- Top 10 products by cost today ---
    let products = [];
    if (db.db && db.db.prepare) {
      try {
        products = db.db.prepare(`
          SELECT "素材名称" as name,
            COALESCE(SUM("消耗"), 0) as cost,
            COALESCE(SUM("IAP回收"), 0) as iap,
            COALESCE(SUM("IAA回收"), 0) as iaa
          FROM ad_data
          WHERE "数据日期" = ?
          GROUP BY "素材名称"
          ORDER BY cost DESC
          LIMIT 10
        `).all(today);
      } catch (e) {
        console.warn('ad_data products query failed:', e.message);
      }
    }

    // --- Recent dramas (existing logic) ---
    let recentDramas = [];
    if (visibleDramas.length > 0) {
      const dateMap = {};
      visibleDramas.forEach(d => {
        const date = d.created_at ? d.created_at.slice(0, 10) : null;
        if (!date) return;
        if (!dateMap[date]) dateMap[date] = [];
        dateMap[date].push(d);
      });
      const dates = Object.keys(dateMap).sort().reverse();
      if (dates.length > 0) {
        const latestDate = dates[0];
        recentDramas = dateMap[latestDate].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }
    }

    // --- Recent link changes (existing logic) ---
    const linkGroup = {};
    allLinks.forEach(link => {
      if (!link.drama_id) return;
      if (!linkGroup[link.drama_id]) {
        const drama = db.dramas.getById(link.drama_id);
        linkGroup[link.drama_id] = {
          drama_id: link.drama_id,
          drama_name: drama ? drama.name : (link.drama_name || '未知剧目'),
          count: 0,
          last_updated: null
        };
      }
      linkGroup[link.drama_id].count++;
      const t = link.updated_at || link.created_at;
      if (!linkGroup[link.drama_id].last_updated || new Date(t) > new Date(linkGroup[link.drama_id].last_updated)) {
        linkGroup[link.drama_id].last_updated = t;
      }
    });
    const recentLinkChanges = Object.values(linkGroup)
      .sort((a, b) => new Date(b.last_updated) - new Date(a.last_updated))
      .slice(0, 10);

    res.json({
      success: true,
      data: {
        stats,
        trend,
        products,
        recent_dramas: recentDramas,
        recent_link_changes: recentLinkChanges
      }
    });
  } catch (error) {
    console.error('获取统计数据错误:', error);
    res.status(500).json({ success: false, message: '获取统计数据失败' });
  }
});

module.exports = router;
