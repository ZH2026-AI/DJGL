const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const ALL_GROUPS = ['深圳一组', '深圳二组', '剪辑组'];

// --- Formula safe evaluator (shared with team.js, roi.js) ---
function safeEval(formula, vars) {
  const sanitized = formula.replace(/\b(cost|iap|iaa|grant)\b/g, (m) => `(${vars[m] ?? 0})`);
  if (!/^[\d\s+\-*/().]+$/.test(sanitized)) throw new Error('Invalid formula');
  return new Function(`return ${sanitized}`)();
}

// ===================== User CRUD =====================

router.get('/', authenticate, authorize('superadmin'), (req, res) => {
  try {
    const { page = 1, pageSize = 10, username, role } = req.query;
    let users = db.users.getAll();

    if (username) {
      users = users.filter(u => u.username && u.username.includes(username));
    }
    if (role) {
      users = users.filter(u => u.role === role);
    }

    const total = users.length;
    const start = (parseInt(page) - 1) * parseInt(pageSize);
    const list = users.slice(start, start + parseInt(pageSize)).map(u => ({
      id: u.id,
      username: u.username,
      nickname: u.nickname,
      role: u.role,
      status: u.status,
      user_groups: u.user_groups || [],
      visible_groups: u.visible_groups || [],
      created_at: u.created_at
    }));

    res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({ success: false, message: '获取用户列表失败' });
  }
});

router.get('/groups', authenticate, (req, res) => {
  res.json({ success: true, data: ALL_GROUPS });
});

// ===================== Operation Logs (must be before /:id routes) =====================

// POST /operation-logs — create operation log
router.post('/operation-logs', authenticate, (req, res) => {
  try {
    const { operation, detail, ip_address } = req.body;
    db.operationLogs.create({
      user_id: req.user.userId,
      username: req.user.username,
      operation,
      detail,
      ip_address
    });
    res.json({ success: true });
  } catch (error) {
    console.error('创建操作日志错误:', error);
    res.status(500).json({ success: false, message: '创建操作日志失败' });
  }
});

// GET /operation-logs — get operation logs (admin only)
router.get('/operation-logs', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const { limit = 100, userId, operationType } = req.query;
    const logs = db.operationLogs.get({
      limit: parseInt(limit),
      userId,
      operationType
    });
    res.json({ success: true, data: logs });
  } catch (error) {
    console.error('获取操作日志错误:', error);
    res.status(500).json({ success: false, message: '获取操作日志失败' });
  }
});

// DELETE /operation-logs — clear operation logs (admin only)
router.delete('/operation-logs', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const { days, operationType } = req.body;
    const deletedCount = db.operationLogs.clear({ days, operationType });
    res.json({ success: true, data: { deleted: deletedCount } });
  } catch (error) {
    console.error('清除操作日志错误:', error);
    res.status(500).json({ success: false, message: '清除操作日志失败' });
  }
});

// ===================== Single User CRUD =====================

router.get('/:id', authenticate, authorize('superadmin'), (req, res) => {
  try {
    const user = db.users.getById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        role: user.role,
        status: user.status,
        user_groups: user.user_groups || [],
        visible_groups: user.visible_groups || [],
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({ success: false, message: '获取用户信息失败' });
  }
});

router.post('/', authenticate, authorize('superadmin', 'admin'), [
  body('username').trim().notEmpty().withMessage('用户名不能为空'),
  body('password').isLength({ min: 6 }).withMessage('密码至少6位'),
  body('role').isIn(['admin', 'user']).withMessage('角色只能是admin或user')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const { username, password, role, nickname, user_groups } = req.body;

    const existingUser = db.users.getByUsername(username);
    if (existingUser) {
      return res.status(400).json({ success: false, message: '用户名已存在' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const newUser = db.users.create({
      username,
      password_hash: hashedPassword,
      nickname: nickname || username,
      role,
      status: 1,
      user_groups: Array.isArray(user_groups) ? user_groups : [],
      visible_groups: []
    });

    db.logs.create({
      user_id: req.user.userId,
      action: '创建用户',
      target_type: 'user',
      target_id: newUser.id
    });

    res.json({
      success: true,
      message: '用户创建成功',
      data: {
        id: newUser.id,
        username: newUser.username,
        nickname: newUser.nickname,
        role: newUser.role,
        user_groups: newUser.user_groups,
        created_at: newUser.created_at
      }
    });
  } catch (error) {
    console.error('创建用户错误:', error);
    res.status(500).json({ success: false, message: '创建用户失败' });
  }
});

router.put('/:id', authenticate, authorize('superadmin', 'admin'), [
  body('role').optional().isIn(['admin', 'user']).withMessage('角色只能是admin或user'),
  body('status').optional().isIn([0, 1]).withMessage('状态只能是0或1')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const updates = {};
    if (req.body.nickname) updates.nickname = req.body.nickname;
    if (req.body.role) updates.role = req.body.role;
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (Array.isArray(req.body.user_groups)) updates.user_groups = req.body.user_groups;
    if (Array.isArray(req.body.visible_groups)) updates.visible_groups = req.body.visible_groups;

    const updatedUser = db.users.update(req.params.id, updates);
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '更新用户',
      target_type: 'user',
      target_id: req.params.id
    });

    res.json({
      success: true,
      message: '用户更新成功',
      data: {
        id: updatedUser.id,
        username: updatedUser.username,
        nickname: updatedUser.nickname,
        role: updatedUser.role,
        status: updatedUser.status,
        user_groups: updatedUser.user_groups || [],
        visible_groups: updatedUser.visible_groups || [],
        created_at: updatedUser.created_at
      }
    });
  } catch (error) {
    console.error('更新用户错误:', error);
    res.status(500).json({ success: false, message: '更新用户失败' });
  }
});

router.put('/:id/role', authenticate, authorize('superadmin'), [
  body('role').isIn(['admin', 'user']).withMessage('角色只能是admin或user')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const user = db.users.getById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    if (user.role === 'superadmin') {
      return res.status(400).json({ success: false, message: '不能修改超级管理员角色' });
    }

    const updatedUser = db.users.update(req.params.id, { role: req.body.role });

    db.logs.create({
      user_id: req.user.userId,
      action: '修改用户角色',
      target_type: 'user',
      target_id: req.params.id
    });

    res.json({ success: true, message: '角色修改成功', data: updatedUser });
  } catch (error) {
    console.error('修改用户角色错误:', error);
    res.status(500).json({ success: false, message: '修改角色失败' });
  }
});

router.put('/:id/groups', authenticate, authorize('superadmin'), (req, res) => {
  try {
    const { user_groups, visible_groups } = req.body;
    const user = db.users.getById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    if (user.role === 'superadmin') {
      return res.status(400).json({ success: false, message: '不能修改超级管理员分组' });
    }

    const updates = {};
    if (Array.isArray(user_groups)) updates.user_groups = user_groups.filter(g => ALL_GROUPS.includes(g));
    if (Array.isArray(visible_groups)) updates.visible_groups = visible_groups.filter(g => ALL_GROUPS.includes(g));

    const updatedUser = db.users.update(req.params.id, updates);
    db.logs.create({
      user_id: req.user.userId,
      action: '修改用户分组',
      target_type: 'user',
      target_id: req.params.id
    });

    res.json({ success: true, message: '分组设置成功', data: { user_groups: updatedUser.user_groups || [], visible_groups: updatedUser.visible_groups || [] } });
  } catch (error) {
    console.error('修改用户分组错误:', error);
    res.status(500).json({ success: false, message: '修改分组失败' });
  }
});

// ===================== Formula Permission =====================

// POST /:id/formula-permission — update formula edit permission (admin only)
router.post('/:id/formula-permission', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const { can_edit } = req.body;
    const updatedUser = db.users.update(req.params.id, { can_edit_formula: !!can_edit });
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    res.json({ success: true, data: { can_edit_formula: updatedUser.can_edit_formula } });
  } catch (error) {
    console.error('更新公式权限错误:', error);
    res.status(500).json({ success: false, message: '更新公式权限失败' });
  }
});

// GET /:id/formulas — get user's formulas (admin only)
router.get('/:id/formulas', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const formulas = db.userFormulas.getByUserId(req.params.id);
    res.json({ success: true, data: formulas || null });
  } catch (error) {
    console.error('获取用户公式错误:', error);
    res.status(500).json({ success: false, message: '获取用户公式失败' });
  }
});

// ===================== Delete User =====================

router.delete('/:id', authenticate, authorize('superadmin'), (req, res) => {
  try {
    if (req.params.id === req.user.userId) {
      return res.status(400).json({ success: false, message: '不能删除自己' });
    }

    const target = db.users.getById(req.params.id);
    if (target?.role === 'superadmin') {
      return res.status(400).json({ success: false, message: '不能删除超级管理员' });
    }

    const success = db.users.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '删除用户',
      target_type: 'user',
      target_id: req.params.id
    });

    res.json({ success: true, message: '用户删除成功' });
  } catch (error) {
    console.error('删除用户错误:', error);
    res.status(500).json({ success: false, message: '删除用户失败' });
  }
});

module.exports = router;
