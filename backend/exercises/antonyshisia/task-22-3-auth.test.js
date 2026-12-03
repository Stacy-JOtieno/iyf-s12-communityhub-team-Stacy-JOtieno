process.env.JWT_SECRET = process.env.JWT_SECRET || 'task-22-3-test-secret';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../../src/app');
const User = require('../../src/models/User');
const { protect, optionalAuth, restrictTo } = require('../../src/middleware/auth');

function request(server, { method = 'GET', path, headers = {}, body }) {
  const { port } = server.address();
  const payload = body === undefined ? null : Buffer.from(JSON.stringify(body));
  const finalHeaders = { ...headers };

  if (payload) {
    finalHeaders['Content-Type'] = 'application/json';
    finalHeaders['Content-Length'] = String(payload.length);
  }

  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, method, path, headers: finalHeaders },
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
          resolve({ status: res.statusCode, body: parsed });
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

function sign(id, options) {
  return jwt.sign({ id }, process.env.JWT_SECRET, options);
}

function runMiddleware(middleware, req) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        resolve({ next: false, status: this.statusCode, body });
        return this;
      }
    };

    middleware(req, res, (err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ next: true, req });
    });
  });
}

describe('Task 22.3 auth middleware', () => {
  let mongod;
  let server;
  let user;
  let admin;
  let userToken;
  let adminToken;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    user = await User.create({
      username: 'antony',
      email: 'antony@example.com',
      password: 'secret1'
    });
    admin = await User.create({
      username: 'adminuser',
      email: 'admin@example.com',
      password: 'secret1',
      role: 'admin'
    });
    userToken = sign(user._id, { expiresIn: '1h' });
    adminToken = sign(admin._id, { expiresIn: '1h' });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('keeps post reads public and blocks writes without a Bearer token', async () => {
    const posts = await request(server, { path: '/api/posts' });
    assert.equal(posts.status, 200);
    assert.equal(posts.body.success, true);

    const created = await request(server, {
      method: 'POST',
      path: '/api/posts',
      body: { title: 'No token', content: 'This should be rejected' }
    });
    assert.equal(created.status, 401);
    assert.equal(created.body.error, 'Access denied. No token provided.');

    const headerOnly = await request(server, {
      method: 'PUT',
      path: '/api/posts/1',
      headers: { Authorization: 'lesson-token' },
      body: { title: 'Still not a bearer token' }
    });
    assert.equal(headerOnly.status, 401);
    assert.equal(headerOnly.body.error, 'Access denied. No token provided.');
  });

  it('rejects invalid, expired, and unknown-user tokens', async () => {
    const invalid = await request(server, {
      method: 'DELETE',
      path: '/api/posts/1',
      headers: { Authorization: 'Bearer not-a-token' }
    });
    assert.equal(invalid.status, 401);
    assert.equal(invalid.body.error, 'Invalid token');

    const expiredToken = jwt.sign(
      { id: user._id, exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.JWT_SECRET
    );
    const expired = await request(server, {
      method: 'POST',
      path: '/api/posts',
      headers: { Authorization: `Bearer ${expiredToken}` },
      body: { title: 'Expired', content: 'Token is too old' }
    });
    assert.equal(expired.status, 401);
    assert.equal(expired.body.error, 'Token expired');

    const missingUser = sign(new mongoose.Types.ObjectId(), { expiresIn: '1h' });
    const unknown = await request(server, {
      method: 'POST',
      path: '/api/posts',
      headers: { Authorization: `Bearer ${missingUser}` },
      body: { title: 'Ghost', content: 'This user was deleted' }
    });
    assert.equal(unknown.status, 401);
    assert.equal(unknown.body.error, 'User no longer exists');
  });

  it('lets a signed-in user create and delete, and limits force delete to admins', async () => {
    const created = await request(server, {
      method: 'POST',
      path: '/api/posts',
      headers: { Authorization: `Bearer ${userToken}` },
      body: { title: 'Signed in', content: 'Antony wrote this', author: 'Antony' }
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.title, 'Signed in');
    const id = created.body.data.id;

    const updated = await request(server, {
      method: 'PUT',
      path: `/api/posts/${id}`,
      headers: { Authorization: `Bearer ${userToken}` },
      body: { title: 'Signed in and edited' }
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.title, 'Signed in and edited');

    const forbidden = await request(server, {
      method: 'DELETE',
      path: `/api/posts/${id}/force`,
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.error, 'You do not have permission to perform this action');

    const stillThere = await request(server, { path: `/api/posts/${id}` });
    assert.equal(stillThere.status, 200);

    const forced = await request(server, {
      method: 'DELETE',
      path: `/api/posts/${id}/force`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(forced.status, 200);
    assert.equal(forced.body.data.id, id);

    const gone = await request(server, { path: `/api/posts/${id}` });
    assert.equal(gone.status, 404);
  });

  it('attaches the user and does not include the password', async () => {
    const result = await runMiddleware(protect, {
      headers: { authorization: `Bearer ${userToken}` }
    });

    assert.equal(result.next, true);
    assert.equal(result.req.user.id, String(user._id));
    assert.equal(result.req.user.role, 'user');
    assert.equal(result.req.user.password, undefined);
  });

  it('optionalAuth continues with or without a valid token', async () => {
    const anonymous = await runMiddleware(optionalAuth, { headers: {} });
    assert.equal(anonymous.next, true);
    assert.equal(anonymous.req.user, undefined);

    const bad = await runMiddleware(optionalAuth, {
      headers: { authorization: 'Bearer not-a-token' }
    });
    assert.equal(bad.next, true);
    assert.equal(bad.req.user, undefined);

    const signedIn = await runMiddleware(optionalAuth, {
      headers: { authorization: `Bearer ${adminToken}` }
    });
    assert.equal(signedIn.next, true);
    assert.equal(signedIn.req.user.role, 'admin');
  });

  it('restrictTo allows only the listed roles', async () => {
    const denied = await runMiddleware(restrictTo('admin'), {
      user: { role: 'user' }
    });
    assert.equal(denied.next, false);
    assert.equal(denied.status, 403);

    const allowed = await runMiddleware(restrictTo('admin'), {
      user: { role: 'admin' }
    });
    assert.equal(allowed.next, true);
  });
});
