const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const ProjectMember = require('../models/ProjectMember');
const ActivityLog = require('../models/ActivityLog');
const Task = require('../models/Task');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

// POST Create Project
router.post('/', auth, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || !description) {
      return res.status(400).json({ error: 'Project name and description are required.' });
    }

    const project = new Project({
      name: name.trim(),
      description: description.trim(),
      owner: req.user.id
    });

    await project.save();

    // Add owner as ProjectMember
    const member = new ProjectMember({
      project: project._id,
      user: req.user.id,
      role: 'owner'
    });
    await member.save();

    // Create activity log
    const userObj = await User.findById(req.user.id);
    await new ActivityLog({
      project: project._id,
      user: req.user.id,
      action: 'CREATED_PROJECT',
      details: `${userObj ? userObj.name : 'User'} created project "${project.name}"`
    }).save();

    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET My Projects
router.get('/', auth, async (req, res) => {
  try {
    const memberships = await ProjectMember.find({ user: req.user.id });
    const projectIds = memberships.map(m => m.project);

    const projects = await Project.find({ _id: { $in: projectIds } })
      .sort({ createdAt: -1 })
      .populate('owner', 'name email avatarUrl');

    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Project details & board data
router.get('/:id', auth, async (req, res) => {
  try {
    const projectId = req.params.id;
    const project = await Project.findById(projectId).populate('owner', 'name email avatarUrl');
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Check membership
    const membership = await ProjectMember.findOne({ project: projectId, user: req.user.id });
    if (!membership) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    const tasks = await Task.find({ project: projectId })
      .sort({ createdAt: -1 })
      .populate('assignee', 'name email avatarUrl');

    const members = await ProjectMember.find({ project: projectId }).populate('user', 'name email avatarUrl');

    const activities = await ActivityLog.find({ project: projectId })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('user', 'name email avatarUrl');

    res.json({
      project,
      tasks,
      members,
      activities
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Invite/Add Team Member to Project
router.post('/:id/members', auth, async (req, res) => {
  try {
    const projectId = req.params.id;
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Member email is required.' });

    const requesterMembership = await ProjectMember.findOne({ project: projectId, user: req.user.id });
    if (!requesterMembership) {
      return res.status(403).json({ error: 'Access denied. Only project members can invite teammates.' });
    }

    const userToAdd = await User.findOne({ email: email.toLowerCase().trim() });
    if (!userToAdd) return res.status(404).json({ error: 'User with this email not found.' });

    const existing = await ProjectMember.findOne({ project: projectId, user: userToAdd._id });
    if (existing) {
      return res.status(400).json({ error: 'User is already a project member.' });
    }

    const member = new ProjectMember({
      project: projectId,
      user: userToAdd._id,
      role: 'member'
    });
    await member.save();

    const currentUserObj = await User.findById(req.user.id);
    const activity = await new ActivityLog({
      project: projectId,
      user: req.user.id,
      action: 'ADDED_MEMBER',
      details: `${currentUserObj?.name} added ${userToAdd.name} to the project`
    }).save();

    const populatedMember = await ProjectMember.findById(member._id).populate('user', 'name email avatarUrl');

    // Notify via Socket.IO if app is listening
    const io = req.app.get('io');
    if (io) {
      io.to(`project_${projectId}`).emit('memberAdded', { member: populatedMember, activity });
    }

    res.status(201).json(populatedMember);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Remove Team Member from Project (Owner only)
router.delete('/:id/members/:userId', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the project owner can remove members.' });
    }

    if (req.params.userId === req.user.id) {
      return res.status(400).json({ error: 'Project owner cannot be removed.' });
    }

    const removed = await ProjectMember.findOneAndDelete({
      project: req.params.id,
      user: req.params.userId
    });
    if (!removed) return res.status(404).json({ error: 'Member not found in project.' });

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${req.params.id}`).emit('memberRemoved', { userId: req.params.userId });
    }

    res.json({ message: 'Member removed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Project
router.delete('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the project owner can delete this project.' });
    }

    await Project.deleteOne({ _id: project._id });
    await ProjectMember.deleteMany({ project: project._id });
    await Task.deleteMany({ project: project._id });
    await ActivityLog.deleteMany({ project: project._id });

    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
