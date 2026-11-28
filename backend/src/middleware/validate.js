module.exports = (req, res, next) => {
  const { title, content, author } = req.body;
  if (!title || !content || !author) {
    return res.status(400).json({ error: 'title, content and author are required' });
  }
  next();
};
