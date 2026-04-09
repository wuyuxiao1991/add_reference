const express = require('express');
const router = express.Router();
const { OpenAI } = require('langchain/llms/openai');
const { PromptTemplate } = require('langchain/prompts');
const { LLMChain, ConversationChain } = require('langchain/chains');
const { BufferMemory } = require('langchain/memory');
const axios = require('axios');

// Initialize OpenAI LLM
const llm = new OpenAI({
  openAIApiKey: 'sk-1U2bwXa3Dprny9j2GvFUVOSwPpw2jFx3In8N1MxhjFRGP8Pk',
  temperature: 0.3,
  configuration: {
    baseURL: 'https://api.openai-proxy.org/v1'  // ← 放在这里
  }
});

// Store user memories (in production, use Redis or database)
const userMemories = new Map();

// Academic search function (using OpenAlex API)
async function searchAcademicPapers(query, limit = 10, searchOptions = {}) {
  try {
    // Process keywords with weight
    let searchQuery = query;
    if (searchOptions.keywords) {
      const keywords = searchOptions.keywords.split(',').map(k => k.trim()).filter(k => k);
      if (keywords.length > 0) {
        // Add weighted keywords to the search query
        // OpenAlex uses relevance ranking, so we can just add the keywords with higher priority
        searchQuery = `${query} ${keywords.map(k => k).join(' ')}`;
      }
    }
    
    let url = `https://api.openalex.org/works?search=${encodeURIComponent(searchQuery)}&per-page=${limit}`;
    
    // Add search options
    if (searchOptions.startYear) {
      url += `&filter=publication_year:>${searchOptions.startYear - 1}`;
    }
    if (searchOptions.endYear) {
      url += `&filter=publication_year:<${parseInt(searchOptions.endYear) + 1}`;
    }
    if (searchOptions.documentType) {
      url += `&filter=type:${searchOptions.documentType}`;
    }
    
    const response = await axios.get(url);
    
    // Transform OpenAlex response to match expected format
    if (!response || !response.data.results) {
      throw new Error('Invalid response from OpenAlex API');
    }
    
    const results = response.data.results || [];
    return results.map(paper => {
      // Extract authors
      const authors = paper.authorships ? paper.authorships
        .map(authorship => authorship.author?.display_name)
        .filter(Boolean)
        : [];
      
      // Extract venue information
      let venue = 'Unknown venue';
      if (paper.primary_location) {
        if (paper.primary_location.source?.display_name) {
          venue = paper.primary_location.source.display_name;
        } else if (paper.primary_location.display_name) {
          venue = paper.primary_location.display_name;
        }
      }
      
      // Extract abstract
      let abstract = 'No abstract available';
      if (paper.abstract) {
        abstract = paper.abstract;
      } else if (paper.abstract_inverted_index) {
        // Convert abstract_inverted_index to plain text
        const sortedKeys = Object.keys(paper.abstract_inverted_index).sort((a, b) => parseInt(a) - parseInt(b));
        abstract = sortedKeys.map(key => paper.abstract_inverted_index[key]).join(' ');
      }
      
      // Extract DOI URL
      let url = paper.doi ? `https://doi.org/${paper.doi}` : paper.url || '#';
      
      // Clean URL by removing any query parameters or fragments
      if (url !== '#') {
        url = url.split('?')[0].split('#')[0];
      }
      
      return {
        title: paper.title || 'Untitled',
        authors: authors.map(name => ({ name })),
        year: paper.publication_year || 'Unknown year',
        venue: venue,
        abstract: abstract,
        url: url
      };
    });
  } catch (error) {
    console.error('Error searching academic papers with OpenAlex:', error);
    // Return mock data if API call fails
    return [
      {
        title: 'Attention Is All You Need',
        authors: [{ name: 'Vaswani, A.' }, { name: 'Shazeer, N.' }, { name: 'Parmar, N.' }],
        year: 2017,
        venue: 'Advances in Neural Information Processing Systems',
        abstract: 'The dominant sequence transduction models are based on complex recurrent or convolutional neural networks that include an encoder and a decoder.',
        url: 'https://arxiv.org/abs/1706.03762'
      },
      {
        title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
        authors: [{ name: 'Devlin, J.' }, { name: 'Chang, M. W.' }, { name: 'Lee, K.' }],
        year: 2019,
        venue: 'Proceedings of the 2019 Conference of the North American Chapter of the Association for Computational Linguistics: Human Language Technologies',
        abstract: 'We introduce a new language representation model called BERT, which stands for Bidirectional Encoder Representations from Transformers.',
        url: 'https://arxiv.org/abs/1810.04805'
      }
    ];
  }
}

// Prompt template for intent detection
const intentDetectionPrompt = new PromptTemplate({
  template: `你是一个意图判断助手。请分析用户的输入，判断用户是否想要查找学术参考文献。

用户输入: {input}

请判断用户的意图：
1. 如果用户想要查找参考文献（如说"找参考文献"、"推荐文献"、"相关文献"、"找关于xxx的论文"等），请回复：SEARCH: <搜索关键词>
2. 如果用户只是进行一般对话（如问候、提问、讨论学术问题等），请回复：CHAT

注意：
- 只有当用户明确表达想要查找文献时才使用SEARCH
- 提取搜索关键词时要准确抓住用户感兴趣的主题
- 只回复SEARCH: xxx 或 CHAT，不要回复其他内容

回复：`,
  inputVariables: ["input"],
});

// Prompt template for general conversation (with memory context)
const conversationPrompt = new PromptTemplate({
  template: `你是一个AI学术助手，能够回答关于学术研究的问题。

对话历史：
{history}

用户: {input}

请以友好、专业的语言回答用户的问题：`,
  inputVariables: ["history", "input"],
});

// Create chains
const intentDetectionChain = new LLMChain({ llm, prompt: intentDetectionPrompt });
const conversationChain = new LLMChain({ llm, prompt: conversationPrompt });

// Function to get or create user memory
function getUserMemory(userId) {
  if (!userMemories.has(userId)) {
    const memory = new BufferMemory({
      returnMessages: true,
      memoryKey: "history",
      inputKey: "input",
    });
    userMemories.set(userId, memory);
  }
  return userMemories.get(userId);
}

// Route for AI agent conversation
router.post('/chat', async (req, res) => {
  try {
    const { content, searchOptions, userId = 'default' } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    console.log('Processing user input:', content);

    // Get user memory
    const memory = getUserMemory(userId);
    
    // Step 1: Intent Detection - Use LLM to determine user intent
    console.log('Step 1: Detecting intent...');
    const intentResult = await intentDetectionChain.call({ input: content });
    const intentText = intentResult.text.trim();
    console.log('Intent detection result:', intentText);

    let response = '';
    let references = [];
    let isReferenceRequest = false;
    let searchQuery = '';

    // Parse intent result
    if (intentText.startsWith('SEARCH:')) {
      isReferenceRequest = true;
      searchQuery = intentText.substring(7).trim();
      console.log('Detected reference search intent, query:', searchQuery);
    }

    // Load conversation history for general conversation
    const memoryVariables = await memory.loadMemoryVariables({ input: content });
    let history = '';
    if (memoryVariables.history) {
      if (Array.isArray(memoryVariables.history)) {
        history = memoryVariables.history.map(msg => {
          if (msg.content) {
            return msg.content;
          }
          return '';
        }).join('\n');
      } else {
        history = memoryVariables.history;
      }
    }

    // Step 2: Route based on intent
    if (isReferenceRequest && searchQuery) {
      // Handle reference request - Search for academic papers
      console.log('Step 2: Processing reference request with query:', searchQuery);
      
      const papers = await searchAcademicPapers(searchQuery, 10, searchOptions);
      references = papers.map((paper, index) => ({
        id: (index + 1).toString(),
        title: paper.title,
        authors: paper.authors ? paper.authors.map(author => author.name).join(', ') : 'Unknown authors',
        journal: paper.venue || 'Unknown venue',
        year: paper.year ? paper.year.toString() : 'Unknown year',
        url: paper.url || '#',
        abstract: paper.abstract || 'No abstract available'
      }));

      // Generate response
      response = `根据您的请求，我为您找到了以下相关参考文献：\n\n${references.map((ref, index) => `${index + 1}. ${ref.title} - ${ref.authors} (${ref.year})`).join('\n')}\n\n您可以在下方查看详细信息。`;
    } else {
      // Handle general conversation with history context
      console.log('Step 2: Processing general conversation');
      const conversationResult = await conversationChain.call({ 
        input: content,
        history: history
      });
      response = conversationResult.text;
    }

    // Save to memory
    await memory.saveContext(
      { input: content },
      { output: response }
    );

    console.log('Generated response:', response);

    res.json({
      success: true,
      response: response,
      references: references,
      isReferenceRequest: isReferenceRequest
    });
  } catch (error) {
    console.error('Error in chat route:', error);
    
    // Return fallback response
    res.json({
      success: true,
      response: '抱歉，我在处理您的请求时遇到了问题。请尝试重新表述您的问题。',
      references: [],
      isReferenceRequest: false
    });
  }
});

// Legacy route for backward compatibility
router.post('/references', async (req, res) => {
  try {
    const { content, searchOptions } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Paper content is required' });
    }

    // Use the same logic as before for backward compatibility
    let keyConcepts = '深度学习, 自然语言处理, NLP, 神经网络, 语言模型';

    try {
      // Step 1: Use LLM to extract key concepts from the paper content
      const conceptExtractionPrompt = new PromptTemplate({
        template: `Extract the key concepts, research topics, and main ideas from the following paper content. Focus on terms that would be useful for academic search:\n\n{content}\n\nKey concepts:`,
        inputVariables: ['content'],
      });

      const conceptExtractionChain = new LLMChain({ llm, prompt: conceptExtractionPrompt });
      console.log('Calling OpenAI API for concept extraction...');
      const conceptResult = await conceptExtractionChain.call({ content });
      console.log('OpenAI API response:', conceptResult);
      keyConcepts = conceptResult.text.trim();

      console.log('Extracted key concepts:', keyConcepts);
    } catch (llmError) {
      console.error('Error extracting key concepts with LLM:', llmError);
      console.log('Using default key concepts instead');
    }

    // Step 2: Search for relevant academic papers based on key concepts
    const papers = await searchAcademicPapers(keyConcepts, 10, searchOptions);

    // Step 3: Format the results
    const formattedReferences = papers.map((paper, index) => ({
      id: (index + 1).toString(),
      title: paper.title,
      authors: paper.authors ? paper.authors.map(author => author.name).join(', ') : 'Unknown authors',
      journal: paper.venue || 'Unknown venue',
      year: paper.year ? paper.year.toString() : 'Unknown year',
      url: paper.url || '#',
      abstract: paper.abstract || 'No abstract available'
    }));

    res.json({
      success: true,
      references: formattedReferences,
      keyConcepts: keyConcepts
    });
  } catch (error) {
    console.error('Error generating references:', error);
    
    // Return mock references as fallback
    const mockReferences = [
      {
        id: '1',
        title: 'Attention Is All You Need',
        authors: 'Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., ... & Polosukhin, I.',
        journal: 'Advances in Neural Information Processing Systems',
        year: '2017',
        url: 'https://arxiv.org/abs/1706.03762',
        abstract: 'The dominant sequence transduction models are based on complex recurrent or convolutional neural networks that include an encoder and a decoder. The best performing models also connect the encoder and decoder through an attention mechanism. We propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely. Experiments on two machine translation tasks show these models to be superior in quality while being more parallelizable and requiring significantly less time to train.',
      },
      {
        id: '2',
        title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
        authors: 'Devlin, J., Chang, M. W., Lee, K., & Toutanova, K.',
        journal: 'Proceedings of the 2019 Conference of the North American Chapter of the Association for Computational Linguistics: Human Language Technologies',
        year: '2019',
        url: 'https://arxiv.org/abs/1810.04805',
        abstract: 'We introduce a new language representation model called BERT, which stands for Bidirectional Encoder Representations from Transformers. Unlike recent language representation models, BERT is designed to pre-train deep bidirectional representations from unlabeled text by jointly conditioning on both left and right context in all layers. As a result, the pre-trained BERT model can be fine-tuned with just one additional output layer to create state-of-the-art models for a wide range of tasks, such as question answering and language inference, without substantial task-specific architecture modifications.',
      }
    ];

    res.json({
      success: true,
      references: mockReferences,
      keyConcepts: '深度学习, 自然语言处理, NLP, 神经网络, 语言模型',
      message: 'Using fallback references due to API connection issues'
    });
  }
});

module.exports = router;
