const express = require('express');
const app = express();

app.use(express.json());
app.use(require('./middleware/logger'));

app.get('/', (req, res) => res.send('Welcome to CommunityHub API'));
app.get('/text', (req, res) => res.send('Plain text response'));
app.get('/json', (req, res) => res.json({ message: 'JSON response', success: true }));
app.get('/error', (req, res) => res.status(400).json({ error: 'Bad request' }));
app.get('/old-page', (req, res) => res.redirect('/new-page'));
app.get('/new-page', (req, res) => res.send('You have reached the new page'));
app.get('/search', (req, res) => res.json({ query: req.query.q || '', limit: Number(req.query.limit) || 10, page: Number(req.query.page) || 1 }));
app.get('/posts/:postId/comments/:commentId', (req, res) => res.json({ postId: req.params.postId, commentId: req.params.commentId }));

app.use('/api', require('./routes'));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(require('./middleware/errorHandler'));

module.exports = app;
