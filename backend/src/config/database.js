const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const config = require('./index');

const DB_PATH = path.join(__dirname, '../../data/system.db');
const db = new Database(DB_PATH, { nativeBindings: false });
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// 初始化默认管理员
const adminPassword = config.defaultAdminPassword || (config.isProduction ? undefined : 'Szqh112233');
const adminUser = db.prepare("SELECT id FROM users WHERE username = '深圳谦辉'").get();
if (!adminUser) {
  const hashedPassword = bcrypt.hashSync(adminPassword || require('crypto').randomBytes(8).toString('hex'), 10);
  db.prepare(`
    INSERT INTO users (id, username, password_hash, nickname, role, status, created_at)
    VALUES (?, ?, ?, ?, 'superadmin', 1, datetime('now'))
  `).run(uuidv4(), '深圳谦辉', hashedPassword, '超级管理员');
  console.log('[初始化] 已创建默认管理员: 深圳谦辉');
}

// 工具：JSON 序列化/反序列化
function toJson(val) {
  if (!val) return '{}';
  if (typeof val === 'string') return val;
  return JSON.stringify(val);
}
function parseJson(val, def = {}) {
  if (!val) return def;
  try { return typeof val === 'string' ? JSON.parse(val) : val; }
  catch { return def; }
}

// ============================================================
// Users
// ============================================================
const userOut = (u) => u ? {
  ...u,
  user_groups: parseJson(u.user_groups, []),
  visible_groups: parseJson(u.visible_groups, [])
} : null;

const usersModule = {
  getAll: () => db.prepare('SELECT * FROM users ORDER BY username').all().map(userOut),
  getById: (id) => userOut(db.prepare('SELECT * FROM users WHERE id = ?').get(id)),
  getByUsername: (username) => userOut(db.prepare('SELECT * FROM users WHERE username = ?').get(username)),
  create: (user) => {
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO users (id, username, password_hash, nickname, role, status, user_groups, visible_groups, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, user.username || '', user.password_hash || '', user.nickname || '',
           user.role || 'user', user.status ?? 1,
           toJson(user.user_groups || []), toJson(user.visible_groups || []), now);
    return usersModule.getById(id);
  },
  update: (id, updates) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!user) return null;
    const merged = { ...user, ...updates, updated_at: new Date().toISOString() };
    db.prepare(`
      UPDATE users SET username=?, password_hash=?, nickname=?, role=?, status=?,
        user_groups=?, visible_groups=?, can_edit_formula=?, updated_at=?
      WHERE id=?
    `).run(
      merged.username, merged.password_hash, merged.nickname, merged.role, merged.status,
      toJson(merged.user_groups || []), toJson(merged.visible_groups || []),
      merged.can_edit_formula ?? 0, merged.updated_at, id
    );
    return usersModule.getById(id);
  },
  delete: (id) => {
    const r = db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return r.changes > 0;
  },
  replaceAll: (items, { keepSuperAdmin = true } = {}) => {
    if (keepSuperAdmin) {
      db.prepare("DELETE FROM users WHERE role != 'superadmin'").run();
      for (const item of items) {
        if (item.role !== 'superadmin') usersModule.create(item);
      }
    } else {
      db.prepare('DELETE FROM users').run();
      for (const item of items) usersModule.create(item);
    }
    return db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  }
};

// ============================================================
// Dramas
// ============================================================
const dramaOut = (d) => d ? { ...d, custom_fields: parseJson(d.custom_fields, {}) } : null;

const dramasModule = {
  getAll: () => db.prepare('SELECT * FROM dramas ORDER BY created_at DESC').all().map(dramaOut),
  getById: (id) => dramaOut(db.prepare('SELECT * FROM dramas WHERE id = ?').get(id)),
  create: (drama) => {
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO dramas (id, name, description, copyright, copyright_full_name, drama_id, status,
        online_date, type, test_platform, category, online_time, quantity, editing,
        total_episodes, paid_episodes, custom_fields, created_by, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(id, drama.name || '', drama.description || '', drama.copyright || '', drama.copyright_full_name || '',
           drama.drama_id || '', drama.status || '待上线', drama.online_date || '', drama.type || '',
           drama.test_platform || '', drama.category || '', drama.online_time || '', drama.quantity ?? '',
           drama.editing || '', drama.total_episodes ?? '', drama.paid_episodes ?? '',
           toJson(drama.custom_fields || {}), drama.created_by || '', now);
    return dramasModule.getById(id);
  },
  update: (id, updates) => {
    const drama = db.prepare('SELECT * FROM dramas WHERE id = ?').get(id);
    if (!drama) return null;
    const merged = { ...drama, ...updates, updated_at: new Date().toISOString() };
    db.prepare(`
      UPDATE dramas SET name=?, description=?, copyright=?, copyright_full_name=?, drama_id=?,
        status=?, online_date=?, type=?, test_platform=?, category=?, online_time=?,
        quantity=?, editing=?, total_episodes=?, paid_episodes=?, custom_fields=?, updated_at=?
      WHERE id=?
    `).run(
      merged.name, merged.description, merged.copyright, merged.copyright_full_name, merged.drama_id,
      merged.status, merged.online_date, merged.type, merged.test_platform, merged.category,
      merged.online_time, merged.quantity, merged.editing, merged.total_episodes, merged.paid_episodes,
      toJson(merged.custom_fields || {}), merged.updated_at, id
    );
    return dramasModule.getById(id);
  },
  softDelete: (id) => {
    const now = new Date().toISOString();
    db.prepare('UPDATE dramas SET is_deleted=1, deleted_at=? WHERE id=?').run(now, id);
    return dramasModule.getById(id);
  },
  restore: (id) => {
    db.prepare("UPDATE dramas SET is_deleted=0, deleted_at=NULL WHERE id=?").run(id);
    return dramasModule.getById(id);
  },
  getDeleted: () => db.prepare("SELECT * FROM dramas WHERE is_deleted=1 ORDER BY deleted_at DESC").all().map(dramaOut),
  delete: (id) => {
    const now = new Date().toISOString();
    db.prepare('UPDATE dramas SET is_deleted=1, deleted_at=? WHERE id=?').run(now, id);
    db.prepare('DELETE FROM links WHERE drama_id=?').run(id);
    return true;
  },
  permanentDelete: (id) => {
    db.prepare('DELETE FROM links WHERE drama_id=?').run(id);
    const r = db.prepare('DELETE FROM dramas WHERE id=?').run(id);
    return r.changes > 0;
  },
  replaceAll: (items) => {
    db.prepare('DELETE FROM dramas').run();
    for (const item of items) dramasModule.create(item);
    return db.prepare('SELECT COUNT(*) as c FROM dramas').get().c;
  }
};

// ============================================================
// Links
// ============================================================
const linksModule = {
  getAll: () => db.prepare('SELECT * FROM links ORDER BY created_at DESC').all(),
  getByDramaId: (dramaId) => db.prepare('SELECT * FROM links WHERE drama_id = ? ORDER BY created_at').all(dramaId),
  getById: (id) => db.prepare('SELECT * FROM links WHERE id = ?').get(id),
  create: (link) => {
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO links (id, drama_id, link_name, url, online_date, copyright, type, test_platform, category, test_time, drama_name, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(id, link.drama_id || '', link.link_name || '', link.url || '', link.online_date || '',
           link.copyright || '', link.type || '', link.test_platform || '', link.category || '',
           link.test_time || '', link.drama_name || '', now);
    return linksModule.getById(id);
  },
  update: (id, updates) => {
    const link = db.prepare('SELECT * FROM links WHERE id = ?').get(id);
    if (!link) return null;
    const merged = { ...link, ...updates, updated_at: new Date().toISOString() };
    db.prepare(`
      UPDATE links SET drama_id=?, link_name=?, url=?, online_date=?, copyright=?, type=?,
        test_platform=?, category=?, test_time=?, drama_name=?, updated_at=?
      WHERE id=?
    `).run(
      merged.drama_id, merged.link_name, merged.url, merged.online_date, merged.copyright, merged.type,
      merged.test_platform, merged.category, merged.test_time, merged.drama_name, merged.updated_at, id
    );
    return linksModule.getById(id);
  },
  delete: (id) => {
    const r = db.prepare('DELETE FROM links WHERE id = ?').run(id);
    return r.changes > 0;
  },
  deleteByDramaId: (dramaId) => {
    db.prepare('DELETE FROM links WHERE drama_id = ?').run(dramaId);
  },
  replaceAll: (items) => {
    db.prepare('DELETE FROM links').run();
    for (const item of items) linksModule.create(item);
    return db.prepare('SELECT COUNT(*) as c FROM links').get().c;
  }
};

// ============================================================
// Logs
// ============================================================
const logsModule = {
  getAll: () => db.prepare('SELECT * FROM logs ORDER BY created_at DESC').all(),
  create: (log) => {
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO logs (id, user_id, action, target_type, target_id, ip_address, user_agent, created_at)
      VALUES (?,?,?,?,?,?,?,?)
    `).run(id, log.user_id || '', log.action || '', log.target_type || '', log.target_id || '',
           log.ip_address || '', log.user_agent || '', now);
    return { id, ...log, created_at: now };
  },
  clear: () => { db.prepare('DELETE FROM logs').run(); }
};

// ============================================================
// Copyrights
// ============================================================
const copyrightsModule = {
  getAll: () => db.prepare('SELECT * FROM copyrights ORDER BY name').all(),
  getById: (id) => db.prepare('SELECT * FROM copyrights WHERE id = ?').get(id),
  getByName: (name) => db.prepare('SELECT * FROM copyrights WHERE name = ?').get(name),
  create: (copyright) => {
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO copyrights (id, name, full_name, created_at)
      VALUES (?,?,?,?)
    `).run(id, copyright.name || '', copyright.full_name || '', now);
    return copyrightsModule.getById(id);
  },
  update: (id, updates) => {
    const cp = db.prepare('SELECT * FROM copyrights WHERE id = ?').get(id);
    if (!cp) return null;
    const merged = { ...cp, ...updates, updated_at: new Date().toISOString() };
    db.prepare(`
      UPDATE copyrights SET name=?, full_name=?, updated_at=? WHERE id=?
    `).run(merged.name, merged.full_name, merged.updated_at, id);
    return copyrightsModule.getById(id);
  },
  delete: (id) => {
    const r = db.prepare('DELETE FROM copyrights WHERE id = ?').run(id);
    return r.changes > 0;
  },
  replaceAll: (items) => {
    db.prepare('DELETE FROM copyrights').run();
    for (const item of items) copyrightsModule.create(item);
    return db.prepare('SELECT COUNT(*) as c FROM copyrights').get().c;
  }
};

// ============================================================
// Ad Data (广告数据)
// ============================================================
const adDataModule = {
  getPaginated: ({ page = 1, pageSize = 50, startDate, endDate, search, sortField, sortOrder, personNames } = {}) => {
    const conditions = [];
    const params = [];
    if (startDate) { conditions.push('"数据日期" >= ?'); params.push(startDate); }
    if (endDate) { conditions.push('"数据日期" <= ?'); params.push(endDate); }
    if (search) {
      conditions.push('("账户名称" LIKE ? OR "名字" LIKE ? OR "产品名称" LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (personNames && personNames.length) {
      conditions.push(`"名字" IN (${personNames.map(() => '?').join(',')})`);
      params.push(...personNames);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderCol = sortField || '"数据日期"';
    const orderDir = sortOrder === 'asc' ? 'ASC' : 'DESC';
    const total = db.prepare(`SELECT COUNT(*) as c FROM ad_data ${where}`).get(...params).c;
    const offset = (page - 1) * pageSize;
    const rows = db.prepare(`SELECT * FROM ad_data ${where} ORDER BY ${orderCol} ${orderDir} LIMIT ? OFFSET ?`).all(...params, pageSize, offset);
    return { list: rows, total, page, pageSize };
  },
  getSummary: ({ startDate, endDate } = {}) => {
    const conditions = [];
    const params = [];
    if (startDate) { conditions.push('"数据日期" >= ?'); params.push(startDate); }
    if (endDate) { conditions.push('"数据日期" <= ?'); params.push(endDate); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(`
      SELECT COUNT(*) as total_rows,
             COALESCE(SUM("消耗"), 0) as total_cost,
             COALESCE(SUM("IAP回收"), 0) as total_iap,
             COALESCE(SUM("IAA回收"), 0) as total_iaa
      FROM ad_data ${where}
    `).get(...params);
  },
  insertRows: (rows) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO ad_data ("数据日期","账户名称","名字","产品名称","代理商","类型","消耗","IAP回收","IAA回收","赠款消耗","导入时间")
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
    `);
    const now = new Date().toISOString();
    const insertMany = db.transaction((items) => {
      let count = 0;
      for (const r of items) {
        stmt.run(r['数据日期'] || '', r['账户名称'] || '', r['名字'] || '', r['产品名称'] || '',
          r['代理商'] || '', r['类型'] || '', r['消耗'] || 0, r['IAP回收'] || 0,
          r['IAA回收'] || 0, r['赠款消耗'] || 0, now);
        count++;
      }
      return count;
    });
    return insertMany(rows);
  },
  getAggregation: ({ groupBy, startDate, endDate, personNames } = {}) => {
    const conditions = [];
    const params = [];
    if (startDate) { conditions.push('"数据日期" >= ?'); params.push(startDate); }
    if (endDate) { conditions.push('"数据日期" <= ?'); params.push(endDate); }
    if (personNames && personNames.length) {
      conditions.push(`"名字" IN (${personNames.map(() => '?').join(',')})`);
      params.push(...personNames);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const groupCol = groupBy === 'agency' ? '"代理商"' : groupBy === 'type' ? '"类型"' : '"名字"';
    return db.prepare(`
      SELECT ${groupCol} as name,
             COALESCE(SUM("消耗"), 0) as cost,
             COALESCE(SUM("IAP回收"), 0) as iap,
             COALESCE(SUM("IAA回收"), 0) as iaa,
             COALESCE(SUM("赠款消耗"), 0) as grant_cost
      FROM ad_data ${where}
      GROUP BY ${groupCol}
      HAVING name IS NOT NULL AND name != ''
      ORDER BY cost DESC
    `).all(...params);
  },
  getProductSummary: ({ startDate, endDate, personNames } = {}) => {
    const conditions = [];
    const params = [];
    if (startDate) { conditions.push('"数据日期" >= ?'); params.push(startDate); }
    if (endDate) { conditions.push('"数据日期" <= ?'); params.push(endDate); }
    if (personNames && personNames.length) {
      conditions.push(`"名字" IN (${personNames.map(() => '?').join(',')})`);
      params.push(...personNames);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(`
      SELECT "产品名称" as product, "类型" as type, "名字" as pitcher,
             COALESCE(SUM("消耗"), 0) as cost,
             COALESCE(SUM("IAP回收"), 0) as iap,
             COALESCE(SUM("IAA回收"), 0) as iaa,
             COALESCE(SUM("赠款消耗"), 0) as grant_cost
      FROM ad_data ${where}
      GROUP BY "产品名称", "名字"
      HAVING product IS NOT NULL AND product != '' AND pitcher IS NOT NULL AND pitcher != ''
      ORDER BY "产品名称", cost DESC
    `).all(...params);
  },
  deleteAll: () => { db.prepare('DELETE FROM ad_data').run(); },
  getImportRecords: () => {
    return db.prepare(`
      SELECT "导入时间" as import_time, COUNT(*) as row_count,
             COALESCE(SUM("消耗"), 0) as total_cost
      FROM ad_data
      GROUP BY "导入时间"
      ORDER BY "导入时间" DESC
    `).all();
  },
  deleteByImportTime: (importTime) => {
    const r = db.prepare('DELETE FROM ad_data WHERE "导入时间" = ?').run(importTime);
    return r.changes;
  },
  getSummaryWithGrant: ({ startDate, endDate, personNames } = {}) => {
    const conditions = [];
    const params = [];
    if (startDate) { conditions.push('"数据日期" >= ?'); params.push(startDate); }
    if (endDate) { conditions.push('"数据日期" <= ?'); params.push(endDate); }
    if (personNames && personNames.length) {
      conditions.push(`"名字" IN (${personNames.map(() => '?').join(',')})`);
      params.push(...personNames);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(`
      SELECT COUNT(*) as total_rows,
             COALESCE(SUM("消耗"), 0) as total_cost,
             COALESCE(SUM("IAP回收"), 0) as total_iap,
             COALESCE(SUM("IAA回收"), 0) as total_iaa,
             COALESCE(SUM("赠款消耗"), 0) as total_grant
      FROM ad_data ${where}
    `).get(...params);
  }
};

// ============================================================
// User Formulas (ROI/利润公式)
// ============================================================
const userFormulasModule = {
  getByUserId: (userId) => {
    return db.prepare('SELECT * FROM user_formulas WHERE user_id = ?').get(userId) || null;
  },
  save: (userId, roiFormula, profitFormula, profitMode = '') => {
    db.prepare(`
      INSERT OR REPLACE INTO user_formulas (user_id, roi_formula, profit_formula, profit_mode)
      VALUES (?, ?, ?, ?)
    `).run(userId, roiFormula, profitFormula, profitMode);
  },
  delete: (userId) => {
    db.prepare('DELETE FROM user_formulas WHERE user_id = ?').run(userId);
  }
};

// ============================================================
// User Permissions (投手权限)
// ============================================================
const userPermissionsModule = {
  getByUserId: (userId) => {
    return db.prepare('SELECT person_name FROM user_permissions WHERE user_id = ?').all(userId).map(r => r.person_name);
  },
  setForUser: (userId, personNames) => {
    const insert = db.prepare('INSERT INTO user_permissions (user_id, person_name) VALUES (?, ?)');
    const updateMany = db.transaction((names) => {
      db.prepare('DELETE FROM user_permissions WHERE user_id = ?').run(userId);
      for (const name of names) insert.run(userId, name);
    });
    updateMany(personNames);
  }
};

// ============================================================
// Panel Data (面板核算)
// ============================================================
const panelDataModule = {
  getByUserId: (userId) => {
    return db.prepare('SELECT * FROM panel_data WHERE user_id = ? ORDER BY created_at DESC').all(userId);
  },
  save: (data) => {
    if (data.id) {
      db.prepare(`
        UPDATE panel_data SET drama_type=?, drama_name=?, total_episodes=?,
          start_pay_episode=?, price_per_episode=?, panel_name=?, panels=?, full_set_gear_id=?
        WHERE id=? AND user_id=?
      `).run(data.drama_type, data.drama_name, data.total_episodes,
        data.start_pay_episode, data.price_per_episode, data.panel_name,
        toJson(data.panels || []), data.full_set_gear_id, data.id, data.user_id);
      return data.id;
    }
    const id = db.prepare(`
      INSERT INTO panel_data (user_id, drama_type, drama_name, total_episodes,
        start_pay_episode, price_per_episode, panel_name, panels, full_set_gear_id, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,datetime('now'))
    `).run(data.user_id, data.drama_type, data.drama_name, data.total_episodes,
      data.start_pay_episode, data.price_per_episode, data.panel_name,
      toJson(data.panels || []), data.full_set_gear_id).lastInsertRowid;
    return id;
  },
  updateName: (id, userId, panelName) => {
    const r = db.prepare('UPDATE panel_data SET panel_name=? WHERE id=? AND user_id=?').run(panelName, id, userId);
    return r.changes > 0;
  },
  delete: (id, userId) => {
    if (userId) {
      const r = db.prepare('DELETE FROM panel_data WHERE id=? AND user_id=?').run(id, userId);
      return r.changes > 0;
    }
    db.prepare('DELETE FROM panel_data WHERE id=?').run(id);
    return true;
  }
};

// ============================================================
// Operation Logs (操作日志 - 数据分析系统)
// ============================================================
const operationLogsModule = {
  create: (log) => {
    db.prepare(`
      INSERT INTO operation_logs (user_id, username, operation, detail, ip_address, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(log.user_id || '', log.username || '', log.operation || '', log.detail || '', log.ip_address || '');
  },
  get: ({ limit = 100, userId, operationType } = {}) => {
    const conditions = [];
    const params = [];
    if (userId) { conditions.push('user_id = ?'); params.push(userId); }
    if (operationType) { conditions.push('operation = ?'); params.push(operationType); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(`SELECT * FROM operation_logs ${where} ORDER BY created_at DESC LIMIT ?`).all(...params, limit);
  },
  clear: ({ days, operationType } = {}) => {
    const conditions = [];
    const params = [];
    if (days) {
      conditions.push("created_at < datetime('now', ?)");
      params.push(`-${days} days`);
    }
    if (operationType) { conditions.push('operation = ?'); params.push(operationType); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const r = db.prepare(`DELETE FROM operation_logs ${where}`).run(...params);
    return r.changes;
  }
};

// ============================================================
// Exports
// ============================================================
module.exports = {
  db,
  users: usersModule,
  dramas: dramasModule,
  links: linksModule,
  logs: logsModule,
  copyrights: copyrightsModule,
  adData: adDataModule,
  userFormulas: userFormulasModule,
  userPermissions: userPermissionsModule,
  panelData: panelDataModule,
  operationLogs: operationLogsModule,
  reloadFromDisk: () => {},
  schedule: {
    getAll: () => [],
    getById: () => null,
    create: (item) => item,
    update: () => null,
    delete: () => false,
    replaceAll: () => 0
  }
};
