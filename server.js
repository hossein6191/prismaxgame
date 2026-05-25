// =================================================
// STACK//ARM — Backend Server
// Express + JSON file storage. Ready for Railway.
// =================================================

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'scores.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// =================================================
// Helpers
// =================================================
function loadScores() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

function saveScores(arr) {
  fs.writeFileSync(DB_FILE, JSON.stringify(arr));
}

// =================================================
// Rate limit (simple, in-memory)
// =================================================
const lastSubmit = new Map();
function rateLimit(ip) {
  const now = Date.now();
  const last = lastSubmit.get(ip) || 0;
  if (now - last < 1500) return true;
  lastSubmit.set(ip, now);
  // Cleanup old entries
  if (lastSubmit.size > 1000) {
    for (const [k, v] of lastSubmit) {
      if (now - v > 60000) lastSubmit.delete(k);
    }
  }
  return false;
}

// =================================================
// Middleware
// =================================================
app.set('trust proxy', 1); // Trust Railway proxy
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// CORS (allow same-origin and optional cross-origin)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// =================================================
// API: Health check
// =================================================
app.get('/api/health', (req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

// =================================================
// API: GET leaderboard
// =================================================
app.get('/api/leaderboard', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 100);
  const scores = loadScores();
  res.json({
    leaderboard: scores.slice(0, limit),
    total: scores.length
  });
});

// =================================================
// API: POST a score
// Rules:
//  - Same name (case-insensitive) only updates if new score is higher
//  - New name creates new entry
//  - Returns rank in leaderboard
// =================================================
app.post('/api/score', (req, res) => {
  const ip = req.ip || 'unknown';
  if (rateLimit(ip)) {
    return res.status(429).json({ error: 'Slow down — too many requests' });
  }

  const body = req.body || {};
  const name = String(body.name || '').trim();
  const score = parseInt(body.score);
  const blocks = parseInt(body.blocks);

  // Validation
  if (name.length < 2 || name.length > 14) {
    return res.status(400).json({ error: 'Name must be 2–14 characters' });
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
    return res.status(400).json({ error: 'Name can only contain letters, numbers, _, -' });
  }
  if (!Number.isFinite(score) || score < 0 || score > 10000000) {
    return res.status(400).json({ error: 'Invalid score' });
  }
  if (!Number.isFinite(blocks) || blocks < 0 || blocks > 10000) {
    return res.status(400).json({ error: 'Invalid blocks count' });
  }

  // Loose sanity check: score must be reachable with this many blocks
  // Max theoretical: every block perfect, growing combo. score <= blocks * (blocks+1) * 30
  const maxReasonable = blocks * (blocks + 1) * 30 + 100;
  if (score > maxReasonable) {
    return res.status(400).json({ error: 'Score does not match block count' });
  }

  const nameLower = name.toLowerCase();
  let scores = loadScores();
  const existingIdx = scores.findIndex(s => s.name.toLowerCase() === nameLower);

  let updated = false;
  let previousBest = 0;

  if (existingIdx >= 0) {
    previousBest = scores[existingIdx].score;
    if (scores[existingIdx].score < score) {
      scores[existingIdx] = { name, score, blocks, ts: Date.now() };
      updated = true;
    }
  } else {
    scores.push({ name, score, blocks, ts: Date.now() });
    updated = true;
  }

  if (updated) {
    scores.sort((a, b) => b.score - a.score);
    if (scores.length > 1000) scores = scores.slice(0, 1000);
    saveScores(scores);
  }

  const rank = scores.findIndex(s => s.name.toLowerCase() === nameLower) + 1;

  res.json({
    updated,
    rank,
    previousBest: existingIdx >= 0 ? previousBest : null,
    currentBest: scores[rank - 1] ? scores[rank - 1].score : score
  });
});

// =================================================
// Serve frontend (catch-all)
// =================================================
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// =================================================
// Error handler
// =================================================
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Server error' });
});

// =================================================
// Start
// =================================================
app.listen(PORT, () => {
  console.log(`STACK//ARM server running on port ${PORT}`);
  console.log(`Data directory: ${DATA_DIR}`);
});
