const express = require('express');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET / — get user's panels
router.get('/', authenticate, (req, res) => {
  try {
    const panels = db.panelData.getByUserId(req.user.userId);
    res.json({ success: true, data: panels });
  } catch (error) {
    console.error('获取面板数据错误:', error);
    res.status(500).json({ success: false, message: '获取面板数据失败' });
  }
});

// POST / — save panel
router.post('/', authenticate, (req, res) => {
  try {
    const { id, drama_type, drama_name, total_episodes, start_pay_episode, price_per_episode, panel_name, panels, full_set_gear_id } = req.body;
    const savedId = db.panelData.save({
      id,
      user_id: req.user.userId,
      drama_type,
      drama_name,
      total_episodes,
      start_pay_episode,
      price_per_episode,
      panel_name,
      panels,
      full_set_gear_id
    });
    res.json({ success: true, data: { id: savedId } });
  } catch (error) {
    console.error('保存面板数据错误:', error);
    res.status(500).json({ success: false, message: '保存面板数据失败' });
  }
});

// PUT /name — update panel name only
router.put('/name', authenticate, (req, res) => {
  try {
    const { id, panel_name } = req.body;
    if (!id || !panel_name) {
      return res.status(400).json({ success: false, message: '缺少必要参数' });
    }
    const success = db.panelData.updateName(id, req.user.userId, panel_name);
    if (!success) {
      return res.status(404).json({ success: false, message: '面板不存在' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('更新面板名称错误:', error);
    res.status(500).json({ success: false, message: '更新面板名称失败' });
  }
});

// DELETE /:id — delete panel
router.delete('/:id', authenticate, (req, res) => {
  try {
    const success = db.panelData.delete(req.params.id, req.user.userId);
    if (!success) {
      return res.status(404).json({ success: false, message: '面板不存在或无权删除' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('删除面板错误:', error);
    res.status(500).json({ success: false, message: '删除面板失败' });
  }
});

module.exports = router;
