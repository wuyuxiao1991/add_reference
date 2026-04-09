import { useState, useRef, useEffect } from 'react';

// 定义消息类型
interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

// 定义参考文献类型
interface Reference {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: string;
  url: string;
  abstract: string;
}

// 定义搜索历史类型
interface SearchHistory {
  id: string;
  query: string;
  timestamp: Date;
  referencesCount: number;
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [references, setReferences] = useState<Reference[]>([]);
  const [previewContent, setPreviewContent] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [searchOptions, setSearchOptions] = useState({
    startYear: '',
    endYear: '',
    documentType: '',
    keywords: ''
  });
  const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<SearchHistory | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 加载本地存储的搜索历史
  useEffect(() => {
    const storedHistory = localStorage.getItem('searchHistory');
    if (storedHistory) {
      setSearchHistory(JSON.parse(storedHistory));
    }
  }, []);

  // 保存搜索历史到本地存储
  useEffect(() => {
    localStorage.setItem('searchHistory', JSON.stringify(searchHistory));
  }, [searchHistory]);

  // 添加搜索历史
  const addSearchHistory = (query: string, count: number) => {
    const newHistory: SearchHistory = {
      id: Date.now().toString(),
      query: query,
      timestamp: new Date(),
      referencesCount: count
    };
    setSearchHistory(prev => [newHistory, ...prev.slice(0, 9)]);
  };

  // 滚动到最新消息
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 发送消息
  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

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
      let userId = localStorage.getItem('userId');
      if (!userId) {
        userId = 'user_' + Date.now();
        localStorage.setItem('userId', userId);
      }
      
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          content: inputText,
          searchOptions: searchOptions,
          userId: userId
        }),
      });

      if (!response.ok) {
        throw new Error('API response failed');
      }

      const data = await response.json();

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.response,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMessage]);
      
      if (data.isReferenceRequest && data.references) {
        setReferences(data.references);
        addSearchHistory(inputText, data.references.length);
      } else {
        setReferences([]);
      }
      
      setIsLoading(false);
      scrollToBottom();
    } catch (error) {
      console.error('Error fetching response:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: '抱歉，处理您的请求时出错，请稍后再试。',
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
      setIsLoading(false);
      scrollToBottom();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex">
      {/* 左侧边栏 */}
      {isSidebarOpen && (
        <div className="w-64 bg-white border-r border-gray-200 h-screen sticky top-0 p-4 overflow-y-auto shadow-md" style={{flexShrink: 0, minWidth: '16rem', maxWidth: '16rem'}}>
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-semibold text-gray-800" style={{marginLeft:"10px"}}>搜索历史</h3>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="text-gray-500 hover:text-gray-800 transition-colors p-1 rounded-full hover:bg-gray-100"
              style={{marginRight:"5px"}}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {searchHistory.length > 0 ? (
            <div className="space-y-3">
              {searchHistory.map((history) => (
                <div 
                  key={history.id} 
                  className="p-3 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer"
                  onClick={() => {
                    setSelectedHistory(history);
                    setIsHistoryModalOpen(true);
                  }}
                >
                  <p className="text-sm font-medium text-gray-800 truncate mb-1" style={{whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{history.query}</p>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>{new Date(history.timestamp).toLocaleString()}</span>
                    <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">{history.referencesCount} 篇</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 0 0" stroke="currentColor">
              </svg>
              <p className="text-sm text-gray-500">暂无搜索历史</p>
            </div>
          )}
        </div>
      )}

      {/* 主内容区域 */}
      <div className="flex-1 ml-8 md:ml-16 mr-8 md:mr-16">
        {/* 顶部导航栏 */}
        <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-gray-200 shadow-sm">
          <div className="container mx-auto px-6 md:px-8 py-4 flex justify-between items-center">
            <div className="flex items-center">
              {!isSidebarOpen && (
                <button
                  onClick={() => setIsSidebarOpen(true)}
                  className="mr-4 text-gray-500 hover:text-indigo-600 transition-colors p-2 rounded-full hover:bg-gray-100"
                >
                </button>
              )}
            </div>
          </div>
        </header>

        {/* 主要内容区域 */}
        <main className=" mx-auto px-8 md:px-12 py-8">
          {/* 英雄区域 */}
          <section className="mb-10 text-center">
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-8 shadow-xl mb-8">
              <h2 className="text-3xl font-bold mb-4 text-white">
                AI学术助手
              </h2>
              <p className="text-indigo-100 max-w-xl mx-auto">
                输入论文内容，智能匹配相关文献，提升您的学术研究效率
              </p>
            </div>
          </section>

          {/* 聊天界面 */}
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden" style={{margin:"6px"}}>
          {/* 聊天历史 */}
          <div className="h-[250px] overflow-y-auto p-6 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-4 rounded-lg ${message.isUser
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-gray-50 text-gray-800  border-gray-200 shadow-sm'
                    }`}
                  style={{marginRight:"20px",marginLeft:"15px"}}
                >
                  <p>{message.content}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-50 p-4 rounded-lg max-w-[80%] border border-gray-200 shadow-sm" style={{marginRight:"20px"}}>
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* 参考文献结果 */}
          {references.length > 0 && (
            <div className="p-6 border-t border-gray-200 bg-indigo-50/50">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-gray-800">相关参考文献</h3>
                <button
                  onClick={() => {
                    const allCitations = references.map((ref, index) => {
                      let citation;
                      if (ref.authors.includes(',')) {
                        citation = `[${index + 1}]${ref.authors}.${ref.title}[J].${ref.journal}, ${ref.year}.`;
                      } else {
                        citation = `[${index + 1}]${ref.authors}: ${ref.title}. ${ref.journal}, ${ref.year}.`;
                      }
                      return citation;
                    }).join('\n');
                    setPreviewContent(allCitations);
                    setShowPreview(true);
                  }}
                  className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  预览生成
                </button>
              </div>
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {references.map((ref, index) => (
                  <div key={ref.id} className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 hover:border-indigo-300">
                    <div className="flex items-start">
                      <div className="bg-indigo-100 text-indigo-700 font-medium w-8 h-8 flex items-center justify-center rounded-full mr-4 shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm text-gray-800 mb-3">
                          {ref.authors}. {ref.title}. {ref.journal}, {ref.year}.
                        </div>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-800 transition-colors mb-3"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          原文链接
                        </a>
                      </div>
                      <button
                        onClick={() => {
                          let citation;
                          if (ref.authors.includes(',')) {
                            citation = `[${index + 1}]${ref.authors}.${ref.title}[J].${ref.journal}, ${ref.year}.`;
                          } else {
                            citation = `[${index + 1}]${ref.authors}: ${ref.title}. ${ref.journal}, ${ref.year}.`;
                          }
                          navigator.clipboard.writeText(citation);
                        }}
                        className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm ml-3"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        复制
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 输入区域 */}
          <div className="p-6  border-gray-200">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="请输入您的论文内容或片段..."
              className="w-full p-4 pl-8 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none min-h-[120px] shadow-sm"
            />
            
            {/* 高级搜索选项 */}
            <div className="mt-4">
              <div className="flex items-center mb-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}>
                <input
                  type="checkbox"
                  id="advancedSearch"
                  checked={showAdvancedSearch}
                  onChange={(e) => setShowAdvancedSearch(e.target.checked)}
                  className="mr-3 w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="advancedSearch" className="text-sm font-medium text-gray-700 cursor-pointer">高级搜索选项</label>
              </div>
              
              {showAdvancedSearch && (
                <div className="pl-8 pt-4 border-l-2 border-indigo-200 bg-indigo-50 p-6 rounded-r-lg shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">年份范围</label>
                      <div className="flex space-x-3">
                        <input
                          type="number"
                          placeholder="起始年份"
                          value={searchOptions.startYear}
                          onChange={(e) => setSearchOptions({...searchOptions, startYear: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        />
                        <input
                          type="number"
                          placeholder="结束年份"
                          value={searchOptions.endYear}
                          onChange={(e) => setSearchOptions({...searchOptions, endYear: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">文献类型</label>
                      <select
                        value={searchOptions.documentType}
                        onChange={(e) => setSearchOptions({...searchOptions, documentType: e.target.value})}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                      >
                        <option value="">全部类型</option>
                        <option value="journal-article">期刊文章</option>
                        <option value="conference-paper">会议论文</option>
                        <option value="preprint">预印本</option>
                        <option value="book">书籍</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">关键词权重</label>
                      <input
                        type="text"
                        placeholder="用逗号分隔，如：深度学习, NLP, 语言模型"
                        value={searchOptions.keywords}
                        onChange={(e) => setSearchOptions({...searchOptions, keywords: e.target.value})}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleSendMessage}
                disabled={isLoading}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                style={{marginRight:"10px",marginBottom:"10px"}}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    检索中...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    获取参考文献
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 预览框 */}
        {showPreview && (
          <div 
            className="fixed inset-0 flex items-center justify-center" 
            style={{
              position: 'fixed', 
              top: 0, 
              left: 0, 
              right: 0, 
              bottom: 0, 
              backgroundColor: 'rgba(0, 0, 0, 0.5)', 
              zIndex: 9999
            }} 
            onClick={() => setShowPreview(false)}
          >
            <div 
              className="rounded-2xl p-6 overflow-y-auto shadow-2xl" 
              style={{
                backgroundColor: 'white', 
                minWidth: '500px', 
                maxWidth: '800px', 
                maxHeight: '80vh',
                margin:'10px'
              }} 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6" style={{margin:"4px"}}>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(previewContent);
                  }}
                  className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  复制全部
                </button>
                <button
                  onClick={() => setShowPreview(false)}
                  className="text-gray-500 hover:text-gray-700 text-xl p-1 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div>
                <pre 
                  className="p-4 rounded-lg text-sm whitespace-pre-wrap font-mono" 
                  style={{
                    backgroundColor: '#f3f4f6', 
                    maxHeight: '60vh', 
                    overflow: 'auto',
                    margin:'10px'
                  }}
                >
                  {previewContent}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* 搜索历史详情模态框 */}
        {isHistoryModalOpen && selectedHistory && (
          <div 
            className="fixed inset-0 flex items-center justify-center" 
            style={{
              position: 'fixed', 
              top: 0, 
              left: 0, 
              right: 0, 
              bottom: 0, 
              backgroundColor: 'rgba(0, 0, 0, 0.5)', 
              zIndex: 9999
            }} 
            onClick={() => setIsHistoryModalOpen(false)}
          >
            <div 
              className="rounded-2xl p-6 shadow-2xl" 
              style={{
                backgroundColor: 'white', 
                minWidth: '400px', 
                maxWidth: '500px'
              }} 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800" style={{width: '100%', textAlign: 'center'}}>搜索内容</h3>
              </div>
              <div className="space-y-4" style={{margin:"10px"}}>
                <div>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedHistory.query}</p>
                </div>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>时间: {new Date(selectedHistory.timestamp).toLocaleString()}</span>
                  <span>找到文献: {selectedHistory.referencesCount} 篇</span>
                </div>
              </div>
              <div className="mt-6 flex justify-center" style={{marginBottom:"5px"}}>
                <button
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}

      </main>

      </div>
    </div>
  );
}

export default App;
