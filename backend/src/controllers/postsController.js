const store = require('../data/store');

const getAllPosts = (req, res) => {
    const { author, search, sort } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);

    let result = [...store.posts];

    if (author) {
        result = result.filter(p =>
            p.author.toLowerCase().includes(author.toLowerCase())
        );
    }

    if (search) {
        result = result.filter(p =>
            p.title.toLowerCase().includes(search.toLowerCase())
        );
    }

    if (sort === 'newest') {
        result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === 'popular') {
        result.sort((a, b) => b.likes - a.likes);
    }

    const total = result.length;
    const start = (page - 1) * limit;

    res.json({
        posts: result.slice(start, start + limit),
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        }
    });
};

const getPostById = (req, res) => {
    const post = store.posts.find(p => p.id === parseInt(req.params.id));
    if (!post) {
        return res.status(404).json({ error: 'Post not found' });
    }
    res.json(post);
};

const createPost = (req, res) => {
    const { title, content, author } = req.body;

    if (!title || !content || !author) {
        return res.status(400).json({
            error: 'title, content and author are required'
        });
    }

    const newPost = {
        id: store.nextId++,
        title,
        content,
        author,
        createdAt: new Date().toISOString(),
        likes: 0
    };

    store.posts.push(newPost);
    res.status(201).json(newPost);
};

const updatePost = (req, res) => {
    const index = store.posts.findIndex(p => p.id === parseInt(req.params.id));
    if (index === -1) {
        return res.status(404).json({ error: 'Post not found' });
    }

    const { title, content } = req.body;
    const existing = store.posts[index];

    store.posts[index] = {
        ...existing,
        title: title || existing.title,
        content: content || existing.content,
        updatedAt: new Date().toISOString()
    };

    res.json(store.posts[index]);
};

const deletePost = (req, res) => {
    const index = store.posts.findIndex(p => p.id === parseInt(req.params.id));
    if (index === -1) {
        return res.status(404).json({ error: 'Post not found' });
    }

    store.posts.splice(index, 1);
    res.status(204).send();
};

const likePost = (req, res) => {
    const post = store.posts.find(p => p.id === parseInt(req.params.id));
    if (!post) {
        return res.status(404).json({ error: 'Post not found' });
    }
    post.likes++;
    res.json(post);
};

module.exports = {
    getAllPosts,
    getPostById,
    createPost,
    updatePost,
    deletePost,
    likePost
};