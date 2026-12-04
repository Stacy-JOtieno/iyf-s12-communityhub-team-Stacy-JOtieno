process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'day-4-profile-test-secret';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../../src/app');
const User = require('../../src/models/User');
const Post = require('../../src/models/Post');

function request(server, { method = 'GET', path, headers = {}, body }) {
  const { port } = server.address();
  const payload = body === undefined
    ? null
    : Buffer.from(JSON.stringify(body));

  const finalHeaders = { ...headers };

  if (payload) {
    finalHeaders['Content-Type'] = 'application/json';
    finalHeaders['Content-Length'] = String(payload.length);
  }

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path,
        headers: finalHeaders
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

describe('Day 4 user profile', () => {
  let mongod;
  let server;
  let user;
  let userToken;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    user = await User.create({
      username: 'moraa',
      email: 'moraa@example.com',
      password: 'SecurePass123'
    });

    await Post.create([
      {
        title: 'My first post',
        content: 'This post belongs to Moraa.',
        author: 'moraa'
      },
      {
        title: 'Another user post',
        content: 'This post belongs to somebody else.',
        author: 'another-user'
      }
    ]);

    userToken = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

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

  it('requires authentication for the current profile routes', async () => {
    const profile = await request(server, {
      path: '/api/users/me'
    });

    assert.equal(profile.status, 401);

    const update = await request(server, {
      method: 'PUT',
      path: '/api/users/me',
      body: { username: 'new-name' }
    });

    assert.equal(update.status, 401);
  });

  it('GET /api/users/me returns the signed-in user without a password', async () => {
    const response = await request(server, {
      path: '/api/users/me',
      headers: {
        Authorization: `Bearer ${userToken}`
      }
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.username, 'moraa');
    assert.equal(response.body.data.email, 'moraa@example.com');
    assert.equal(response.body.data.password, undefined);
  });

  it('PUT /api/users/me updates the signed-in user profile', async () => {
    const response = await request(server, {
      method: 'PUT',
      path: '/api/users/me',
      headers: {
        Authorization: `Bearer ${userToken}`
      },
      body: {
        username: 'moraa',
        email: 'updated@example.com'
      }
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.username, 'moraa');
    assert.equal(response.body.data.email, 'updated@example.com');
    assert.equal(response.body.data.password, undefined);

    const savedUser = await User.findById(user._id);

    assert.equal(savedUser.username, 'moraa');
    assert.equal(savedUser.email, 'updated@example.com');
  });

  it('GET /api/users/:id/posts returns only that user’s posts', async () => {
    const response = await request(server, {
      path: `/api/users/${user._id}/posts`
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.user, 'moraa');
    assert.equal(response.body.posts.length, 1);
    assert.equal(response.body.posts[0].author, 'moraa');
  });

  it('rejects an invalid user ID when retrieving posts', async () => {
    const response = await request(server, {
      path: '/api/users/not-a-valid-id/posts'
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, 'Invalid user ID');
  });
});