process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'task-22-5-security-test-secret';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../../src/app');
const User = require('../../src/models/User');

function request(server, { method = 'GET', path, body }) {
  const { port } = server.address();
  const payload = body === undefined
    ? null
    : Buffer.from(JSON.stringify(body));

  const headers = {};

  if (payload) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = String(payload.length);
  }

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path,
        headers
      },
      (res) => {
        const chunks = [];

        res.on('data', (chunk) => chunks.push(chunk));

        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let parsed = text;

          try {
            parsed = text ? JSON.parse(text) : null;
          } catch {
            parsed = text;
          }

          resolve({
            status: res.statusCode,
            body: parsed
          });
        });
      }
    );

    req.on('error', reject);

    if (payload) {
      req.write(payload);
    }

    req.end();
  });
}

describe('Task 22.5 security hardening', () => {
  let mongod;
  let server;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    server = http.createServer(app);

    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', resolve);
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    if (mongod) {
      await mongod.stop();
    }
  });

  it('rejects missing registration fields', async () => {
    const response = await request(server, {
      method: 'POST',
      path: '/api/auth/register',
      body: {
        username: 'securityuser'
      }
    });

    assert.equal(response.status, 400);
    assert.equal(
      response.body.error,
      'Please provide username, email and password'
    );
  });

  it('rejects invalid email and short passwords during registration', async () => {
    const invalidEmail = await request(server, {
      method: 'POST',
      path: '/api/auth/register',
      body: {
        username: 'invalidemail',
        email: 'not-an-email',
        password: 'SecurePass123'
      }
    });

    assert.equal(invalidEmail.status, 400);
    assert.equal(
      invalidEmail.body.error,
      'Please provide a valid email address'
    );

    const shortPassword = await request(server, {
      method: 'POST',
      path: '/api/auth/register',
      body: {
        username: 'shortpassword',
        email: 'short@example.com',
        password: '12345'
      }
    });

    assert.equal(shortPassword.status, 400);
    assert.equal(
      shortPassword.body.error,
      'Password must be at least 6 characters'
    );
  });

  it('registers users and stores bcrypt password hashes', async () => {
    const response = await request(server, {
      method: 'POST',
      path: '/api/auth/register',
      body: {
        username: 'securityuser',
        email: 'security@example.com',
        password: 'SecurePass123'
      }
    });

    assert.equal(response.status, 201);
    assert.equal(
      response.body.message,
      'User registered successfully'
    );

    assert.ok(response.body.token);
    assert.equal(response.body.user.username, 'securityuser');

    const savedUser = await User.findOne({
      email: 'security@example.com'
    }).select('+password');

    assert.ok(savedUser);
    assert.notEqual(savedUser.password, 'SecurePass123');

    assert.equal(
      await bcrypt.compare('SecurePass123', savedUser.password),
      true
    );
  });

  it('rejects duplicate email or username registrations', async () => {
    const response = await request(server, {
      method: 'POST',
      path: '/api/auth/register',
      body: {
        username: 'securityuser',
        email: 'different@example.com',
        password: 'AnotherPass123'
      }
    });

    assert.equal(response.status, 400);
    assert.equal(
      response.body.error,
      'User with this email or username already exists'
    );
  });

  it('rejects missing and invalid login input', async () => {
    const missing = await request(server, {
      method: 'POST',
      path: '/api/auth/login',
      body: {
        email: 'security@example.com'
      }
    });

    assert.equal(missing.status, 400);

    const invalidEmail = await request(server, {
      method: 'POST',
      path: '/api/auth/login',
      body: {
        email: 'not-an-email',
        password: 'SecurePass123'
      }
    });

    assert.equal(invalidEmail.status, 400);

    const shortPassword = await request(server, {
      method: 'POST',
      path: '/api/auth/login',
      body: {
        email: 'security@example.com',
        password: '123'
      }
    });

    assert.equal(shortPassword.status, 400);
  });

  it('logs in successfully with the correct password', async () => {
    const response = await request(server, {
      method: 'POST',
      path: '/api/auth/login',
      body: {
        email: 'SECURITY@example.com',
        password: 'SecurePass123'
      }
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.message, 'Login successful');
    assert.ok(response.body.token);
    assert.equal(response.body.user.email, 'security@example.com');
  });

  it('returns generic invalid credentials for unknown users and wrong passwords', async () => {
    const wrongPassword = await request(server, {
      method: 'POST',
      path: '/api/auth/login',
      body: {
        email: 'security@example.com',
        password: 'WrongPassword123'
      }
    });

    const unknownUser = await request(server, {
      method: 'POST',
      path: '/api/auth/login',
      body: {
        email: 'unknown@example.com',
        password: 'SecurePass123'
      }
    });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownUser.status, 401);

    assert.deepEqual(
      wrongPassword.body,
      { error: 'Invalid credentials' }
    );

    assert.deepEqual(
      unknownUser.body,
      { error: 'Invalid credentials' }
    );
  });
});