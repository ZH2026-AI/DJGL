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
    const statsStart = req.query.startDate || null;
    const statsEnd = req.query.endDate || null;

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
      ad_roi_today: 0
    };

    // --- Ad data stats (range if params provided, otherwise today) ---
    if (db.db && db.db.prepare) {
      try {
        let statsRow;
        if (statsStart && statsEnd) {
          statsRow = db.db.prepare(`
            SELECT
              COALESCE(SUM("消耗"), 0) as cost,
              COALESCE(SUM("IAP回收"), 0) as iap,
              COALESCE(SUM("IAA回收"), 0) as iaa
            FROM ad_data
            WHERE "数据日期" >= ? AND "数据日期" <= ?
          `).get(statsStart, statsEnd);
        } else {
          statsRow = db.db.prepare(`
            SELECT
              COALESCE(SUM("消耗"), 0) as cost,
              COALESCE(SUM("IAP回收"), 0) as iap,
              COALESCE(SUM("IAA回收"), 0) as iaa
            FROM ad_data
            WHERE "数据日期" = ?
          `).get(today);
        }

        if (statsRow) {
          stats.ad_cost_today = statsRow.cost;
          stats.ad_iap_today = statsRow.iap;
          stats.ad_iaa_today = statsRow.iaa;
          stats.ad_profit_today = statsRow.iap + statsRow.iaa - statsRow.cost;
          stats.ad_roi_today = statsRow.cost > 0
            ? ((statsRow.iap + statsRow.iaa) / statsRow.cost * 100)
            : 0;
        }

      } catch (e) {
        // ad_data table may not exist yet — that's fine
        console.warn('ad_data stats query failed:', e.message);
      }
    }

    // --- Trend data: accepts optional startDate/endDate, defaults to last 7 days ---
    const trendStart = req.query.startDate || null;
    const trendEnd = req.query.endDate || null;
    let trend = [];
    if (db.db && db.db.prepare) {
      try {
        if (trendStart && trendEnd) {
          trend = db.db.prepare(`
            SELECT "数据日期" as date,
              COALESCE(SUM("消耗"), 0) as cost,
              COALESCE(SUM("IAP回收"), 0) as iap,
              COALESCE(SUM("IAA回收"), 0) as iaa
            FROM ad_data
            WHERE "数据日期" >= ? AND "数据日期" <= ?
            GROUP BY "数据日期"
            ORDER BY "数据日期"
          `).all(trendStart, trendEnd);
        } else {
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
        }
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
