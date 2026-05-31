const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// multer 配置：内存存储，限制 20MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
      cb(null, true);
    } else {
      cb(new Error('仅支持 .xlsx、.xls、.csv 文件'));
    }
  }
});

// Excel 列名 → 数据库字段名映射
const COLUMN_MAP = {
  '数据日期': '数据日期',
  '日期': '数据日期',
  '账户名称': '账户名称',
  '账户': '账户名称',
  '名字': '名字',
  '投手': '名字',
  '产品名称': '产品名称',
  '产品': '产品名称',
  '代理商': '代理商',
  '类型': '类型',
  '消耗': '消耗',
  '花费': '消耗',
  'IAP回收': 'IAP回收',
  'IAP': 'IAP回收',
  'IAA回收': 'IAA回收',
  'IAA': 'IAA回收',
  '赠款消耗': '赠款消耗',
  '赠款': '赠款消耗'
};

// 必填字段
const REQUIRED_FIELDS = ['数据日期', '名字', '产品名称'];

/**
 * 标准化行数据：将 Excel 列名映射到数据库字段名，
 * 将数值字段转为数字，缺失字段填默认值。
 */
function normalizeRow(rawRow) {
  const row = {};
  // 映射列名
  for (const [key, val] of Object.entries(rawRow)) {
    const mapped = COLUMN_MAP[key.trim()];
    if (mapped) {
      row[mapped] = val;
    }
  }
  // 类型转换
  row['消耗'] = parseFloat(row['消耗']) || 0;
  row['IAP回收'] = parseFloat(row['IAP回收']) || 0;
  row['IAA回收'] = parseFloat(row['IAA回收']) || 0;
  row['赠款消耗'] = parseFloat(row['赠款消耗']) || 0;

  // 日期格式处理
  if (row['数据日期'] instanceof Date) {
    row['数据日期'] = row['数据日期'].toISOString().slice(0, 10);
  } else if (typeof row['数据日期'] === 'number') {
    // Excel 序列号日期
    const d = new Date((row['数据日期'] - 25569) * 86400 * 1000);
    row['数据日期'] = d.toISOString().slice(0, 10);
  }
  row['数据日期'] = String(row['数据日期'] || '').trim();

  // 默认值
  row['账户名称'] = String(row['账户名称'] || '').trim();
  row['名字'] = String(row['名字'] || '').trim();
  row['产品名称'] = String(row['产品名称'] || '').trim();
  row['代理商'] = String(row['代理商'] || '').trim();
  row['类型'] = String(row['类型'] || '').trim();

  return row;
}

/**
 * 验证行：检查必填字段是否非空。
 */
function validateRow(row, rowNum) {
  const missing = REQUIRED_FIELDS.filter(f => !row[f]);
  if (missing.length > 0) {
    return `第 ${rowNum} 行缺少必填字段: ${missing.join(', ')}`;
  }
  return null;
}

// ─────────────────────────────────────────────
// GET / — 分页查询广告数据
// ─────────────────────────────────────────────
router.get('/', authenticate, (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const pageSize = Math.min(500, Math.max(1, parseInt(req.query.pageSize) || 50));
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;
    const search = req.query.search || undefined;
    const sortField = req.query.sortField || undefined;
    const sortOrder = req.query.sortOrder || undefined;

    const personNames = db.userPermissions.getByUserId(req.user.userId);
    const result = db.adData.getPaginated({
      page,
      pageSize,
      startDate,
      endDate,
      search,
      sortField,
      sortOrder,
      personNames: personNames.length ? personNames : undefined
    });

    res.json({
      success: true,
      data: {
        list: result.list,
        total: result.total,
        page: result.page,
        pageSize: result.pageSize
      }
    });
  } catch (error) {
    console.error('查询广告数据错误:', error);
    res.status(500).json({ success: false, message: '查询广告数据失败' });
  }
});

// ─────────────────────────────────────────────
// GET /summary — 汇总统计
// ─────────────────────────────────────────────
router.get('/summary', authenticate, (req, res) => {
  try {
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;

    const personNames = db.userPermissions.getByUserId(req.user.userId);
    const summary = db.adData.getSummaryWithGrant({ startDate, endDate, personNames: personNames.length ? personNames : undefined });
    res.json({
      success: true,
      data: {
        total_rows: summary.total_rows,
        total_cost: summary.total_cost,
        total_iap: summary.total_iap,
        total_iaa: summary.total_iaa,
        total_grant: summary.total_grant
      }
    });
  } catch (error) {
    console.error('获取汇总统计错误:', error);
    res.status(500).json({ success: false, message: '获取汇总统计失败' });
  }
});

// ─────────────────────────────────────────────
// POST /upload — Excel 导入
// ─────────────────────────────────────────────
router.post('/upload', authenticate, authorize('superadmin', 'admin'), upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传文件' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return res.status(400).json({ success: false, message: '文件中没有工作表' });
    }

    const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
    if (rawRows.length === 0) {
      return res.status(400).json({ success: false, message: '工作表中没有数据' });
    }

    // 标准化 + 验证
    const rows = [];
    const errors = [];
    for (let i = 0; i < rawRows.length; i++) {
      const row = normalizeRow(rawRows[i]);
      const err = validateRow(row, i + 2); // Excel 行号从 2 开始（第 1 行是表头）
      if (err) {
        errors.push(err);
        continue;
      }
      rows.push(row);
    }

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: '没有有效数据行',
        data: { errors }
      });
    }

    const imported = db.adData.insertRows(rows);

    res.json({
      success: true,
      message: `成功导入 ${imported} 条数据`,
      data: {
        imported,
        errors: errors.length > 0 ? errors : undefined
      }
    });
  } catch (error) {
    console.error('导入广告数据错误:', error);
    res.status(500).json({ success: false, message: '导入广告数据失败: ' + error.message });
  }
});

// ─────────────────────────────────────────────
// GET /export — Excel 导出
// ─────────────────────────────────────────────
router.get('/export', authenticate, (req, res) => {
  try {
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;

    // 获取全部数据（不分页）
    const result = db.adData.getPaginated({
      page: 1,
      pageSize: 999999,
      startDate,
      endDate
    });

    const rows = result.list.map(row => ({
      '数据日期': row['数据日期'],
      '账户名称': row['账户名称'],
      '名字': row['名字'],
      '产品名称': row['产品名称'],
      '代理商': row['代理商'],
      '类型': row['类型'],
      '消耗': row['消耗'],
      'IAP回收': row['IAP回收'],
      'IAA回收': row['IAA回收'],
      '赠款消耗': row['赠款消耗'],
      '导入时间': row['导入时间']
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);

    // 设置列宽
    ws['!cols'] = [
      { wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 20 },
      { wch: 15 }, { wch: 10 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 12 }, { wch: 22 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, '广告数据');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `广告数据_${startDate || '全部'}_${endDate || ''}_${Date.now()}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.send(buffer);
  } catch (error) {
    console.error('导出广告数据错误:', error);
    res.status(500).json({ success: false, message: '导出广告数据失败' });
  }
});

// ─────────────────────────────────────────────
// GET /import-records — 导入记录列表
// ─────────────────────────────────────────────
router.get('/import-records', authenticate, (req, res) => {
  try {
    const records = db.adData.getImportRecords();
    res.json({
      success: true,
      data: records
    });
  } catch (error) {
    console.error('获取导入记录错误:', error);
    res.status(500).json({ success: false, message: '获取导入记录失败' });
  }
});

// ─────────────────────────────────────────────
// DELETE /import-records/:importTime — 删除某次导入批次
// ─────────────────────────────────────────────
router.delete('/import-records/:importTime', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const importTime = decodeURIComponent(req.params.importTime);
    const deleted = db.adData.deleteByImportTime(importTime);

    if (deleted === 0) {
      return res.status(404).json({
        success: false,
        message: '未找到该导入批次的数据'
      });
    }

    res.json({
      success: true,
      message: `已删除 ${deleted} 条导入数据`,
      data: { deleted }
    });
  } catch (error) {
    console.error('删除导入批次错误:', error);
    res.status(500).json({ success: false, message: '删除导入批次失败' });
  }
});

// GET /export-summary — 导出投手汇总Excel
router.get('/export-summary', authenticate, (req, res) => {
  try {
    const startDate = req.query.startDate || undefined;
    const endDate = req.query.endDate || undefined;
    const userId = req.user.userId;
    const personNames = db.userPermissions.getByUserId(userId);
    const formulas = (() => {
      const personal = db.userFormulas.getByUserId(userId);
      const global_ = db.userFormulas.getByUserId('0');
      return {
        roi_formula: (personal && personal.roi_formula) || (global_ && global_.roi_formula) || '(iap+iaa)/cost',
        profit_formula: (personal && personal.profit_formula) || (global_ && global_.profit_formula) || '(iap+iaa)-cost'
      };
    })();
    const ALLOWED_VARS = ['cost', 'iap', 'iaa', 'grant'];
    const FORMULA_SAFE_RE = /^[0-9a-zA-Z_.+\-*/() ]+$/;
    function safeEval(formula, values) {
      if (!formula) return null;
      let s = formula.trim();
      if (!FORMULA_SAFE_RE.test(s)) return null;
      for (const v of ALLOWED_VARS) {
        s = s.replace(new RegExp(`\\b${v}\\b`, 'g'), String(parseFloat(values[v]) || 0));
      }
      if (!/^[0-9+\-*/(). ]+$/.test(s)) return null;
      try { const r = new Function(`"use strict"; return (${s});`)(); return typeof r === 'number' && isFinite(r) ? Math.round(r * 10000) / 10000 : null; } catch { return null; }
    }
    const pitcherRows = db.adData.getAggregation({ groupBy: 'pitcher', startDate, endDate, personNames: personNames.length ? personNames : undefined });
    const XLSX = require('xlsx');
    const wb = XLSX.utils.book_new();
    const data = pitcherRows.map(r => {
      const vals = { cost: r.cost, iap: r.iap, iaa: r.iaa, grant: r.grant_cost };
      return { '投手': r.name, '消耗': r.cost, 'IAP回收': r.iap, 'IAA回收': r.iaa, '赠款消耗': r.grant_cost, 'ROI': safeEval(formulas.roi_formula, vals), '利润': safeEval(formulas.profit_formula, vals) };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, ws, '投手汇总');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `投手汇总_${startDate || '全部'}_${endDate || ''}_${Date.now()}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.send(buffer);
  } catch (error) {
    console.error('导出投手汇总错误:', error);
    res.status(500).json({ success: false, message: '导出投手汇总失败' });
  }
});

// POST /clear-all — 清除所有广告数据
router.post('/clear-all', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    db.adData.deleteAll();
    res.json({ success: true, message: '已清除所有广告数据' });
  } catch (error) {
    console.error('清除广告数据错误:', error);
    res.status(500).json({ success: false, message: '清除广告数据失败' });
  }
});

module.exports = router;
