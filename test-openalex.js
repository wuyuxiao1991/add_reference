import https from 'https';

const query = '深度学习 自然语言处理';
const encodedQuery = encodeURIComponent(query);

const options = {
  hostname: 'api.openalex.org',
  port: 443,
  path: `/works?search=${encodedQuery}&per-page=5&select=title,authors,publication_year,host_venue,abstract,doi`,
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  }
};

console.log('Testing OpenAlex API connection...');

const req = https.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  console.log(`HEADERS: ${JSON.stringify(res.headers)}`);
  res.setEncoding('utf8');
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    try {
      const parsedData = JSON.parse(data);
      console.log('OpenAlex API response received successfully!');
      console.log(`Number of results: ${parsedData.results.length}`);
      if (parsedData.results.length > 0) {
        console.log('First result:');
        console.log(`Title: ${parsedData.results[0].title}`);
        console.log(`Authors: ${parsedData.results[0].authors.map(a => a.display_name).join(', ')}`);
        console.log(`Year: ${parsedData.results[0].publication_year}`);
        console.log(`Venue: ${parsedData.results[0].host_venue.display_name}`);
      }
      console.log('OpenAlex API test completed successfully!');
    } catch (error) {
      console.error('Error parsing OpenAlex API response:', error);
      console.log('Raw response data:', data);
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem with OpenAlex API request: ${e.message}`);
});

req.end();
