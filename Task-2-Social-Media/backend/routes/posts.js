const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const Post = require('../models/Post');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const Follow = require('../models/Follow');
const { auth, getJwtSecret } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `post-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed.'));
    }
  }
});

// POST Upload Image for Post
router.post('/upload', auth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided.' });
    }
    res.status(201).json({ imageUrl: `/uploads/${req.file.filename}` });
  });
});

// GET Feed (All posts or following feed)
router.get('/', async (req, res) => {
  try {
    const { feedType } = req.query;

    let filter = {};
    const authHeader = req.header('Authorization');
    let currentUserId = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.replace('Bearer ', '');
        const decoded = jwt.verify(token, getJwtSecret());
        currentUserId = decoded.id;
      } catch (e) {}
    }

    if (feedType === 'following' && currentUserId) {
      const follows = await Follow.find({ follower: currentUserId });
      const followingUserIds = follows.map(f => f.following);
      followingUserIds.push(currentUserId);
      filter.user = { $in: followingUserIds };
    }

    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name username avatarUrl bio')
      .lean();

    // Check if current user liked each post
    if (currentUserId) {
      const postIds = posts.map(p => p._id);
      const userLikes = await Like.find({ user: currentUserId, post: { $in: postIds } });
      const likedPostIds = new Set(userLikes.map(l => l.post.toString()));

      posts.forEach(p => {
        p.isLiked = likedPostIds.has(p._id.toString());
      });
    }

    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create Post
router.post('/', auth, async (req, res) => {
  try {
    const { content, imageUrl } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Post content cannot be empty.' });
    }

    const post = new Post({
      user: req.user.id,
      content: content.trim(),
      imageUrl: imageUrl || ''
    });

    await post.save();

    const populatedPost = await Post.findById(post._id).populate('user', 'name username avatarUrl');
    res.status(201).json(populatedPost);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Edit Post (Owner only)
router.put('/:id', auth, async (req, res) => {
  try {
    const { content, imageUrl } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (post.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to edit this post.' });
    }

    if (content) post.content = content.trim();
    if (imageUrl !== undefined) post.imageUrl = imageUrl;

    await post.save();

    const updated = await Post.findById(post._id).populate('user', 'name username avatarUrl');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Post (Only owner can delete)
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (post.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this post.' });
    }

    await Post.deleteOne({ _id: post._id });
    await Like.deleteMany({ post: post._id });
    await Comment.deleteMany({ post: post._id });

    res.json({ message: 'Post deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Toggle Like/Unlike
router.post('/:id/like', auth, async (req, res) => {
  try {
    const postId = req.params.id;
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const existingLike = await Like.findOne({ post: postId, user: req.user.id });
    let isLiked = false;

    if (existingLike) {
      await Like.deleteOne({ _id: existingLike._id });
      post.likesCount = Math.max(0, post.likesCount - 1);
      isLiked = false;
    } else {
      const like = new Like({ post: postId, user: req.user.id });
      await like.save();
      post.likesCount += 1;
      isLiked = true;
    }

    await post.save();

    res.json({ isLiked, likesCount: post.likesCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Comments for a Post
router.get('/:id/comments', async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .sort({ createdAt: 1 })
      .populate('user', 'name username avatarUrl');
    res.json(comments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Add Comment
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content cannot be empty.' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const comment = new Comment({
      post: post._id,
      user: req.user.id,
      content: content.trim()
    });

    await comment.save();

    post.commentsCount += 1;
    await post.save();

    const populated = await Comment.findById(comment._id).populate('user', 'name username avatarUrl');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
