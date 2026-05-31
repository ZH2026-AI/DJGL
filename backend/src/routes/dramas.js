const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { extractPlayletId } = require('../utils/extractors');
const { filterByDateRange } = require('../utils/dateFilter');
const { filterDramasByGroups, getUserGroups } = require('../utils/userFilter');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  try {
    const { page = 1, pageSize = 10, name, status, copyright, dateStart, dateEnd } = req.query;
    let dramas = db.dramas.getAll().filter(d => !d.is_deleted);
    
    if (name) {
      dramas = dramas.filter(d => d.name && d.name.includes(name));
    }
    if (status !== undefined && status !== '') {
      dramas = dramas.filter(d => d.status === status);
    }
    if (copyright) {
      dramas = dramas.filter(d => d.copyright && d.copyright.includes(copyright));
    }
    dramas = filterByDateRange(dramas, 'online_date', dateStart, dateEnd);
    dramas = filterDramasByGroups(dramas, getUserGroups(req));
    
    const total = dramas.length;
    const start = (parseInt(page) - 1) * parseInt(pageSize);
    const pagedDramas = dramas.slice(start, start + parseInt(pageSize));
    
    const allCopyrights = db.copyrights.getAll();
    const copyrightMap = {};
    allCopyrights.forEach(c => { copyrightMap[c.name] = c.full_name || ''; });

    const list = pagedDramas.map(d => {
      const links = db.links.getByDramaId(d.id);
      const creator = db.users.getById(d.created_by);
      const copyrightVal = d.copyright || '';

      return {
        id: d.id,
        name: d.name,
        drama_id: extractPlayletId(d, links),
        description: d.description,
        status: d.status || '待上线',
        copyright: copyrightVal,
        copyright_full_name: copyrightMap[copyrightVal] || '',
        online_date: d.online_date || '',
        type: d.type || '',
        category: d.category || '',
        online_time: d.online_time || '',
        total_episodes: d.total_episodes || '',
        paid_episodes: d.paid_episodes || '',
        quantity: d.quantity || '',
        editing: d.editing || '',
        custom_fields: d.custom_fields || {},
        creator_name: creator ? creator.nickname || creator.username : '',
        created_at: d.created_at,
        updated_at: d.updated_at
      };
    });
    
    res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('获取剧目列表错误:', error);
    res.status(500).json({ success: false, message: '获取剧目列表失败' });
  }
});

router.get('/:id', authenticate, (req, res) => {
  try {
    const drama = db.dramas.getById(req.params.id);
    if (!drama) {
      return res.status(404).json({ success: false, message: '剧目不存在' });
    }
    const links = db.links.getByDramaId(req.params.id).map(l => ({
      id: l.id,
      link_name: l.link_name,
      url: l.url,
      created_at: l.created_at,
      updated_at: l.updated_at
    }));
    const allCopyrights = db.copyrights.getAll();
    const copyrightMap = {};
    allCopyrights.forEach(c => { copyrightMap[c.name] = c.full_name || ''; });
    const copyrightVal = drama.copyright || '';

    res.json({
      success: true,
      data: {
        ...drama,
        drama_id: extractPlayletId(drama, links),
        copyright: copyrightVal,
        copyright_full_name: copyrightMap[copyrightVal] || '',
        online_date: drama.online_date || '',
        type: drama.type || '',
        category: drama.category || '',
        online_time: drama.online_time || '',
        total_episodes: drama.total_episodes || '',
        paid_episodes: drama.paid_episodes || '',
        links
      }
    });
  } catch (error) {
    console.error('获取剧目详情错误:', error);
    res.status(500).json({ success: false, message: '获取剧目详情失败' });
  }
});

router.post('/', authenticate, authorize('superadmin', 'admin'), [
  body('name').trim().notEmpty().withMessage('剧名不能为空')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const { name, description, copyright, copyright_full_name, drama_id, status, online_date, type, category, online_time, quantity, editing, total_episodes, paid_episodes, custom_fields } = req.body;
    const newDrama = db.dramas.create({
      name,
      description: description || '',
      copyright: copyright || '',
      copyright_full_name: copyright_full_name || '',
      drama_id: drama_id || '',
      status: status || '待上线',
      online_date: online_date || '',
      type: type || '',
      category: category || '',
      online_time: online_time || '',
      quantity: quantity || '',
      editing: editing || '',
      total_episodes: total_episodes || '',
      paid_episodes: paid_episodes || '',
      custom_fields: custom_fields || {},
      created_by: req.user.userId
    });

    db.logs.create({
      user_id: req.user.userId,
      action: '创建剧目',
      target_type: 'drama',
      target_id: newDrama.id
    });

    res.json({
      success: true,
      message: '剧目创建成功',
      data: newDrama
    });
  } catch (error) {
    console.error('创建剧目错误:', error);
    res.status(500).json({ success: false, message: '创建剧目失败' });
  }
});

router.put('/:id', authenticate, authorize('superadmin', 'admin'), [
  body('name').optional().trim().notEmpty().withMessage('剧名不能为空')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.copyright !== undefined) updates.copyright = req.body.copyright;
    if (req.body.copyright_full_name !== undefined) updates.copyright_full_name = req.body.copyright_full_name;
    if (req.body.drama_id !== undefined) updates.drama_id = req.body.drama_id;
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (req.body.online_date !== undefined) updates.online_date = req.body.online_date;
    if (req.body.type !== undefined) updates.type = req.body.type;
    if (req.body.category !== undefined) updates.category = req.body.category;
    if (req.body.online_time !== undefined) updates.online_time = req.body.online_time;
    if (req.body.quantity !== undefined) updates.quantity = req.body.quantity;
    if (req.body.editing !== undefined) updates.editing = req.body.editing;
    if (req.body.total_episodes !== undefined) updates.total_episodes = req.body.total_episodes;
    if (req.body.paid_episodes !== undefined) updates.paid_episodes = req.body.paid_episodes;
    if (req.body.custom_fields !== undefined) updates.custom_fields = req.body.custom_fields;

    const updatedDrama = db.dramas.update(req.params.id, updates);
    if (!updatedDrama) {
      return res.status(404).json({ success: false, message: '剧目不存在' });
    }

    if (req.body.links && Array.isArray(req.body.links)) {
      const existingLinks = db.links.getByDramaId(req.params.id);
      existingLinks.forEach(l => db.links.delete(l.id));
      
      req.body.links.forEach(link => {
        if (link.url) {
          db.links.create({
            drama_id: req.params.id,
            link_name: link.link_name || '',
            url: link.url,
            online_date: req.body.online_date || '',
            copyright: req.body.copyright || '',
            type: req.body.type || '',
            category: req.body.category || '',
            test_time: req.body.online_time || ''
          });
        }
      });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '更新剧目',
      target_type: 'drama',
      target_id: req.params.id
    });

    res.json({
      success: true,
      message: '剧目更新成功',
      data: updatedDrama
    });
  } catch (error) {
    console.error('更新剧目错误:', error);
    res.status(500).json({ success: false, message: '更新剧目失败' });
  }
});

router.delete('/:id', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const success = db.dramas.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: '剧目不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '删除剧目',
      target_type: 'drama',
      target_id: req.params.id
    });

    res.json({ success: true, message: '剧目删除成功' });
  } catch (error) {
    console.error('删除剧目错误:', error);
    res.status(500).json({ success: false, message: '删除剧目失败' });
  }
});

router.get('/recycle-bin', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const deleted = db.dramas.getDeleted();
    res.json({ success: true, data: deleted });
  } catch (error) {
    console.error('获取回收站错误:', error);
    res.status(500).json({ success: false, message: '获取回收站失败' });
  }
});

router.post('/restore/:id', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const restored = db.dramas.restore(req.params.id);
    if (!restored) {
      return res.status(404).json({ success: false, message: '未找到可恢复的剧目' });
    }
    db.logs.create({ user_id: req.user.userId, action: '恢复剧目', target_type: 'drama', target_id: req.params.id });
    res.json({ success: true, message: '剧目恢复成功', data: restored });
  } catch (error) {
    console.error('恢复剧目错误:', error);
    res.status(500).json({ success: false, message: '恢复剧目失败' });
  }
});

router.delete('/permanent/:id', authenticate, authorize('superadmin'), (req, res) => {
  try {
    if (!db.dramas.permanentDelete(req.params.id)) {
      return res.status(404).json({ success: false, message: '剧目不存在' });
    }
    db.logs.create({ user_id: req.user.userId, action: '永久删除剧目', target_type: 'drama', target_id: req.params.id });
    res.json({ success: true, message: '剧目已永久删除' });
  } catch (error) {
    console.error('永久删除剧目错误:', error);
    res.status(500).json({ success: false, message: '永久删除失败' });
  }
});

module.exports = router;
