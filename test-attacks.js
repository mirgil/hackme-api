#!/usr/bin/env node

/**
 * SQL Injection Attack Demonstration Script
 * Run after starting the server: node test-attacks.js
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';

function makeRequest(method, path, data) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            body: JSON.parse(body)
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            body: body
          });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║   SQL Injection Vulnerability Demonstration           ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  // Test 1: Normal login (should work)
  console.log('─ Test 1: Normal Login (Valid Credentials)');
  console.log('Request: username="alice", password="password123"');
  let res = await makeRequest('POST', '/login', {
    username: 'alice',
    password: 'password123'
  });
  console.log('Status:', res.status);
  console.log('Response:', JSON.stringify(res.body, null, 2));
  console.log('✓ Legitimate user authenticated\n');

  // Test 2: SQL Injection - OR 1=1
  console.log('─ Test 2: SQL Injection Attack - OR 1=1 Bypass');
  console.log('Request: username="admin\' OR 1=1 --", password="anything"');
  console.log('Payload creates query: SELECT * FROM users WHERE username = \'admin\' OR 1=1 --\' AND password = \'anything\'');
  res = await makeRequest('POST', '/login', {
    username: "admin' OR 1=1 --",
    password: 'anything'
  });
  console.log('Status:', res.status);
  console.log('Response:', JSON.stringify(res.body, null, 2));
  console.log('⚠️  VULNERABLE: Bypassed authentication by making WHERE condition always true!\n');

  // Test 3: SQL Injection - Comment out password
  console.log('─ Test 3: SQL Injection Attack - Comment Out Password');
  console.log('Request: username="admin\' --", password="anything"');
  console.log('Payload creates query: SELECT * FROM users WHERE username = \'admin\' --\' AND password = \'anything\'');
  res = await makeRequest('POST', '/login', {
    username: "admin' --",
    password: 'anything'
  });
  console.log('Status:', res.status);
  console.log('Response:', JSON.stringify(res.body, null, 2));
  console.log('⚠️  VULNERABLE: Password check bypassed using SQL comment!\n');

  // Test 4: SQL Injection on SECURE endpoint (should fail)
  console.log('─ Test 4: SQL Injection Attack on SECURE Endpoint (Protected)');
  console.log('Request: username="admin\' OR 1=1 --", password="anything"');
  res = await makeRequest('POST', '/login-secure', {
    username: "admin' OR 1=1 --",
    password: 'anything'
  });
  console.log('Status:', res.status);
  console.log('Response:', JSON.stringify(res.body, null, 2));
  console.log('✓ PROTECTED: Parameterized query treats payload as literal string\n');

  // Test 5: Valid login on secure endpoint
  console.log('─ Test 5: Normal Login on SECURE Endpoint');
  console.log('Request: username="admin", password="admin_secret_789"');
  res = await makeRequest('POST', '/login-secure', {
    username: 'admin',
    password: 'admin_secret_789'
  });
  console.log('Status:', res.status);
  console.log('Response:', JSON.stringify(res.body, null, 2));
  console.log('✓ Legitimate authentication works correctly\n');

  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║   Summary                                              ║');
  console.log('╚════════════════════════════════════════════════════════╝');
  console.log('• /login endpoint is VULNERABLE to SQL injection');
  console.log('• /login-secure endpoint is PROTECTED with parameterized queries');
  console.log('• Always use parameterized queries or prepared statements');
  console.log('• Never concatenate user input into SQL queries\n');
}

runTests().catch(err => {
  console.error('Error:', err.message);
  console.error('Make sure the server is running: npm start');
  process.exit(1);
});
