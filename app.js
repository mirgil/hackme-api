const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Initialize SQLite database
const dbPath = path.join(__dirname, 'users.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize database with sample data
function initializeDatabase() {
  db.serialize(() => {
    // Create users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        email TEXT,
        is_admin INTEGER DEFAULT 0
      )
    `, (err) => {
      if (err) console.error('Error creating table:', err);
      else console.log('Users table ready');
    });

    // Insert sample users
    const insertUser = db.prepare('INSERT OR IGNORE INTO users (username, password, email, is_admin) VALUES (?, ?, ?, ?)');
    insertUser.run('alice', 'password123', 'alice@example.com', 0);
    insertUser.run('bob', 'securepass456', 'bob@example.com', 0);
    insertUser.run('admin', 'admin_secret_789', 'admin@example.com', 1);
    insertUser.finalize();
  });
}

// ============================================
// VULNERABLE ENDPOINT - SQL Injection Demo
// ============================================
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  // VULNERABLE: String concatenation allows SQL injection
  const query = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;

  console.log('[VULNERABLE] Executing query:', query);

  db.get(query, (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }

    if (row) {
      return res.status(200).json({
        message: 'Login successful',
        user: {
          id: row.id,
          username: row.username,
          email: row.email,
          is_admin: row.is_admin
        }
      });
    } else {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
  });
});

// ============================================
// SECURE ENDPOINT - Using Parameterized Queries
// ============================================
app.post('/login-secure', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  // SECURE: Using parameterized queries with placeholders
  const query = 'SELECT * FROM users WHERE username = ? AND password = ?';

  console.log('[SECURE] Executing parameterized query');

  db.get(query, [username, password], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }

    if (row) {
      return res.status(200).json({
        message: 'Login successful',
        user: {
          id: row.id,
          username: row.username,
          email: row.email,
          is_admin: row.is_admin
        }
      });
    } else {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'API is running', vulnerability: 'SQL Injection Demo' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log(`  POST http://localhost:${PORT}/login (VULNERABLE to SQL injection)`);
  console.log(`  POST http://localhost:${PORT}/login-secure (Protected with parameterized queries)`);
  console.log(`  GET http://localhost:${PORT}/health`);
});

process.on('SIGINT', () => {
  db.close(() => {
    console.log('Database connection closed');
    process.exit(0);
  });
});
