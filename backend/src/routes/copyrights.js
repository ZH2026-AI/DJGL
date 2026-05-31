const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// 获取所有版权方
router.get('/', authenticate, (req, res) => {
  try {
    const copyrights = db.copyrights.getAll();
    res.json({ success: true, data: copyrights });
  } catch (error) {
    console.error('获取版权方列表错误:', error);
    res.status(500).json({ success: false, message: '获取版权方列表失败' });
  }
});

// 根据名称获取版权全称（用于批量比对）
router.post('/match-full-names', authenticate, (req, res) => {
  try {
    const { names } = req.body;
    if (!Array.isArray(names)) {
      return res.status(400).json({ success: false, message: 'names 必须是数组' });
    }
    const copyrights = db.copyrights.getAll();
    const result = {};
    names.forEach(name => {
      const found = copyrights.find(c => c.name === name);
      result[name] = found ? (found.full_name || '') : '';
    });
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('匹配版权全称错误:', error);
    res.status(500).json({ success: false, message: '匹配版权全称失败' });
  }
});

// 创建版权方
router.post('/', authenticate, authorize('superadmin', 'admin'), [
  body('name').trim().notEmpty().withMessage('版权方名称不能为空')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }
    const { name, full_name } = req.body;
    const newCopyright = db.copyrights.create({
      name: name.trim(),
      full_name: (full_name || '').trim()
    });

    db.logs.create({
      user_id: req.user.userId,
      action: '创建版权方',
      target_type: 'copyright',
      target_id: newCopyright.id
    });

    res.json({ success: true, message: '版权方创建成功', data: newCopyright });
  } catch (error) {
    console.error('创建版权方错误:', error);
    res.status(500).json({ success: false, message: '创建版权方失败' });
  }
});

// 更新版权方
router.put('/:id', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const { name, full_name } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (full_name !== undefined) updates.full_name = full_name.trim();

    const updated = db.copyrights.update(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: '版权方不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '更新版权方',
      target_type: 'copyright',
      target_id: req.params.id
    });

    res.json({ success: true, message: '版权方更新成功', data: updated });
  } catch (error) {
    console.error('更新版权方错误:', error);
    res.status(500).json({ success: false, message: '更新版权方失败' });
  }
});

// 删除版权方
router.delete('/:id', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const success = db.copyrights.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: '版权方不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '删除版权方',
      target_type: 'copyright',
      target_id: req.params.id
    });

    res.json({ success: true, message: '版权方删除成功' });
  } catch (error) {
    console.error('删除版权方错误:', error);
    res.status(500).json({ success: false, message: '删除版权方失败' });
  }
});

module.exports = router;
