import { useState, useRef } from 'react';

// 定义外卖商品类型
interface FoodItem {
  id: string;
  name: string;
  price: number;
  platform: string;
  image: string;
  rating: number;
  deliveryFee: number;
  deliveryTime: string;
  url: string;
}

// 定义消息类型
interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 滚动到最新消息
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 发送消息
  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    // 添加用户消息
    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputText,
      isUser: true,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // 调用后端API获取外卖比价结果
      const response = await fetch('http://localhost:3001/api/food/compare', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ foodName: inputText }),
      });

      if (!response.ok) {
        throw new Error('API response failed');
      }

      const data = await response.json();

      // 添加AI回复
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.message,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMessage]);
      setFoodItems(data.items);
      setIsLoading(false);
      scrollToBottom();
    } catch (error) {
      console.error('Error fetching food items:', error);
      
      // 添加错误消息
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: '抱歉，获取外卖信息时出错，请稍后再试。',
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
      setIsLoading(false);
      scrollToBottom();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-10 bg-white shadow-sm">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-lg font-semibold text-gray-800">AI外卖比价系统</h1>
        </div>
      </header>

      {/* 主要内容区域 */}
      <main className="container mx-auto px-4 py-4">
        {/* 英雄区域 */}
        <section className="mb-6 text-center">
          <h2 className="text-xl font-bold mb-2 text-gray-800">
            智能外卖比价助手
          </h2>
          <p className="text-gray-600 text-sm">
            输入您想要的外卖，智能对比多个平台价格
          </p>
        </section>

        {/* 聊天界面 */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {/* 聊天历史 */}
          <div className="h-[250px] overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg ${message.isUser
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-800'
                    }`}
                >
                  <p>{message.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 p-3 rounded-lg max-w-[80%]">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* 外卖比价结果 */}
          {foodItems.length > 0 && (
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <h3 className="text-lg font-semibold mb-4">比价结果</h3>
              <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {foodItems.map((item) => (
                  <div key={item.id} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center">
                      <img 
                        src={item.image} 
                        alt={item.name} 
                        className="w-20 h-20 object-cover rounded-lg mr-4"
                      />
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <h4 className="font-medium text-gray-800">{item.name}</h4>
                          <span className="text-lg font-bold text-red-500">¥{item.price}</span>
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-sm text-gray-600">{item.platform}</span>
                          <span className="text-sm text-gray-500">{item.deliveryTime}</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-sm text-gray-500">配送费: ¥{item.deliveryFee}</span>
                          <span className="text-sm text-yellow-500">⭐ {item.rating}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3">
                      <a 
                        href={item.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-block w-full py-2 bg-blue-500 text-white rounded-lg text-center hover:bg-blue-600 transition-colors"
                      >
                        查看详情
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 输入区域 */}
          <div className="p-4 border-t border-gray-200">
            <input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="请输入您想要的外卖，例如：宫保鸡丁"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="mt-3 flex justify-end">
              <button
                onClick={handleSendMessage}
                disabled={isLoading}
                className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? '搜索中...' : '开始比价'}
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 页脚 */}
      <footer className="mt-4 border-t border-gray-200 py-4">
        <div className="container mx-auto px-4 text-center text-sm text-gray-600">
          <p>© 2026 AI外卖比价系统 | 基于大模型技术</p>
        </div>
      </footer>
    </div>
  );
}

export default App;