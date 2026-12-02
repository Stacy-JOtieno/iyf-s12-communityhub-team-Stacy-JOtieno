const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../../src/app');
const Post = require('../../src/models/Post');
const Comment = require('../../src/models/Comment');

function request(server, { method = 'GET', path, body }) {
  const { port } = server.address();
  const payload = body === undefined ? null : Buffer.from(JSON.stringify(body));
  const headers = {};

  if (payload) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = String(payload.length);
  }

  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, method, path, headers },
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

describe('Task 21.4 relationships', () => {
  let mongod;
  let server;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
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

  it('lists, creates, and deletes comments for a post', async () => {
    const post = await Post.create({
      title: 'Relationships',
      content: 'Posts keep their comments.',
      author: 'Antony'
    });

    const missing = await request(server, {
      method: 'POST',
      path: `/api/posts/${new mongoose.Types.ObjectId()}/comments`,
      body: { content: 'Nobody will see this', author: 'Antony' }
    });
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error, 'Post not found');

    const invalid = await request(server, {
      method: 'GET',
      path: '/api/posts/not-an-id/comments'
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.error, 'Invalid id');

    const empty = await request(server, {
      method: 'POST',
      path: `/api/posts/${post._id}/comments`,
      body: { author: 'Antony' }
    });
    assert.equal(empty.status, 400);
    assert.ok(empty.body.errors.some((message) => message.includes('Comment content')));

    const first = await request(server, {
      method: 'POST',
      path: `/api/posts/${post._id}/comments`,
      body: { content: 'First comment', author: 'Antony' }
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.content, 'First comment');
    assert.equal(first.body.author, 'Antony');

    await new Promise((resolve) => setTimeout(resolve, 20));

    const second = await request(server, {
      method: 'POST',
      path: `/api/posts/${post._id}/comments`,
      body: { content: 'Second comment', author: 'Belinda' }
    });
    assert.equal(second.status, 201);

    const listed = await request(server, {
      path: `/api/posts/${post._id}/comments`
    });
    assert.equal(listed.status, 200);
    assert.deepEqual(
      listed.body.map((comment) => comment.content),
      ['Second comment', 'First comment']
    );

    const saved = await Post.findById(post._id).populate('commentList');
    assert.equal(saved.comments.length, 2);
    assert.equal(saved.commentList.length, 2);
    assert.equal(saved.toJSON().commentList.length, 2);

    const otherPost = await Post.create({
      title: 'Another post',
      content: 'This post has no comments yet.',
      author: 'Stacy'
    });
    const wrongPost = await request(server, {
      method: 'DELETE',
      path: `/api/posts/${otherPost._id}/comments/${first.body._id}`
    });
    assert.equal(wrongPost.status, 404);
    assert.equal(await Comment.countDocuments({ _id: first.body._id }), 1);

    const removed = await request(server, {
      method: 'DELETE',
      path: `/api/posts/${post._id}/comments/${first.body._id}`
    });
    assert.equal(removed.status, 204);
    assert.equal(removed.body, null);
    assert.equal(await Comment.countDocuments({ post: post._id }), 1);

    const afterDelete = await Post.findById(post._id);
    assert.equal(afterDelete.comments.length, 1);
    assert.equal(String(afterDelete.comments[0]), second.body._id);
  });

  it('still serves the in-memory posts list', async () => {
    const posts = await request(server, { path: '/api/posts' });
    assert.equal(posts.status, 200);
    assert.equal(posts.body.success, true);
    assert.ok(posts.body.count >= 1);
  });
});
