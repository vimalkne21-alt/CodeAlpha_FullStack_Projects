const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const ProjectMember = require('../models/ProjectMember');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const isProjectMember = async (projectId, userId) => {
  const membership = await ProjectMember.findOne({ project: projectId, user: userId });
  return Boolean(membership);
};

// POST Create Task
router.post('/', auth, async (req, res) => {
  try {
    const { projectId, title, description, priority, assigneeId, dueDate } = req.body;
    if (!projectId || !title) {
      return res.status(400).json({ error: 'Project ID and title are required.' });
    }

    if (!(await isProjectMember(projectId, req.user.id))) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    const task = new Task({
      project: projectId,
      title: title.trim(),
      description: description || '',
      priority: priority || 'Medium',
      assignee: assigneeId || null,
      dueDate: dueDate || null,
      status: 'To Do'
    });

    await task.save();

    const userObj = await User.findById(req.user.id);
    const activity = await new ActivityLog({
      project: projectId,
      user: req.user.id,
      action: 'CREATED_TASK',
      details: `${userObj?.name} created task "${task.title}"`
    }).save();

    const populatedTask = await Task.findById(task._id).populate('assignee', 'name email avatarUrl');

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${projectId}`).emit('taskCreated', { task: populatedTask, activity });
    }

    res.status(201).json(populatedTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Update Task Status / Assignee / Fields
router.put('/:id', auth, async (req, res) => {
  try {
    const { status, title, description, priority, assigneeId, dueDate } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (!(await isProjectMember(task.project, req.user.id))) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    const prevStatus = task.status;

    if (status) task.status = status;
    if (title) task.title = title.trim();
    if (description !== undefined) task.description = description;
    if (priority) task.priority = priority;
    if (assigneeId !== undefined) task.assignee = assigneeId || null;
    if (dueDate !== undefined) task.dueDate = dueDate || null;

    await task.save();

    const userObj = await User.findById(req.user.id);
    let logMsg = `${userObj?.name} updated task "${task.title}"`;
    if (status && status !== prevStatus) {
      logMsg = `${userObj?.name} moved task "${task.title}" to ${status}`;
    }

    const activity = await new ActivityLog({
      project: task.project,
      user: req.user.id,
      action: 'UPDATED_TASK',
      details: logMsg
    }).save();

    const populatedTask = await Task.findById(task._id).populate('assignee', 'name email avatarUrl');

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task.project}`).emit('taskUpdated', { task: populatedTask, activity });
    }

    res.json(populatedTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Task
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (!(await isProjectMember(task.project, req.user.id))) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    const projectId = task.project;
    const title = task.title;

    await Task.deleteOne({ _id: task._id });
    await Comment.deleteMany({ task: task._id });

    const userObj = await User.findById(req.user.id);
    const activity = await new ActivityLog({
      project: projectId,
      user: req.user.id,
      action: 'DELETED_TASK',
      details: `${userObj?.name} deleted task "${title}"`
    }).save();

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${projectId}`).emit('taskDeleted', { taskId: req.params.id, activity });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Task Comments
router.get('/:id/comments', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (!(await isProjectMember(task.project, req.user.id))) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    const comments = await Comment.find({ task: req.params.id })
      .sort({ createdAt: 1 })
      .populate('user', 'name email avatarUrl');
    res.json(comments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Task Comment
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (!(await isProjectMember(task.project, req.user.id))) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    const comment = new Comment({
      task: task._id,
      user: req.user.id,
      text: text.trim()
    });

    await comment.save();

    const populated = await Comment.findById(comment._id).populate('user', 'name email avatarUrl');

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task.project}`).emit('commentAdded', { taskId: task._id.toString(), comment: populated });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
