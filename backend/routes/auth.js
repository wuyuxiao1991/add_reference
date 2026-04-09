const express = require('express');
const router = express.Router();

// 模拟用户数据（实际项目中应使用数据库）
const users = [
  {
    id: '1',
    username: 'admin',
    password: 'password123',
    email: 'admin@example.com'
  },
  {
    id: '2',
    username: 'user',
    password: 'password123',
    email: 'user@example.com'
  }
];

// 登录API
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }
  
  // 查找用户
  const user = users.find(u => u.username === username && u.password === password);
  
  if (!user) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  
  // 模拟生成token（实际项目中应使用JWT）
  const token = `mock-token-${Date.now()}`;
  
  res.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email
    },
    token: token
  });
});

// 注册API
router.post('/register', (req, res) => {
  const { username, password, email } = req.body;
  
  if (!username || !password || !email) {
    return res.status(400).json({ error: '用户名、密码和邮箱不能为空' });
  }
  
  // 检查用户名是否已存在
  if (users.some(u => u.username === username)) {
    return res.status(400).json({ error: '用户名已存在' });
  }
  
  // 创建新用户
  const newUser = {
    id: (users.length + 1).toString(),
    username,
    password,
    email
  };
  
  users.push(newUser);
  
  // 模拟生成token
  const token = `mock-token-${Date.now()}`;
  
  res.json({
    success: true,
    user: {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email
    },
    token: token
  });
});

module.exports = router;