const Database = require('better-sqlite3');

// Create or open a SQLite database file
const db = new Database('communityhub.db');

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL
  );
`);

// Create posts table
db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    likes INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// Insert users
const insertUser = db.prepare(`
  INSERT INTO users (username) VALUES (?)
`);

insertUser.run('maisori');
insertUser.run('amina');

// Insert posts
const insertPost = db.prepare(`
  INSERT INTO posts (user_id, title, likes)
  VALUES (?, ?, ?)
`);

insertPost.run(1, 'Hello SQL', 3);
insertPost.run(2, 'Joins are fun', 7);
insertPost.run(1, 'Second post', 1);

// 1. SELECT all posts, ordered by likes
console.log('\nAll posts ordered by likes:');
console.log(
  db.prepare('SELECT * FROM posts ORDER BY likes DESC').all()
);

// 2. SELECT posts by one author
console.log('\nPosts by maisori:');
console.log(
  db.prepare(`
    SELECT posts.*
    FROM posts
    JOIN users ON posts.user_id = users.id
    WHERE users.username = ?
  `).all('maisori')
);

// 3. JOIN posts with users
console.log('\nPosts with their authors:');
console.log(
  db.prepare(`
    SELECT posts.title, users.username, posts.likes
    FROM posts
    JOIN users ON posts.user_id = users.id
  `).all()
);

db.close();