const http = require('http');
const net = require('net');

// First, check if the port is actually open
const testConnection = net.createConnection(5001, 'localhost');

testConnection.on('connect', () => {
  console.log('Port 5001 is open!');
  testConnection.end();
  
  // Now try an HTTP request
  makeHttpRequest();
});

testConnection.on('error', (err) => {
  console.error('Port 5001 connection error:', err.message);
});

function makeHttpRequest() {
  const options = {
    hostname: 'localhost',
    port: 5001,
    path: '/',
    method: 'GET'
  };

  console.log('Attempting HTTP request to', `http://${options.hostname}:${options.port}${options.path}`);

  const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    console.log(`HEADERS: ${JSON.stringify(res.headers)}`);
    
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log(`BODY: ${data}`);
    });
  });

  req.on('error', (e) => {
    console.error(`Problem with request: ${e.message}`);
  });

  req.end();
}
