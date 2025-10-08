const express = require('express');
const fs = require('fs');
const Blog = require('../models/Blog');
const router = express.Router();

const readSession = () => {
  try {
    return JSON.parse(fs.readFileSync('./session.json', 'utf8'));
  } catch {
    return null;
  }
};

// CREATE BLOG
router.post('/', async (req, res) => {
  const session = readSession();
  if (!session || session.role !== 'blogger') {
    return res.status(403).json({ message: 'Only bloggers can create blogs.' });
  }

  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }

  try {
    const newBlog = new Blog({
      title,
      content,
      userId: session.userId,
    });

    await newBlog.save();

    res.json({ message: 'Blog created successfully', blog: newBlog });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create blog', error: error.message });
  }
});

// GET ALL BLOGS
router.get('/', async (req, res) => {
  try {
    const blogs = await Blog.find();
    res.json(blogs);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch blogs', error: error.message });
  }
});

// DELETE BLOG
router.delete('/:id', async (req, res) => {
  const session = readSession();
  if (!session) {
    return res.status(401).json({ message: 'User not logged in' });
  }

  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    if (session.role !== 'admin' && blog.userId.toString() !== session.userId) {
      return res.status(403).json({ message: 'Only admins or the blog creator can delete the blog.' });
    }

    await blog.deleteOne();

    res.json({ message: 'Blog deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete blog', error: error.message });
  }
});

module.exports = router;
