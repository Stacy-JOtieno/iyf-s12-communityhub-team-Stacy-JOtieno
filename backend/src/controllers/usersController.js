
const { users, posts } = require('../data/store');

// GET /api/users
exports.getAllUsers = (req, res) => {
  res.json(users);
};

// GET /api/users/:id
exports.getUserById = (req, res) => {
  const user = users.find(u => u.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json(user);
};

// GET /api/users/:id/posts
exports.getUserPosts = (req, res) => {
  const user = users.find(u => u.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const userPosts = posts.filter(
    post => post.author === user.name
  );

  res.json({
    user: user.name,
    posts: userPosts
  });
};
