// server.js
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs'); // pure-js bcrypt (easy to install)
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET || 'replace_this_secret_in_prod',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,          // set true in production (HTTPS)
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 // 1 hour
  }
}));

// Serve static frontend files from /public
app.use(express.static(path.join(__dirname, 'public')));

// Helper: read JSON files (synchronously for simplicity)
function readJSON(relPath) {
  const p = path.join(__dirname, relPath);
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

// POST /api/login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ ok: false, message: 'Missing' });

  // read users; expected format: [{ username, passwordHash }, ...] or { users: [...] }
  const raw = readJSON('data/users.json');
  const users = Array.isArray(raw) ? raw : (raw.users || []);

  const user = users.find(u => u.username === username);
  if (!user) return res.status(401).json({ ok: false, message: 'Invalid credentials' });

  // compare hashed password
  const match = await bcrypt.compare(password, user.passwordHash || user.password || '');
  if (!match) return res.status(401).json({ ok: false, message: 'Invalid credentials' });

  // regenerate session (prevent fixation) and store username
  req.session.regenerate(err => {
    if (err) {
      console.error('Session regen failed', err);
      return res.status(500).json({ ok: false, message: 'Session error' });
    }
    req.session.username = username;
    // optionally store minimal profile in session
    // req.session.user = { username, role: user.role };
    return res.json({ ok: true });
  });
});

// GET /api/me -> returns authenticated username
app.get('/api/me', (req, res) => {
  if (!req.session || !req.session.username) return res.status(401).json({ ok: false });
  return res.json({ ok: true, username: req.session.username });
});

// GET /api/data -> returns user-specific data from data/userdata.json
app.get('/api/data', (req, res) => {
  if (!req.session || !req.session.username) return res.status(401).json({ ok: false, message: 'Not authenticated' });

  const username = req.session.username;
  const allData = readJSON('data/userdata.json'); // expected: { "<username>": { ... }, ... }
  const userData = allData[username];

  if (!userData) return res.status(404).json({ ok: false, message: 'No data for user' });
  return res.json({ ok: true, data: userData });
});

// Logout
app.post('/api/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error('Destroy session error', err);
      return res.status(500).json({ ok: false });
    }
    // clear cookie
    res.clearCookie('sid');
    return res.json({ ok: true });
  });
});

// Protect dashboard route server-side
app.get('/dashboard', (req, res) => {
  if (!req.session || !req.session.username) return res.redirect('/login.html');
  return res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
