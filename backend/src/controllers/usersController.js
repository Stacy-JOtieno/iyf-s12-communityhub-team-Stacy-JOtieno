const { users } = require('../data/store');

exports.getAllUsers = (req, res) => res.json(users);

exports.getUserById = (req, res) => {
  const user = users.find(u => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
};
