const express = require('express');
const router = express.Router();

// 模拟外卖数据
const mockFoodData = {
  '宫保鸡丁': [
    {
      id: '1',
      name: '宫保鸡丁',
      price: 28.9,
      platform: '美团外卖',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=kung%20pao%20chicken%20chinese%20food&image_size=square',
      rating: 4.8,
      deliveryFee: 3.5,
      deliveryTime: '25-35分钟',
      url: 'https://meituan.com',
    },
    {
      id: '2',
      name: '宫保鸡丁',
      price: 30.5,
      platform: '饿了么',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=kung%20pao%20chicken%20chinese%20food&image_size=square',
      rating: 4.6,
      deliveryFee: 2.5,
      deliveryTime: '30-40分钟',
      url: 'https://ele.me',
    },
    {
      id: '3',
      name: '宫保鸡丁',
      price: 27.8,
      platform: '百度外卖',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=kung%20pao%20chicken%20chinese%20food&image_size=square',
      rating: 4.5,
      deliveryFee: 4.0,
      deliveryTime: '20-30分钟',
      url: 'https://baidu.com',
    },
  ],
  '红烧肉': [
    {
      id: '4',
      name: '红烧肉',
      price: 35.9,
      platform: '美团外卖',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=braised%20pork%20chinese%20food&image_size=square',
      rating: 4.9,
      deliveryFee: 3.5,
      deliveryTime: '30-40分钟',
      url: 'https://meituan.com',
    },
    {
      id: '5',
      name: '红烧肉',
      price: 36.8,
      platform: '饿了么',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=braised%20pork%20chinese%20food&image_size=square',
      rating: 4.7,
      deliveryFee: 2.5,
      deliveryTime: '35-45分钟',
      url: 'https://ele.me',
    },
    {
      id: '6',
      name: '红烧肉',
      price: 34.5,
      platform: '百度外卖',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=braised%20pork%20chinese%20food&image_size=square',
      rating: 4.6,
      deliveryFee: 4.0,
      deliveryTime: '25-35分钟',
      url: 'https://baidu.com',
    },
  ],
  '鱼香肉丝': [
    {
      id: '7',
      name: '鱼香肉丝',
      price: 26.8,
      platform: '美团外卖',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=yu%20xiang%20rou%20si%20chinese%20food&image_size=square',
      rating: 4.7,
      deliveryFee: 3.5,
      deliveryTime: '20-30分钟',
      url: 'https://meituan.com',
    },
    {
      id: '8',
      name: '鱼香肉丝',
      price: 27.5,
      platform: '饿了么',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=yu%20xiang%20rou%20si%20chinese%20food&image_size=square',
      rating: 4.5,
      deliveryFee: 2.5,
      deliveryTime: '25-35分钟',
      url: 'https://ele.me',
    },
    {
      id: '9',
      name: '鱼香肉丝',
      price: 25.9,
      platform: '百度外卖',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=yu%20xiang%20rou%20si%20chinese%20food&image_size=square',
      rating: 4.4,
      deliveryFee: 4.0,
      deliveryTime: '15-25分钟',
      url: 'https://baidu.com',
    },
  ],
};

// 获取外卖比价结果
router.post('/compare', (req, res) => {
  try {
    const { foodName } = req.body;
    
    if (!foodName) {
      return res.status(400).json({ error: '请输入外卖名称' });
    }
    
    // 模拟API调用延迟
    setTimeout(() => {
      // 查找对应的外卖数据
      const foodItems = mockFoodData[foodName] || [];
      
      if (foodItems.length === 0) {
        return res.json({
          message: `未找到"${foodName}"的外卖信息`,
          items: [],
        });
      }
      
      // 按价格排序
      const sortedItems = [...foodItems].sort((a, b) => a.price - b.price);
      
      res.json({
        message: `找到"${foodName}"的外卖信息`,
        items: sortedItems,
      });
    }, 500);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 获取推荐外卖
router.get('/recommendations', (req, res) => {
  try {
    // 提取所有外卖种类
    const foodNames = Object.keys(mockFoodData);
    
    res.json({
      recommendations: foodNames,
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;