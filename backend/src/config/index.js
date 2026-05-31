require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !JWT_SECRET) {
  throw new Error('生产环境必须设置 JWT_SECRET 环境变量');
}
if (!JWT_SECRET) {
  console.warn('[安全警告] 未设置 JWT_SECRET，使用开发默认密钥，请勿用于生产环境');
}

module.exports = {
  port: process.env.PORT || 3000,
  jwtSecret: JWT_SECRET || 'qianhui-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD,
  database: {
    path: process.env.DB_PATH || './data/app.db'
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:8080',
    credentials: true
  },
  log: {
    level: 'info',
    path: './logs/app.log'
  },
  isProduction
};
