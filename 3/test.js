const assert = require('assert');
const http = require('http');
const { createApp } = require('./server');

function get(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

async function runTests() {
  const app = createApp();
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();

  try {
    const health = await get(port, '/health');
    assert.strictEqual(health.status, 200, '/health should return 200');
    assert.strictEqual(JSON.parse(health.body).status, 'ok', 'health status should be ok');

    const home = await get(port, '/');
    assert.strictEqual(home.status, 200, '/ should return 200');
    assert.ok(home.body.includes('Task 3'), 'Home page should render title');

    console.log('Task 3 application build & route tests passed!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
