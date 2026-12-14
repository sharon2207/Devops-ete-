const express = require('express');
const { MongoClient } = require('mongodb');

const PORT = parseInt(process.env.PORT || '3000', 10);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo:27017';
const DB_NAME = process.env.DB_NAME || 'task3db';
const APP_BANNER = process.env.APP_BANNER || 'Task 3: Node.js + MongoDB App (PR Updated)';

let db = null;
let dbStatus = 'connecting';

async function connectWithRetry() {
  try {
    const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 3000 });
    await client.connect();
    db = client.db(DB_NAME);
    dbStatus = 'connected';
    console.log(`Connected to MongoDB at ${MONGO_URI} (db: ${DB_NAME})`);
  } catch (err) {
    dbStatus = 'disconnected';
    console.warn(`MongoDB not ready yet (${err.message}). Retrying in 3s...`);
    setTimeout(connectWithRetry, 3000);
  }
}

function createApp() {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', db: dbStatus });
  });

  app.get('/api/notes', async (req, res) => {
    if (!db) return res.status(503).json({ error: 'Database connecting', db: dbStatus });
    const notes = await db.collection('notes').find().sort({ createdAt: -1 }).toArray();
    res.json({ count: notes.length, notes });
  });

  app.post('/api/notes', async (req, res) => {
    if (!db) return res.status(503).json({ error: 'Database connecting', db: dbStatus });
    const text = (req.body.text || '').trim();
    if (!text) return res.status(400).json({ error: 'text is required' });
    const doc = { text, createdAt: new Date().toISOString() };
    await db.collection('notes').insertOne(doc);
    res.redirect('/');
  });

  app.get('/', async (req, res) => {
    let notes = [];
    if (db) {
      notes = await db.collection('notes').find().sort({ createdAt: -1 }).toArray();
    }
    const itemsHtml = notes.length
      ? notes.map((n) => `<li><strong>${escapeHtml(n.text)}</strong> <small>(${n.createdAt})</small></li>`).join('')
      : '<li>No notes yet. Add one above to test MongoDB persistence!</li>';

    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${APP_BANNER}</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; padding: 2rem; }
    .box { max-width: 620px; margin: 0 auto; background: #fff; padding: 1.75rem; border-radius: 12px; box-shadow: 0 6px 20px rgba(0,0,0,0.08); }
    .status { display: inline-block; padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.85rem; background: ${dbStatus === 'connected' ? '#dcfce7' : '#fef3c7'}; color: ${dbStatus === 'connected' ? '#166534' : '#92400e'}; }
    form { display: flex; gap: 0.5rem; margin: 1.25rem 0; }
    input { flex: 1; padding: 0.6rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; }
    button { padding: 0.6rem 1rem; border: 0; border-radius: 8px; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
    ul { padding-left: 1.25rem; line-height: 1.8; }
  </style>
</head>
<body>
  <div class="box">
    <h1>${APP_BANNER}</h1>
    <p>MongoDB Status: <span class="status">${dbStatus}</span></p>
    <form method="POST" action="/api/notes">
      <input type="text" name="text" placeholder="Enter a note to save in MongoDB..." required />
      <button type="submit">Save Note</button>
    </form>
    <h3>Saved Notes (Persisted Volume)</h3>
    <ul>${itemsHtml}</ul>
  </div>
</body>
</html>`);
  });

  return app;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
    connectWithRetry();
  });
}

module.exports = { createApp };
