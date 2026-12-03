
-- ============================================
-- IYF SEASON 12 - WEEK 11
-- LESSON 21 - TASK 21.5
-- SQL HALF: SQLITE
-- ============================================

-- PART 0: HOUSEKEEPING

DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS users;

-- ============================================
-- PART 1: CREATE TABLE AND INSERT DATA
-- ============================================

-- 1.1 Create posts table

CREATE TABLE posts (
    id INTEGER PRIMARY KEY,
    author TEXT NOT NULL,
    title TEXT NOT NULL,
    likes INTEGER DEFAULT 0
);

-- 1.2 Insert three posts

INSERT INTO posts (author, title, likes) VALUES
    ('maisori', 'Hello SQL', 3),
    ('amina', 'Learning SQLite', 5),
    ('maisori', 'My second post', 8);

-- 1.3 Display all posts

SELECT * FROM posts;

-- ============================================
-- PART 2: DATABASE VALIDATION
-- ============================================

-- 2.1 This insert should fail because title is NOT NULL.
-- Test it separately in the terminal:
-- INSERT INTO posts (author, likes) VALUES ('mallory', 5);

-- 2.2 Insert a post without likes

INSERT INTO posts (author, title)
VALUES ('diana', 'Learning databases');

SELECT * FROM posts
WHERE author = 'diana';

-- Expected likes value: 0.
-- The DEFAULT 0 constraint provides this value.

-- 2.3 Answers:
-- NOT NULL database constraint prevents a missing title.
-- CommunityHub relies on Mongoose validation in the Node application.

-- ============================================
-- PART 3: QUERIES
-- ============================================

-- 3.1 All posts, most-liked first

SELECT * FROM posts
ORDER BY likes DESC;

-- 3.2 Posts by one author

SELECT * FROM posts
WHERE author = 'maisori';

-- 3.3 Count posts for each author

SELECT author, COUNT(*) AS total_posts
FROM posts
GROUP BY author;

-- ============================================
-- PART 4: SECOND TABLE AND JOIN
-- ============================================

-- 4.1 Create users table

CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL
);

-- Insert two users

INSERT INTO users (username, email) VALUES
    ('maisori', 'maisori@example.com'),
    ('amina', 'amina@example.com');

-- 4.2 Add user_id column

ALTER TABLE posts
ADD COLUMN user_id INTEGER REFERENCES users(id);

-- Update existing posts

UPDATE posts
SET user_id = (SELECT id FROM users WHERE username = 'maisori')
WHERE author = 'maisori';

UPDATE posts
SET user_id = (SELECT id FROM users WHERE username = 'amina')
WHERE author = 'amina';

-- 4.3 Join posts and users

SELECT posts.title, users.email
FROM posts
JOIN users ON posts.user_id = users.id;

-- ============================================
-- PART 5: ORM/ODM QUESTIONS
-- ============================================

-- 5.1 Four jobs an ORM/ODM does:
-- 1. Schema
-- 2. Validation
-- 3. Casting and defaults
-- 4. Mapping

-- 5.2 README answer:
-- I would choose SQL when working with structured data
-- that has relationships between tables. SQL provides
-- constraints such as NOT NULL and DEFAULT to protect
-- data directly in the database. JOINs make it easier
-- to retrieve related information from different tables,
-- such as posts and users.

-- ============================================
-- END OF TASK 21.5
-- ============================================
