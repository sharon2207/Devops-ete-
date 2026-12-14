const assert = require('assert');
const http = require('http');
const { createServer } = require('./server');

function request(port, method, path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path, method }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const health = await request(port, 'GET', '/healthz');
    assert.strictEqual(health.status, 200, 'Health endpoint should return 200');

    const home = await request(port, 'GET', '/');
    assert.strictEqual(home.status, 200, 'Home page should return 200');
    assert.ok(home.body.includes('Cats vs Dogs'), 'Home page should contain app title');

    const vote = await request(port, 'POST', '/api/vote?animal=cats');
    assert.strictEqual(vote.status, 200, 'Vote endpoint should return 200');
    assert.strictEqual(JSON.parse(vote.body).votes.cats, 1, 'Cats vote count should increment');

    const metrics = await request(port, 'GET', '/metrics');
    assert.strictEqual(metrics.status, 200, 'Metrics endpoint should return 200');
    assert.ok(metrics.body.includes('cats_votes_total 1'), 'Metrics should expose cats_votes_total');

    console.log('All Cats vs Dogs automated tests passed!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
