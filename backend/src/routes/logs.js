const express = require('express');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/export', authenticate, authorize('superadmin'), (req, res) => {
  try {
    const logs = db.logs.getAll();
    const json = JSON.stringify(logs, null, 2);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="logs_export_${Date.now()}.json"`);
    res.send(json);
  } catch (error) {
    console.error('导出日志错误:', error);
    res.status(500).json({ success: false, message: '导出日志失败' });
  }
});

router.get('/', authenticate, authorize('superadmin'), (req, res) => {
  try {
    const { page = 1, pageSize = 20, action } = req.query;
    let logs = db.logs.getAll();

    if (action) {
      logs = logs.filter(log => log.action && log.action.includes(action));
    }

    logs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const total = logs.length;
    const start = (parseInt(page) - 1) * parseInt(pageSize);
    const list = logs.slice(start, start + parseInt(pageSize)).map(log => {
      const user = log.user_id ? db.users.getById(log.user_id) : null;
      return { ...log, username: user ? user.username : '' };
    });

    res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('获取操作日志错误:', error);
    res.status(500).json({ success: false, message: '获取操作日志失败' });
  }
});

router.delete('/clear', authenticate, authorize('superadmin'), (req, res) => {
  try {
    db.logs.clear();
    res.json({ success: true, message: '操作日志已清空' });
  } catch (error) {
    console.error('清空操作日志错误:', error);
    res.status(500).json({ success: false, message: '清空操作日志失败' });
  }
});

module.exports = router;
