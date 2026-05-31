const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { extractPlayletIdFromUrl } = require('../utils/extractors');
const { filterLinksByGroups, getUserGroups } = require('../utils/userFilter');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  try {
    const { page = 1, pageSize = 10, drama_id, link_names, dateStart, dateEnd } = req.query;
    let links = db.links.getAll();
    
    if (drama_id) {
      links = links.filter(l => l.drama_id === drama_id);
    }

    if (link_names) {
      const names = link_names.split(',').map(s => s.trim()).filter(Boolean);
      if (names.length > 0) {
        links = links.filter(l => names.includes(l.link_name));
      }
    }

    if (dateStart || dateEnd) {
      links = links.filter(l => {
        const drama = l.drama_id ? db.dramas.getById(l.drama_id) : null;
        const onlineDate = drama ? (drama.online_date || '') : (l.online_date || '');
        if (!onlineDate) return false;
        if (dateStart && onlineDate < dateStart) return false;
        if (dateEnd && onlineDate > dateEnd) return false;
        return true;
      });
    }

    links = filterLinksByGroups(links, getUserGroups(req));
    
    const total = links.length;
    const start = (parseInt(page) - 1) * parseInt(pageSize);
    const pagedLinks = links.slice(start, start + parseInt(pageSize));
    
    const list = pagedLinks.map(l => {
      const drama = l.drama_id ? db.dramas.getById(l.drama_id) : null;
      const dramaCustomFields = drama?.custom_fields || {};
      const linkCustomFields = l.custom_fields || {};
      const allCopyrights = db.copyrights.getAll();
      const copyrightMap = {};
      allCopyrights.forEach(c => { copyrightMap[c.name] = c.full_name || ''; });
      const copyrightVal = drama ? (drama.copyright || '') : (l.copyright || '');

      return {
        id: l.id,
        drama_id: drama?.drama_id || extractPlayletIdFromUrl(l.url),
        drama_name: drama ? drama.name : '',
        link_name: l.link_name || '',
        url: l.url,
        online_date: drama ? (drama.online_date || '') : (l.online_date || ''),
        copyright: copyrightVal,
        copyright_full_name: copyrightMap[copyrightVal] || '',
        type: drama ? (drama.type || '') : (l.type || ''),
        category: drama ? (drama.category || '') : (l.category || ''),
        online_time: drama ? (drama.online_time || '') : (l.test_time || ''),
        custom_fields: drama ? { ...dramaCustomFields, ...linkCustomFields } : linkCustomFields,
        created_at: l.created_at,
        updated_at: l.updated_at
      };
    });
    
    res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('获取链接列表错误:', error);
    res.status(500).json({ success: false, message: '获取链接列表失败' });
  }
});

router.get('/:id', authenticate, (req, res) => {
  try {
    const link = db.links.getById(req.params.id);
    if (!link) {
      return res.status(404).json({ success: false, message: '链接不存在' });
    }
    const drama = link.drama_id ? db.dramas.getById(link.drama_id) : null;
    const dramaCustomFields = drama?.custom_fields || {};
    const linkCustomFields = link.custom_fields || {};
    const allCopyrights = db.copyrights.getAll();
    const copyrightMap = {};
    allCopyrights.forEach(c => { copyrightMap[c.name] = c.full_name || ''; });
    const copyrightVal = drama ? (drama.copyright || '') : (link.copyright || '');

    res.json({
      success: true,
      data: {
        id: link.id,
        link_name: link.link_name || '',
        url: link.url,
        drama_id: drama?.drama_id || extractPlayletIdFromUrl(link.url),
        drama_name: drama ? drama.name : '',
        online_date: drama ? (drama.online_date || '') : (link.online_date || ''),
        copyright: copyrightVal,
        copyright_full_name: copyrightMap[copyrightVal] || '',
        type: drama ? (drama.type || '') : (link.type || ''),
        category: drama ? (drama.category || '') : (link.category || ''),
        online_time: drama ? (drama.online_time || '') : (link.test_time || ''),
        custom_fields: drama ? { ...dramaCustomFields, ...linkCustomFields } : linkCustomFields,
        created_at: link.created_at,
        updated_at: link.updated_at
      }
    });
  } catch (error) {
    console.error('获取链接详情错误:', error);
    res.status(500).json({ success: false, message: '获取链接详情失败' });
  }
});

router.post('/', authenticate, authorize('superadmin', 'admin'), [
  body('url').trim().notEmpty().withMessage('链接地址不能为空')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const { drama_id, link_name, url, online_date, copyright, copyright_full_name, type, category, test_time, custom_fields } = req.body;
    const newLink = db.links.create({
      drama_id,
      link_name: link_name || '',
      url,
      online_date: online_date || '',
      copyright: copyright || '',
      copyright_full_name: copyright_full_name || '',
      type: type || '',
      category: category || '',
      test_time: test_time || '',
      custom_fields: custom_fields || {}
    });

    db.logs.create({
      user_id: req.user.userId,
      action: '创建链接',
      target_type: 'link',
      target_id: newLink.id
    });

    res.json({
      success: true,
      message: '链接创建成功',
      data: newLink
    });
  } catch (error) {
    console.error('创建链接错误:', error);
    res.status(500).json({ success: false, message: '创建链接失败' });
  }
});

router.put('/:id', authenticate, authorize('superadmin', 'admin'), [
  body('url').optional().trim().notEmpty().withMessage('链接地址不能为空')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const updates = {};
    if (req.body.link_name !== undefined) updates.link_name = req.body.link_name;
    if (req.body.url) updates.url = req.body.url;
    if (req.body.online_date !== undefined) updates.online_date = req.body.online_date;
    if (req.body.copyright !== undefined) updates.copyright = req.body.copyright;
    if (req.body.copyright_full_name !== undefined) updates.copyright_full_name = req.body.copyright_full_name;
    if (req.body.type !== undefined) updates.type = req.body.type;
    if (req.body.category !== undefined) updates.category = req.body.category;
    if (req.body.test_time !== undefined) updates.test_time = req.body.test_time;
    if (req.body.custom_fields !== undefined) updates.custom_fields = req.body.custom_fields;

    const updatedLink = db.links.update(req.params.id, updates);
    if (!updatedLink) {
      return res.status(404).json({ success: false, message: '链接不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '更新链接',
      target_type: 'link',
      target_id: req.params.id
    });

    res.json({
      success: true,
      message: '链接更新成功',
      data: updatedLink
    });
  } catch (error) {
    console.error('更新链接错误:', error);
    res.status(500).json({ success: false, message: '更新链接失败' });
  }
});

router.delete('/:id', authenticate, authorize('superadmin', 'admin'), (req, res) => {
  try {
    const success = db.links.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ success: false, message: '链接不存在' });
    }

    db.logs.create({
      user_id: req.user.userId,
      action: '删除链接',
      target_type: 'link',
      target_id: req.params.id
    });

    res.json({ success: true, message: '链接删除成功' });
  } catch (error) {
    console.error('删除链接错误:', error);
    res.status(500).json({ success: false, message: '删除链接失败' });
  }
});

module.exports = router;
