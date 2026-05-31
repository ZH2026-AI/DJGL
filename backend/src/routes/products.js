const express = require('express');
const XLSX = require('xlsx');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ─────────────────────────────────────────────
// 安全公式求值器（与 team.js 相同逻辑）
// ─────────────────────────────────────────────

const ALLOWED_VARS = ['cost', 'iap', 'iaa', 'grant'];
const FORMULA_SAFE_RE = /^[0-9a-zA-Z_.+\-*/() ]+$/;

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

function getUserFormulas(userId) {
  const personal = db.userFormulas.getByUserId(userId);
  const global_ = db.userFormulas.getByUserId('0');
  return {
    roi_formula: (personal && personal.roi_formula) || (global_ && global_.roi_formula) || '(iap+iaa)/cost',
    profit_formula: (personal && personal.profit_formula) || (global_ && global_.profit_formula) || '(iap+iaa)-cost'
  };
}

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

/**
 * 将 getProductSummary 的平铺结果按产品分组，
 * 每个产品包含 pitchers 数组和汇总行。
 */
function groupByProduct(rows, formulas) {
  const productMap = {};

  for (const row of rows) {
    const key = row.product || '未知产品';
    if (!productMap[key]) {
      productMap[key] = {
        product: row.product,
        type: row.type || '',
        pitchers: [],
        total_cost: 0,
        total_iap: 0,
        total_iaa: 0,
        total_grant: 0
      };
    }

    const enriched = enrichRow(row, formulas);
    productMap[key].pitchers.push({
      name: row.pitcher,
      cost: row.cost || 0,
      iap: row.iap || 0,
      iaa: row.iaa || 0,
      grant_cost: row.grant_cost || 0,
      roi: enriched.roi,
      profit: enriched.profit
    });

    productMap[key].total_cost += row.cost || 0;
    productMap[key].total_iap += row.iap || 0;
    productMap[key].total_iaa += row.iaa || 0;
    productMap[key].total_grant += row.grant_cost || 0;

    // 用第一行的 type
    if (!productMap[key].type && row.type) {
      productMap[key].type = row.type;
    }
  }

  // 计算产品级别的 ROI/利润
  const products = Object.values(productMap);
  for (const p of products) {
    const values = {
      cost: p.total_cost,
      iap: p.total_iap,
      iaa: p.total_iaa,
      grant: p.total_grant
    };
    p.total_roi = safeEvaluate(formulas.roi_formula, values);
    p.total_profit = safeEvaluate(formulas.profit_formula, values);

    // 按消耗降序排列投手
    p.pitchers.sort((a, b) => (b.cost || 0) - (a.cost || 0));
  }

  // 按总消耗降序排列产品
  products.sort((a, b) => (b.total_cost || 0) - (a.total_cost || 0));

  return products;
}

// ─────────────────────────────────────────────
// GET / — 产品投手汇总
// ─────────────────────────────────────────────
router.get('/', authenticate, (req, res) => {
  try {
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;
    const userId = req.user.userId;

    const formulas = getUserFormulas(userId);
    const personNames = db.userPermissions.getByUserId(userId);
    const rows = db.adData.getProductSummary({ startDate, endDate, personNames: personNames.length ? personNames : undefined });
    const products = groupByProduct(rows, formulas);

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('获取产品数据错误:', error);
    res.status(500).json({ success: false, message: '获取产品数据失败' });
  }
});

// ─────────────────────────────────────────────
// GET /export — 产品数据 Excel 导出（每个产品一个 sheet）
// ─────────────────────────────────────────────
router.get('/export', authenticate, (req, res) => {
  try {
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;
    const userId = req.user.userId;

    const formulas = getUserFormulas(userId);
    const personNames = db.userPermissions.getByUserId(userId);
    const rows = db.adData.getProductSummary({ startDate, endDate, personNames: personNames.length ? personNames : undefined });
    const products = groupByProduct(rows, formulas);

    const wb = XLSX.utils.book_new();

    // 汇总 sheet
    const summaryData = products.map(p => ({
      '产品名称': p.product,
      '类型': p.type,
      '总消耗': p.total_cost,
      '总IAP回收': p.total_iap,
      '总IAA回收': p.total_iaa,
      '总赠款消耗': p.total_grant,
      'ROI': p.total_roi,
      '利润': p.total_profit,
      '投手数': p.pitchers.length
    }));
    const summaryWs = XLSX.utils.json_to_sheet(summaryData);
    summaryWs['!cols'] = [
      { wch: 20 }, { wch: 10 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 8 }
    ];
    XLSX.utils.book_append_sheet(wb, summaryWs, '产品汇总');

    // 每个产品一个 sheet
    for (const p of products) {
      const sheetData = p.pitchers.map(pt => ({
        '投手': pt.name,
        '消耗': pt.cost,
        'IAP回收': pt.iap,
        'IAA回收': pt.iaa,
        '赠款消耗': pt.grant_cost,
        'ROI': pt.roi,
        '利润': pt.profit
      }));

      // 添加汇总行
      sheetData.push({
        '投手': '【合计】',
        '消耗': p.total_cost,
        'IAP回收': p.total_iap,
        'IAA回收': p.total_iaa,
        '赠款消耗': p.total_grant,
        'ROI': p.total_roi,
        '利润': p.total_profit
      });

      const ws = XLSX.utils.json_to_sheet(sheetData);
      ws['!cols'] = [
        { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
        { wch: 12 }, { wch: 12 }, { wch: 12 }
      ];

      // Sheet 名最长 31 字符（Excel 限制），且不能包含 : \ / ? * [ ]
      let sheetName = (p.product || '未知产品').replace(/[:\\/?*\[\]]/g, '_');
      if (sheetName.length > 31) sheetName = sheetName.substring(0, 31);

      // 防止重名
      let finalName = sheetName;
      let counter = 1;
      while (wb.SheetNames.includes(finalName)) {
        const suffix = `_${counter}`;
        finalName = sheetName.substring(0, 31 - suffix.length) + suffix;
        counter++;
      }

      XLSX.utils.book_append_sheet(wb, ws, finalName);
    }

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `产品数据_${startDate || '全部'}_${endDate || ''}_${Date.now()}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.send(buffer);
  } catch (error) {
    console.error('导出产品数据错误:', error);
    res.status(500).json({ success: false, message: '导出产品数据失败' });
  }
});

module.exports = router;
