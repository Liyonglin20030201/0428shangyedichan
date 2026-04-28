const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const assetRoutes = require('./routes/assetRoutes');
const leaseRoutes = require('./routes/leaseRoutes');
const financeRoutes = require('./routes/financeRoutes');
const workOrderRoutes = require('./routes/workOrderRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const parkingRoutes = require('./routes/parkingRoutes');
const energyRoutes = require('./routes/energyRoutes');
const announcementRoutes = require('./routes/announcementRoutes');

const { initScheduler } = require('./utils/scheduler');

const { User } = require('./models');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/leases', leaseRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/parking', parkingRoutes);
app.use('/api/energy', energyRoutes);
app.use('/api/announcements', announcementRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '商业地产管理系统 API 服务正常运行' });
});

// 404 处理
app.use('*', (req, res) => {
  res.status(404).json({ message: 'API 路径不存在' });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ 
    message: '服务器内部错误', 
    error: process.env.NODE_ENV === 'development' ? err.message : undefined 
  });
});

// 初始化管理员账户
const initAdminUser = async () => {
  try {
    const adminExists = await User.findOne({ where: { username: 'admin' } });
    
    if (!adminExists) {
      await User.create({
        username: 'admin',
        password: 'admin123',
        name: '系统管理员',
        role: 'admin',
        phone: '13800138000',
        email: 'admin@example.com',
        status: 1
      });
      console.log('管理员账户创建成功: admin / admin123');
    } else {
      console.log('管理员账户已存在');
    }
  } catch (error) {
    console.error('初始化管理员账户失败:', error);
  }
};

// 启动服务器
const startServer = async () => {
  try {
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('数据库连接成功');

    // 同步数据库模型
    await sequelize.sync({ alter: true });
    console.log('数据库模型同步完成');

    // 初始化管理员
    await initAdminUser();

    // 初始化定时任务
    initScheduler();

    // 启动服务器
    app.listen(PORT, () => {
      console.log(`服务器运行在端口 ${PORT}`);
      console.log(`API 基础地址: http://localhost:${PORT}/api`);
      console.log(`登录账户: admin / admin123`);
    });
  } catch (error) {
    console.error('服务器启动失败:', error);
    process.exit(1);
  }
};

startServer();
