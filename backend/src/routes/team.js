const express = require('express');
const XLSX = require('xlsx');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ─────────────────────────────────────────────
// 安全公式求值器
// ─────────────────────────────────────────────

// 允许的变量名
const ALLOWED_VARS = ['cost', 'iap', 'iaa', 'grant'];

// 公式白名单正则：仅允许数字、变量、运算符(+,-,*,/)、括号、小数点、空格
const FORMULA_SAFE_RE = /^[0-9a-zA-Z_.+\-*/() ]+$/;

/**
 * 安全求值数学公式。
 * @param {string} formula - 例如 "(iap+iaa)/cost"
 * @param {object} values  - { cost, iap, iaa, grant }
 * @returns {number|null}  计算结果，除零或异常返回 null
 */
function safeEvaluate(formula, values) {
  if (!formula || typeof formula !== 'string') return null;

  // 去空格
  const expr = formula.trim();
  if (!expr) return null;

  // 1. 白名单校验：只允许安全字符
  if (!FORMULA_SAFE_RE.test(expr)) {
    return null;
  }

  // 2. 构建变量替换：将变量名替换为实际数值
  let sanitized = expr;
  for (const varName of ALLOWED_VARS) {
    const val = parseFloat(values[varName]) || 0;
    // 使用单词边界替换，避免 "grant" 匹配到 "grant_cost" 之类
    const regex = new RegExp(`\\b${varName}\\b`, 'g');
    sanitized = sanitized.replace(regex, String(val));
  }

  // 3. 替换后再次校验，确保只剩数字、运算符、括号、小数点
  if (!/^[0-9+\-*/(). ]+$/.test(sanitized)) {
    return null;
  }

  // 4. 使用 Function 求值（已完全消毒）
  try {
    const result = new Function(`"use strict"; return (${sanitized});`)();
    if (typeof result !== 'number' || !isFinite(result)) return null;
    return Math.round(result * 10000) / 10000; // 保留 4 位小数
  } catch {
    return null;
  }
}

/**
 * 获取用户公式（个人优先，无则用全局默认）。
 */
function getUserFormulas(userId) {
  const personal = db.userFormulas.getByUserId(userId);
  const global_ = db.userFormulas.getByUserId('0');

  return {
    roi_formula: (personal && personal.roi_formula) || (global_ && global_.roi_formula) || '(iap+iaa)/cost',
    profit_formula: (personal && personal.profit_formula) || (global_ && global_.profit_formula) || '(iap+iaa)-cost'
  };
}

/**
 * 为聚合行计算 ROI 和利润。
 */
function enrichRow(row, formulas) {
  const values = {
    cost: row.cost || 0,
    iap: row.iap || 0,
    iaa: row.iaa || 0,
    grant: row.grant_cost || 0
  };
  return {
    ...row,
    roi: safeEvaluate(formulas.roi_formula, values),
    profit: safeEvaluate(formulas.profit_formula, values)
  };
}

// ─────────────────────────────────────────────
// GET / — 团队数据（投手/代理商/类型聚合）
// ─────────────────────────────────────────────
router.get('/', authenticate, (req, res) => {
  try {
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;
    const userId = req.user.userId;

    const formulas = getUserFormulas(userId);

    // 三个维度的聚合数据
    const personNames = db.userPermissions.getByUserId(userId);
    const pn = personNames.length ? personNames : undefined;
    const pitcherRows = db.adData.getAggregation({ groupBy: 'pitcher', startDate, endDate, personNames: pn });
    const agencyRows = db.adData.getAggregation({ groupBy: 'agency', startDate, endDate, personNames: pn });
    const typeRows = db.adData.getAggregation({ groupBy: 'type', startDate, endDate, personNames: pn });

    const pitchers = pitcherRows.map(r => enrichRow(r, formulas));
    const agency = agencyRows.map(r => enrichRow(r, formulas));
    const type = typeRows.map(r => enrichRow(r, formulas));

    res.json({
      success: true,
      data: { pitchers, agency, type }
    });
  } catch (error) {
    console.error('获取团队数据错误:', error);
    res.status(500).json({ success: false, message: '获取团队数据失败' });
  }
});

// ─────────────────────────────────────────────
// GET /export — 团队数据 Excel 导出
// ─────────────────────────────────────────────
router.get('/export', authenticate, (req, res) => {
  try {
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;
    const userId = req.user.userId;

    const formulas = getUserFormulas(userId);

    const personNames = db.userPermissions.getByUserId(userId);
    const pn = personNames.length ? personNames : undefined;
    const pitcherRows = db.adData.getAggregation({ groupBy: 'pitcher', startDate, endDate, personNames: pn });
    const agencyRows = db.adData.getAggregation({ groupBy: 'agency', startDate, endDate, personNames: pn });
    const typeRows = db.adData.getAggregation({ groupBy: 'type', startDate, endDate, personNames: pn });

    const wb = XLSX.utils.book_new();

    // 投手 sheet
    const pitcherData = pitcherRows.map(r => {
      const enriched = enrichRow(r, formulas);
      return {
        '投手': enriched.name,
        '消耗': enriched.cost,
        'IAP回收': enriched.iap,
        'IAA回收': enriched.iaa,
        '赠款消耗': enriched.grant_cost,
        'ROI': enriched.roi,
        '利润': enriched.profit
      };
    });
    const ws1 = XLSX.utils.json_to_sheet(pitcherData);
    ws1['!cols'] = [
      { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 12 }, { wch: 12 }
    ];
    XLSX.utils.book_append_sheet(wb, ws1, '投手数据');

    // 代理商 sheet
    const agencyData = agencyRows.map(r => {
      const enriched = enrichRow(r, formulas);
      return {
        '代理商': enriched.name,
        '消耗': enriched.cost,
        'IAP回收': enriched.iap,
        'IAA回收': enriched.iaa,
        '赠款消耗': enriched.grant_cost,
        'ROI': enriched.roi,
        '利润': enriched.profit
      };
    });
    const ws2 = XLSX.utils.json_to_sheet(agencyData);
    ws2['!cols'] = [
      { wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 12 }, { wch: 12 }
    ];
    XLSX.utils.book_append_sheet(wb, ws2, '代理商数据');

    // 类型 sheet
    const typeData = typeRows.map(r => {
      const enriched = enrichRow(r, formulas);
      return {
        '类型': enriched.name,
        '消耗': enriched.cost,
        'IAP回收': enriched.iap,
        'IAA回收': enriched.iaa,
        '赠款消耗': enriched.grant_cost,
        'ROI': enriched.roi,
        '利润': enriched.profit
      };
    });
    const ws3 = XLSX.utils.json_to_sheet(typeData);
    ws3['!cols'] = [
      { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 12 }, { wch: 12 }
    ];
    XLSX.utils.book_append_sheet(wb, ws3, '类型数据');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `团队数据_${startDate || '全部'}_${endDate || ''}_${Date.now()}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.send(buffer);
  } catch (error) {
    console.error('导出团队数据错误:', error);
    res.status(500).json({ success: false, message: '导出团队数据失败' });
  }
});

// POST /clear-cache — 清除团队缓存
router.post('/clear-cache', authenticate, (req, res) => {
  res.json({ success: true, message: '缓存已清除' });
});

module.exports = router;
