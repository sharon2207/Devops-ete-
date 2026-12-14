const http = require('http');
const os = require('os');

const PORT = parseInt(process.env.PORT || '5000', 10);
const APP_VERSION = process.env.APP_VERSION || 'v1.0';
const APP_TITLE = process.env.APP_TITLE || 'Cats vs Dogs Voting App';
const APP_ENV = process.env.APP_ENV || 'production';
const WELCOME_MESSAGE = process.env.WELCOME_MESSAGE || 'Vote for your favorite pet!';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'not-configured';
const DB_PASS_CONFIGURED = Boolean(process.env.DB_PASSWORD);

let votes = { cats: 0, dogs: 0 };
let totalRequests = 0;
let isHealthy = true;
let simulatedMemoryHog = [];
const startTime = Date.now();

function renderHtml() {
  const bannerColor = APP_VERSION.startsWith('v2') ? '#0f766e' : '#1d4ed8';
  const total = votes.cats + votes.dogs || 1;
  const catsPct = Math.round((votes.cats / total) * 100);
  const dogsPct = Math.round((votes.dogs / total) * 100);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${APP_TITLE} (${APP_VERSION})</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 2rem; }
    .card { max-width: 680px; margin: 0 auto; background: #fff; border-radius: 14px; box-shadow: 0 8px 24px rgba(15,23,42,0.08); overflow: hidden; }
    .header { background: ${bannerColor}; color: #fff; padding: 1.5rem 2rem; }
    .header h1 { margin: 0 0 0.25rem; font-size: 1.6rem; }
    .badge { display: inline-block; background: rgba(255,255,255,0.2); padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.85rem; }
    .body { padding: 1.75rem 2rem; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin: 1.25rem 0; }
    button { cursor: pointer; border: 0; border-radius: 10px; padding: 1rem; font-size: 1.1rem; font-weight: 600; color: #fff; transition: transform 0.1s; }
    button:active { transform: scale(0.98); }
    .cats { background: #ea580c; }
    .dogs { background: #2563eb; }
    .bar-wrap { background: #e2e8f0; border-radius: 999px; height: 14px; overflow: hidden; margin: 0.5rem 0 1.25rem; display: flex; }
    .bar-cats { background: #ea580c; width: ${catsPct}%; }
    .bar-dogs { background: #2563eb; width: ${dogsPct}%; }
    .meta { background: #f1f5f9; border-radius: 8px; padding: 1rem; font-size: 0.9rem; line-height: 1.6; }
    code { background: #e2e8f0; padding: 0.1rem 0.35rem; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>${APP_TITLE}</h1>
      <span class="badge">Version: ${APP_VERSION}</span>
      <span class="badge">Env: ${APP_ENV}</span>
    </div>
    <div class="body">
      <p>${WELCOME_MESSAGE}</p>
      <div class="grid">
        <button class="cats" onclick="vote('cats')">Vote Cats (${votes.cats})</button>
        <button class="dogs" onclick="vote('dogs')">Vote Dogs (${votes.dogs})</button>
      </div>
      <div class="bar-wrap">
        <div class="bar-cats"></div>
        <div class="bar-dogs"></div>
      </div>
      <div class="meta">
        <div><strong>Pod / Container Hostname:</strong> <code>${os.hostname()}</code></div>
        <div><strong>ConfigMap DB Host:</strong> <code>${DB_HOST}</code></div>
        <div><strong>Secret DB User:</strong> <code>${DB_USER}</code> | <strong>Password Loaded:</strong> <code>${DB_PASS_CONFIGURED ? 'Yes (hidden)' : 'No'}</code></div>
        <div><strong>Health Status:</strong> <code>${isHealthy ? 'HEALTHY' : 'UNHEALTHY'}</code></div>
      </div>
    </div>
  </div>
  <script>
    async function vote(animal) {
      await fetch('/api/vote?animal=' + animal, { method: 'POST' });
      location.reload();
    }
  </script>
</body>
</html>`;
}

function renderMetrics() {
  const mem = process.memoryUsage();
  const cpu = process.cpuUsage();
  const uptimeSec = ((Date.now() - startTime) / 1000).toFixed(2);
  const cpuSec = ((cpu.user + cpu.system) / 1e6).toFixed(4);

  return [
    '# HELP app_up Whether the Cats vs Dogs application is healthy (1 = up, 0 = down)',
    '# TYPE app_up gauge',
    `app_up ${isHealthy ? 1 : 0}`,
    '# HELP http_requests_total Total HTTP requests handled',
    '# TYPE http_requests_total counter',
    `http_requests_total ${totalRequests}`,
    '# HELP cats_votes_total Total votes for Cats',
    '# TYPE cats_votes_total counter',
    `cats_votes_total ${votes.cats}`,
    '# HELP dogs_votes_total Total votes for Dogs',
    '# TYPE dogs_votes_total counter',
    `dogs_votes_total ${votes.dogs}`,
    '# HELP process_resident_memory_bytes Resident memory size in bytes',
    '# TYPE process_resident_memory_bytes gauge',
    `process_resident_memory_bytes ${mem.rss}`,
    '# HELP process_cpu_seconds_total Total user and system CPU time spent in seconds',
    '# TYPE process_cpu_seconds_total counter',
    `process_cpu_seconds_total ${cpuSec}`,
    '# HELP process_uptime_seconds Application uptime in seconds',
    '# TYPE process_uptime_seconds gauge',
    `process_uptime_seconds ${uptimeSec}`,
    ''
  ].join('\n');
}

function createServer() {
  return http.createServer((req, res) => {
    totalRequests += 1;
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/healthz') {
      res.writeHead(isHealthy ? 200 : 500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: isHealthy ? 'ok' : 'unhealthy', version: APP_VERSION, pod: os.hostname() }));
      return;
    }

    if (url.pathname === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4' });
      res.end(renderMetrics());
      return;
    }

    if (url.pathname === '/api/votes') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ votes, version: APP_VERSION, pod: os.hostname() }));
      return;
    }

    if (url.pathname === '/api/vote' && req.method === 'POST') {
      const animal = url.searchParams.get('animal');
      if (animal === 'cats' || animal === 'dogs') {
        votes[animal] += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'recorded', votes }));
      } else {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'animal must be cats or dogs' }));
      }
      return;
    }

    if (url.pathname === '/simulate-failure' && req.method === 'POST') {
      isHealthy = false;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'failure_simulated', isHealthy }));
      return;
    }

    if (url.pathname === '/simulate-recover' && req.method === 'POST') {
      isHealthy = true;
      simulatedMemoryHog = [];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'recovered', isHealthy }));
      return;
    }

    if (url.pathname === '/simulate-load' && req.method === 'POST') {
      const end = Date.now() + 500;
      let dummy = 0;
      while (Date.now() < end) {
        dummy += Math.sqrt(Math.random() * 10000);
      }
      simulatedMemoryHog.push(Buffer.alloc(5 * 1024 * 1024, 1));
      if (simulatedMemoryHog.length > 10) simulatedMemoryHog.shift();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'load_generated', dummy: Math.round(dummy), allocatedMB: simulatedMemoryHog.length * 5 }));
      return;
    }

    if (url.pathname === '/alert-webhook' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        console.log('[ALERTMANAGER WEBHOOK RECEIVED]', body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ received: true }));
      });
      return;
    }

    if (url.pathname === '/') {
      res.writeHead(isHealthy ? 200 : 503, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderHtml());
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Cats vs Dogs (${APP_VERSION}) listening on port ${PORT}`);
  });
}

module.exports = { createServer };
