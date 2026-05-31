const express = require('express');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

function buildExportData() {
  const users = db.users.getAll().map(({ password_hash, ...rest }) => rest);
  return {
    users,
    dramas: db.dramas.getAll(),
    links: db.links.getAll(),
    schedule: db.schedule.getAll(),
    copyrights: db.copyrights.getAll(),
    exportedAt: new Date().toISOString()
  };
}

function sendJsonExport(res, data) {
  const json = JSON.stringify(data, null, 2);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="qianhui_export_${Date.now()}.json"`);
  res.send(json);
}

router.get('/export', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    res.json({ success: true, message: '数据导出成功', data: buildExportData() });
  } catch (error) {
    console.error('导出数据错误:', error);
    res.status(500).json({ success: false, message: '导出数据失败' });
  }
});

router.get('/json', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    sendJsonExport(res, buildExportData());
  } catch (error) {
    console.error('导出 JSON 错误:', error);
    res.status(500).json({ success: false, message: '导出数据失败' });
  }
});

function importCollection(items, mode, handlers) {
  let imported = 0;
  if (!Array.isArray(items)) return imported;

  if (mode === 'replace') {
    return handlers.replaceAll(items);
  }

  items.forEach(item => {
    if (handlers.exists(item)) return;
    handlers.create(item);
    imported += 1;
  });
  return imported;
}

router.post('/import', authenticate, authorize('superadmin'), (req, res) => {
  try {
    const payload = req.body.data || req.body;
    const mode = req.body.mode === 'replace' ? 'replace' : 'create';

    const imported_dramas = importCollection(payload.dramas, mode, {
      exists: (d) => db.dramas.getById(d.id),
      create: (d) => db.dramas.create(d),
      replaceAll: (items) => db.dramas.replaceAll(items)
    });

    const imported_links = importCollection(payload.links, mode, {
      exists: (l) => db.links.getById(l.id),
      create: (l) => db.links.create(l),
      replaceAll: (items) => db.links.replaceAll(items)
    });

    const imported_schedule = importCollection(payload.schedule, mode, {
      exists: (s) => db.schedule.getById(s.id),
      create: (s) => db.schedule.create(s),
      replaceAll: (items) => db.schedule.replaceAll(items)
    });

    let imported_users = 0;
    if (Array.isArray(payload.users)) {
      if (mode === 'replace') {
        imported_users = db.users.replaceAll(
          payload.users.filter(u => u.username && u.password_hash),
          { keepSuperAdmin: true }
        );
      } else {
        payload.users.forEach(user => {
          if (!user.username || db.users.getByUsername(user.username)) return;
          db.users.create(user);
          imported_users += 1;
        });
      }
    }

    if (Array.isArray(payload.copyrights)) {
      importCollection(payload.copyrights, mode, {
        exists: (c) => db.copyrights.getById(c.id),
        create: (c) => db.copyrights.create(c),
        replaceAll: (items) => db.copyrights.replaceAll(items)
      });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '数据导入',
      target_type: 'system',
      details: JSON.stringify({ mode, imported_dramas, imported_links, imported_schedule, imported_users })
    });

    res.json({
      success: true,
      message: '数据导入成功',
      data: {
        imported_dramas,
        imported_links,
        imported_schedule,
        imported_users
      }
    });
  } catch (error) {
    console.error('导入数据错误:', error);
    res.status(500).json({ success: false, message: '导入数据失败' });
  }
});

module.exports = router;
