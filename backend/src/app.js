const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config');
require('./config/database');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const dramaRoutes = require('./routes/dramas');
const linkRoutes = require('./routes/links');
const scheduleRoutes = require('./routes/schedule');
const statsRoutes = require('./routes/stats');
const importExportRoutes = require('./routes/importExport');
const logRoutes = require('./routes/logs');
const copyrightRoutes = require('./routes/copyrights');
const adDataRoutes = require('./routes/adData');
const teamRoutes = require('./routes/team');
const productsRoutes = require('./routes/products');
const roiRoutes = require('./routes/roi');
const panelRoutes = require('./routes/panel');
const { startAutoOnlineScheduler } = require('./utils/autoOnline');

const app = express();

app.use(cors(config.cors));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dramas', dramaRoutes);
app.use('/api/links', linkRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/import-export', importExportRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/copyrights', copyrightRoutes);
app.use('/api/ad-data', adDataRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/roi', roiRoutes);
app.use('/api/panel', panelRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error('错误:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || '服务器内部错误',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '请求的资源不存在'
  });
});

const PORT = config.port;
app.listen(PORT, () => {
  console.log('谦辉短剧管理系统后端已启动');
  console.log(`服务器运行在 http://localhost:${PORT}`);
  if (!config.isProduction) {
    console.log('开发环境：请使用已配置的账号登录');
  }
});

startAutoOnlineScheduler(60000);

module.exports = app;
