const { posts, getNextId } = require('../data/store');

exports.getAllPosts = (req, res) => {
  let result = [...posts];
  const { author, search } = req.query;
  const sort = req.query.sort || 'newest';
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
    return res.status(400).json({ error: 'Page and limit must be positive whole numbers' });
  }
  if (!['newest', 'oldest', 'popular'].includes(sort)) {
    return res.status(400).json({ error: 'Invalid sort option' });
  }

  if (author) result = result.filter(p => p.author.toLowerCase() === String(author).toLowerCase());
  if (search) result = result.filter(p => p.title.toLowerCase().includes(String(search).toLowerCase()));

  if (sort === 'newest') result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (sort === 'oldest') result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  if (sort === 'popular') result.sort((a, b) => b.likes - a.likes);

  const total = result.length;
  res.json({ posts: result.slice((page - 1) * limit, page * limit), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
};

exports.getPostById = (req, res) => {
  const post = posts.find(p => p.id === Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json(post);
};

exports.createPost = (req, res) => {
  const { title, content, author } = req.body;
  const post = { id: getNextId(), title, content, author, createdAt: new Date().toISOString(), likes: 0 };
  posts.push(post);
  res.status(201).json(post);
};

exports.updatePost = (req, res) => {
  const post = posts.find(p => p.id === Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const { title, content } = req.body;
  if (title !== undefined) post.title = title;
  if (content !== undefined) post.content = content;
  post.updatedAt = new Date().toISOString();
  res.json(post);
};

exports.deletePost = (req, res) => {
  const index = posts.findIndex(p => p.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Post not found' });
  posts.splice(index, 1);
  res.status(204).send();
};

exports.likePost = (req, res) => {
  const post = posts.find(p => p.id === Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });
  post.likes++;
  res.json(post);
};
