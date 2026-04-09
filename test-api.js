import axios from 'axios';

async function testAPI() {
  try {
    console.log('Testing backend API...');
    const response = await axios.post('http://localhost:3001/api/references', {
      content: 'test'
    });
    console.log('API response:', response.data);
  } catch (error) {
    console.error('Error testing API:', error);
  }
}

testAPI();