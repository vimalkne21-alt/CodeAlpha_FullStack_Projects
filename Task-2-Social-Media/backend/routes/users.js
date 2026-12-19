const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Follow = require('../models/Follow');
const Post = require('../models/Post');
const { auth, getJwtSecret } = require('../middleware/auth');

// Search users by name or username (returns suggested users if q is omitted)
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    const filter = q && q.trim()
      ? {
          $or: [
            { name: { $regex: q.trim(), $options: 'i' } },
            { username: { $regex: q.trim(), $options: 'i' } }
          ]
        }
      : {};

    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .select('name username avatarUrl bio')
      .limit(15);

    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET user profile by username
router.get('/profile/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase() }).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const posts = await Post.find({ user: user._id }).sort({ createdAt: -1 }).populate('user', 'name username avatarUrl');
    const followersCount = await Follow.countDocuments({ following: user._id });
    const followingCount = await Follow.countDocuments({ follower: user._id });

    let isFollowing = false;
    const authHeader = req.header('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.replace('Bearer ', '');
        const decoded = jwt.verify(token, getJwtSecret());
        const follow = await Follow.findOne({ follower: decoded.id, following: user._id });
        if (follow) isFollowing = true;
      } catch (e) {}
    }

    res.json({
      user,
      posts,
      stats: {
        postsCount: posts.length,
        followersCount,
        followingCount
      },
      isFollowing
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE user profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, bio, avatarUrl, website } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (avatarUrl) user.avatarUrl = avatarUrl;
    if (website !== undefined) user.website = website;

    await user.save();
    const updated = await User.findById(user._id).select('-password');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Toggle Follow/Unfollow
router.post('/follow/:targetUserId', auth, async (req, res) => {
  try {
    const targetUserId = req.params.targetUserId;
    if (targetUserId === req.user.id) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const existing = await Follow.findOne({ follower: req.user.id, following: targetUserId });
    let isFollowing = false;

    if (existing) {
      await Follow.deleteOne({ _id: existing._id });
      isFollowing = false;
    } else {
      const follow = new Follow({ follower: req.user.id, following: targetUserId });
      await follow.save();
      isFollowing = true;
    }

    const followersCount = await Follow.countDocuments({ following: targetUserId });

    res.json({ isFollowing, followersCount, message: isFollowing ? 'Followed user' : 'Unfollowed user' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Followers list
router.get('/:userId/followers', async (req, res) => {
  try {
    const follows = await Follow.find({ following: req.params.userId }).populate('follower', 'name username avatarUrl bio');
    res.json(follows.map(f => f.follower));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Following list
router.get('/:userId/following', async (req, res) => {
  try {
    const follows = await Follow.find({ follower: req.params.userId }).populate('following', 'name username avatarUrl bio');
    res.json(follows.map(f => f.following));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
