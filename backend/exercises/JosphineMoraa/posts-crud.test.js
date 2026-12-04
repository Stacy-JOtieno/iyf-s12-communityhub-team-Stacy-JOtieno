const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../../src/app');
const User = require('../../src/models/User');
const Post = require('../../src/models/Post');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'task-21-3-test-secret';

test('CommunityHub posts API CRUD integration', async (t) => {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const user = await User.create({
    username: 'josphine',
    email: 'josphine@example.com',
    password: 'secret1'
  });

  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const auth = {
    Authorization: `Bearer ${token}`
  };

  // Seed an existing post.
  const existingPost = await Post.create({
    title: 'Existing test post',
    content: 'This post was created before the GET request.',
    author: 'josphine'
  });

  // Seed posts for filtering, searching, sorting and pagination tests.
  const fixtures = await Post.create([
    {
      title: 'Alpha oldest fixture',
      content: 'This is the xylophonequasarneedle search fixture.',
      author: 'alpha-author',
      likes: 2
    },
    {
      title: 'Alpha newest fixture',
      content: 'This is the second alpha test post.',
      author: 'alpha-author',
      likes: 9
    },
    {
      title: 'Beta fixture',
      content: 'This is the beta test post.',
      author: 'beta-author',
      likes: 5
    },
    {
      title: 'Pagination one',
      content: 'Pagination test content item one.',
      author: 'page-author',
      likes: 1
    },
    {
      title: 'Pagination two',
      content: 'Pagination test content item two.',
      author: 'page-author',
      likes: 2
    },
    {
      title: 'Pagination three',
      content: 'Pagination test content item three.',
      author: 'page-author',
      likes: 3
    }
  ]);

  // Give the alpha posts predictable dates for sorting tests.
  await Post.collection.updateOne(
    { _id: fixtures[0]._id },
    { $set: { createdAt: new Date('2024-01-01T00:00:00.000Z') } }
  );

  await Post.collection.updateOne(
    { _id: fixtures[1]._id },
    { $set: { createdAt: new Date('2024-02-01T00:00:00.000Z') } }
  );

  // Wait for the text index to be ready before testing search.
  await Post.init();

  const server = app.listen(0);
  await once(server, 'listening');

  const baseUrl =
    `http://127.0.0.1:${server.address().port}/api/posts`;

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });

    await mongoose.disconnect();
    await mongod.stop();
  });

  let createdId;

  await t.test('GET all posts returns existing posts', async () => {
    const response = await fetch(baseUrl);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));

    assert.ok(
      body.data.some(post =>
        String(post._id || post.id) === String(existingPost._id)
      )
    );
  });

  await t.test('POST creates a post visible through GET', async () => {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...auth
      },
      body: JSON.stringify({
        title: 'Josphine integration test',
        content: 'Testing shared posts data',
        author: 'Josphine'
      })
    });

    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.title, 'Josphine integration test');

    createdId = body.data._id || body.data.id;

    const getResponse = await fetch(`${baseUrl}/${createdId}`);
    const getBody = await getResponse.json();

    assert.equal(getResponse.status, 200);
    assert.equal(
      String(getBody.data._id || getBody.data.id),
      String(createdId)
    );
  });

  await t.test('PUT updates the same post returned by GET', async () => {
    const response = await fetch(`${baseUrl}/${createdId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...auth
      },
      body: JSON.stringify({
        title: 'Updated by Josphine'
      })
    });

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.title, 'Updated by Josphine');

    const getResponse = await fetch(`${baseUrl}/${createdId}`);
    const getBody = await getResponse.json();

    assert.equal(getBody.data.title, 'Updated by Josphine');
  });

  await t.test('DELETE removes the post from GET results', async () => {
    const response = await fetch(`${baseUrl}/${createdId}`, {
      method: 'DELETE',
      headers: auth
    });

    assert.equal(response.status, 200);

    const getResponse = await fetch(`${baseUrl}/${createdId}`);

    assert.equal(getResponse.status, 404);
  });

  await t.test('Invalid and missing IDs return appropriate errors', async () => {
    const invalidResponse = await fetch(`${baseUrl}/abc`);

    assert.equal(invalidResponse.status, 400);

    const missingResponse = await fetch(
      `${baseUrl}/507f1f77bcf86cd799439011`,
      {
        method: 'DELETE',
        headers: auth
      }
    );

    assert.equal(missingResponse.status, 404);
  });

  await t.test('POST rejects missing required fields', async () => {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...auth
      },
      body: JSON.stringify({
        title: 'Missing content'
      })
    });

    assert.equal(response.status, 400);
  });

  await t.test('filters posts by author', async () => {
    const response = await fetch(
      `${baseUrl}?author=alpha-author`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.length, 2);

    assert.ok(
      body.data.every(post => post.author === 'alpha-author')
    );
  });

  await t.test('searches posts by title and content', async () => {
    const response = await fetch(
      `${baseUrl}?search=xylophonequasarneedle`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].author, 'alpha-author');
  });

  await t.test('sorts posts by oldest first', async () => {
    const response = await fetch(
      `${baseUrl}?author=alpha-author&sort=oldest`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data[0].title, 'Alpha oldest fixture');
    assert.equal(body.data[1].title, 'Alpha newest fixture');
  });

  await t.test('sorts posts by newest first by default', async () => {
    const response = await fetch(
      `${baseUrl}?author=alpha-author`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data[0].title, 'Alpha newest fixture');
    assert.equal(body.data[1].title, 'Alpha oldest fixture');
  });

  await t.test('sorts posts by popularity', async () => {
    const response = await fetch(
      `${baseUrl}?author=alpha-author&sort=popular`
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data[0].likes, 9);
    assert.equal(body.data[1].likes, 2);
  });

  await t.test('paginates posts and returns pagination details', async () => {
    const firstResponse = await fetch(
      `${baseUrl}?author=page-author&page=1&limit=2`
    );

    const firstBody = await firstResponse.json();

    assert.equal(firstResponse.status, 200);
    assert.equal(firstBody.data.length, 2);
    assert.equal(firstBody.pagination.page, 1);
    assert.equal(firstBody.pagination.limit, 2);
    assert.equal(firstBody.pagination.total, 3);
    assert.equal(firstBody.pagination.pages, 2);

    const secondResponse = await fetch(
      `${baseUrl}?author=page-author&page=2&limit=2`
    );

    const secondBody = await secondResponse.json();

    assert.equal(secondResponse.status, 200);
    assert.equal(secondBody.data.length, 1);
    assert.equal(secondBody.pagination.page, 2);
  });
});