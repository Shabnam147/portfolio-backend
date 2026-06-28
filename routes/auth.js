const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Please provide email and password' });

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = signToken(user._id);
    res.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get current admin
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, user: req.user });
});

// Create new admin (only existing admin can do this)
router.post('/create-admin', protect, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'All fields required' });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ success: false, message: 'Email already in use' });

    const newAdmin = await User.create({ name, email, password, role: 'admin', createdBy: req.user._id });
    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      user: { id: newAdmin._id, name: newAdmin.name, email: newAdmin.email }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// List all admins
router.get('/admins', protect, async (req, res) => {
  try {
    const admins = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, admins });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Delete an admin
router.delete('/admins/:id', protect, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ success: false, message: "You can't delete yourself" });

    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Admin removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
