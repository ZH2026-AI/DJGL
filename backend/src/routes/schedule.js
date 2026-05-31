const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { extractPlayletId } = require('../utils/extractors');
const { filterByDateRange } = require('../utils/dateFilter');
const { getUserGroups, filterDramasByGroups } = require('../utils/userFilter');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  try {
    const { page = 1, pageSize = 20, search, copyright, type, category, dateStart, dateEnd } = req.query;
    const userGroups = getUserGroups(req);
    if (userGroups.length === 0) {
      return res.json({ success: true, data: { list: [], total: 0, page: 1, pageSize: parseInt(pageSize) } });
    }

    const allDramas = db.dramas.getAll();
    let filteredDramas = allDramas;

    if (search) {
      filteredDramas = filteredDramas.filter(d =>
        d.name && d.name.toLowerCase().includes(search.toLowerCase())
      );
    }
    if (copyright) {
      filteredDramas = filteredDramas.filter(d =>
        d.copyright && d.copyright.includes(copyright)
      );
    }
    if (type) {
      filteredDramas = filteredDramas.filter(d => d.type === type);
    }
    if (category) {
      filteredDramas = filteredDramas.filter(d => d.category === category);
    }
    filteredDramas = filterByDateRange(filteredDramas, 'online_date', dateStart, dateEnd);
    filteredDramas = filterDramasByGroups(filteredDramas, userGroups);

    const total = filteredDramas.length;
    const start = (parseInt(page) - 1) * parseInt(pageSize);
    const pagedDramas = filteredDramas.slice(start, start + parseInt(pageSize));

    const list = pagedDramas.map(d => {
      const links = db.links.getByDramaId(d.id);
      const gv = d.group_values || {};
      const allCopyrights = db.copyrights.getAll();
      const copyrightMap = {};
      allCopyrights.forEach(c => { copyrightMap[c.name] = c.full_name || ''; });
      const copyrightVal = d.copyright || '';

      const result = {
        id: d.id,
        drama_id: extractPlayletId(d, links),
        name: d.name,
        date: d.online_date || '',
        copyright: copyrightVal,
        copyright_full_name: copyrightMap[copyrightVal] || '',
        type: d.type || '',
        total_episodes: d.total_episodes || '',
        paid_episodes: d.paid_episodes || '',
        category: d.category || '',
        online_time: d.online_time || '',
        quantity: d.quantity || '',
        editing: d.editing || '',
        custom_fields: d.custom_fields || {},
        group_values: {},
        link_count: links.length,
        status: d.status || '待上线',
        created_at: d.created_at
      };
      userGroups.forEach(g => {
        const gdata = gv[g] || {};
        result.group_values[g] = {
          quantity: gdata.quantity ?? '',
          editing: gdata.editing ?? '',
          status: gdata.status ?? d.status ?? '待上线',
          custom_fields: gdata.custom_fields || {}
        };
      });
      return result;
    });

    res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('获取排期表错误:', error);
    res.status(500).json({ success: false, message: '获取排期表失败' });
  }
});

router.put('/:id', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const { date, copyright, copyright_full_name, type, total_episodes, paid_episodes, category, online_time, drama_id, quantity, editing, status, custom_fields, group_name } = req.body;

    const drama = db.dramas.getById(req.params.id);
    if (!drama) {
      return res.status(404).json({ success: false, message: '剧目不存在' });
    }

    if (group_name && ALL_GROUPS.includes(group_name)) {
      const gv = drama.group_values || {};
      gv[group_name] = {
        quantity: quantity !== undefined ? quantity : (gv[group_name]?.quantity ?? ''),
        editing: editing !== undefined ? editing : (gv[group_name]?.editing ?? ''),
        status: status !== undefined ? status : (gv[group_name]?.status ?? '待上线'),
        custom_fields: custom_fields !== undefined ? custom_fields : (gv[group_name]?.custom_fields || {})
      };
      const updatedDrama = db.dramas.update(req.params.id, { group_values: gv });
      db.logs.create({
        user_id: req.user.userId,
        action: `更新排期[${group_name}]`,
        target_type: 'schedule',
        target_id: req.params.id
      });
      return res.json({ success: true, message: '排期更新成功', data: updatedDrama });
    }

    const updates = {};
    if (date !== undefined) updates.online_date = date;
    if (copyright !== undefined) updates.copyright = copyright;
    if (req.body.copyright_full_name !== undefined) updates.copyright_full_name = req.body.copyright_full_name;
    if (type !== undefined) updates.type = type;
    if (total_episodes !== undefined) updates.total_episodes = total_episodes;
    if (paid_episodes !== undefined) updates.paid_episodes = paid_episodes;
    if (category !== undefined) updates.category = category;
    if (online_time !== undefined) updates.online_time = online_time;
    if (drama_id !== undefined) updates.drama_id = drama_id;
    if (quantity !== undefined) updates.quantity = quantity;
    if (editing !== undefined) updates.editing = editing;
    if (status !== undefined) updates.status = status;
    if (custom_fields !== undefined) updates.custom_fields = custom_fields;

    const updatedDrama = db.dramas.update(req.params.id, updates);
    if (!updatedDrama) {
      return res.status(404).json({ success: false, message: '剧目不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '更新排期',
      target_type: 'schedule',
      target_id: req.params.id
    });

    res.json({
      success: true,
      message: '排期更新成功',
      data: updatedDrama
    });
  } catch (error) {
    console.error('更新排期错误:', error);
    res.status(500).json({ success: false, message: '更新排期失败' });
  }
});

module.exports = router;
