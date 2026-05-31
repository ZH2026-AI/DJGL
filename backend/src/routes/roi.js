const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// ─────────────────────────────────────────────
// 安全公式求值器
// ─────────────────────────────────────────────

const ALLOWED_VARS = ['cost', 'iap', 'iaa', 'grant'];
const FORMULA_SAFE_RE = /^[0-9a-zA-Z_.+\-*/() ]+$/;

/**
 * 安全求值数学公式。
 * @param {string} formula
 * @param {object} values - { cost, iap, iaa, grant }
 * @returns {number|null}
 */
function safeEvaluate(formula, values) {
  if (!formula || typeof formula !== 'string') return null;
  const expr = formula.trim();
  if (!expr) return null;
  if (!FORMULA_SAFE_RE.test(expr)) return null;

  let sanitized = expr;
  for (const varName of ALLOWED_VARS) {
    const val = parseFloat(values[varName]) || 0;
    const regex = new RegExp(`\\b${varName}\\b`, 'g');
    sanitized = sanitized.replace(regex, String(val));
  }

  if (!/^[0-9+\-*/(). ]+$/.test(sanitized)) return null;

  try {
    const result = new Function(`"use strict"; return (${sanitized});`)();
    if (typeof result !== 'number' || !isFinite(result)) return null;
    return Math.round(result * 10000) / 10000;
  } catch {
    return null;
  }
}

/**
 * 验证公式是否合法（仅语法检查，不计算）。
 * @param {string} formula
 * @returns {{ valid: boolean, error?: string }}
 */
function validateFormula(formula) {
  if (!formula || typeof formula !== 'string') {
    return { valid: false, error: '公式不能为空' };
  }
  const expr = formula.trim();
  if (!expr) {
    return { valid: false, error: '公式不能为空' };
  }
  if (!FORMULA_SAFE_RE.test(expr)) {
    return { valid: false, error: '公式包含非法字符，仅允许数字、变量(cost/iap/iaa/grant)、运算符(+,-,*,/)、括号和小数点' };
  }

  // 替换变量为 0 后尝试解析，验证语法正确性
  let testExpr = expr;
  for (const varName of ALLOWED_VARS) {
    const regex = new RegExp(`\\b${varName}\\b`, 'g');
    testExpr = testExpr.replace(regex, '0');
  }

  if (!/^[0-9+\-*/(). ]+$/.test(testExpr)) {
    return { valid: false, error: '公式替换后仍包含非法内容' };
  }

  try {
    new Function(`"use strict"; return (${testExpr});`)();
    return { valid: true };
  } catch (e) {
    return { valid: false, error: '公式语法错误: ' + e.message };
  }
}

// ─────────────────────────────────────────────
// GET /formulas — 获取用户的公式（个人 + 全局）
// ─────────────────────────────────────────────
router.get('/formulas', authenticate, (req, res) => {
  try {
    const userId = req.user.userId;
    const personal = db.userFormulas.getByUserId(userId);
    const global_ = db.userFormulas.getByUserId('0');

    res.json({
      success: true,
      data: {
        user_formulas: {
          roi_formula: personal ? personal.roi_formula : null,
          profit_formula: personal ? personal.profit_formula : null,
          profit_mode: personal ? personal.profit_mode : null
        },
        global_formulas: {
          roi_formula: global_ ? global_.roi_formula : null,
          profit_formula: global_ ? global_.profit_formula : null,
          profit_mode: global_ ? global_.profit_mode : null
        }
      }
    });
  } catch (error) {
    console.error('获取公式错误:', error);
    res.status(500).json({ success: false, message: '获取公式失败' });
  }
});

// ─────────────────────────────────────────────
// POST /formulas — 保存公式
// ─────────────────────────────────────────────
router.post('/formulas', authenticate, [
  body('roi_formula').optional().isString().trim(),
  body('profit_formula').optional().isString().trim(),
  body('is_global').optional().isBoolean()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const { roi_formula, profit_formula, is_global, profit_mode } = req.body;
    const userId = req.user.userId;
    const userRole = req.user.role;

    // 确定目标 user_id
    let targetUserId = userId;
    if (is_global) {
      if (userRole !== 'superadmin' && userRole !== 'admin') {
        return res.status(403).json({
          success: false,
          message: '仅管理员可以设置全局公式'
        });
      }
      targetUserId = '0';
    }

    // 验证公式
    if (roi_formula !== undefined && roi_formula !== null) {
      const roiResult = validateFormula(roi_formula);
      if (!roiResult.valid) {
        return res.status(400).json({
          success: false,
          message: 'ROI 公式无效: ' + roiResult.error
        });
      }
    }

    if (profit_formula !== undefined && profit_formula !== null) {
      const profitResult = validateFormula(profit_formula);
      if (!profitResult.valid) {
        return res.status(400).json({
          success: false,
          message: '利润公式无效: ' + profitResult.error
        });
      }
    }

    // 获取已有公式，只更新传入的字段
    const existing = db.userFormulas.getByUserId(targetUserId);
    const roi = roi_formula !== undefined ? roi_formula : (existing ? existing.roi_formula : '(iap+iaa)/cost');
    const profit = profit_formula !== undefined ? profit_formula : (existing ? existing.profit_formula : '(iap+iaa)-cost');
    const mode = profit_mode !== undefined ? profit_mode : (existing ? existing.profit_mode : '');

    db.userFormulas.save(targetUserId, roi, profit, mode);

    // 记录操作日志
    try {
      db.operationLogs.create({
        user_id: userId,
        username: req.user.username || '',
        operation: is_global ? '更新全局公式' : '更新个人公式',
        detail: JSON.stringify({ roi_formula: roi, profit_formula: profit, target: targetUserId }),
        ip_address: req.ip || ''
      });
    } catch (_) { /* 日志不影响主流程 */ }

    res.json({
      success: true,
      message: is_global ? '全局公式已更新' : '个人公式已更新',
      data: {
        user_id: targetUserId,
        roi_formula: roi,
        profit_formula: profit,
        profit_mode: mode
      }
    });
  } catch (error) {
    console.error('保存公式错误:', error);
    res.status(500).json({ success: false, message: '保存公式失败' });
  }
});

// ─────────────────────────────────────────────
// POST /reset-to-global — 恢复为全局默认公式
// ─────────────────────────────────────────────
router.post('/reset-to-global', authenticate, (req, res) => {
  try {
    const userId = req.user.userId;
    const existing = db.userFormulas.getByUserId(userId);

    if (!existing) {
      return res.json({
        success: true,
        message: '当前已是全局默认公式，无需重置'
      });
    }

    db.userFormulas.delete(userId);

    // 记录操作日志
    try {
      db.operationLogs.create({
        user_id: userId,
        username: req.user.username || '',
        operation: '重置为全局公式',
        detail: `删除个人公式，恢复使用全局默认`,
        ip_address: req.ip || ''
      });
    } catch (_) { /* 日志不影响主流程 */ }

    // 返回全局公式信息
    const global_ = db.userFormulas.getByUserId('0');

    res.json({
      success: true,
      message: '已恢复为全局默认公式',
      data: {
        global_formulas: {
          roi_formula: global_ ? global_.roi_formula : '(iap+iaa)/cost',
          profit_formula: global_ ? global_.profit_formula : '(iap+iaa)-cost',
          profit_mode: global_ ? global_.profit_mode : ''
        }
      }
    });
  } catch (error) {
    console.error('重置公式错误:', error);
    res.status(500).json({ success: false, message: '重置公式失败' });
  }
});

// ─────────────────────────────────────────────
// POST /test-formula — 测试公式计算
// ─────────────────────────────────────────────
router.post('/test-formula', authenticate, [
  body('formula').isString().trim().notEmpty().withMessage('公式不能为空'),
  body('values').isObject().withMessage('值必须是对象'),
  body('values.cost').optional().isNumeric(),
  body('values.iap').optional().isNumeric(),
  body('values.iaa').optional().isNumeric(),
  body('values.grant').optional().isNumeric()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const { formula, values } = req.body;

    // 验证公式
    const validation = validateFormula(formula);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.error
      });
    }

    const result = safeEvaluate(formula, {
      cost: values.cost || 0,
      iap: values.iap || 0,
      iaa: values.iaa || 0,
      grant: values.grant || 0
    });

    res.json({
      success: true,
      data: {
        formula,
        values,
        result
      }
    });
  } catch (error) {
    console.error('测试公式错误:', error);
    res.status(500).json({ success: false, message: '测试公式失败' });
  }
});

module.exports = router;
