const express = require('express');
const router = express.Router();
const Website = require('../models/Website');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');

// Public: Get all websites
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const filter = category ? { category } : {};
    const websites = await Website.find(filter).sort({ featured: -1, createdAt: -1 });
    res.json({ success: true, websites });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Public: Track project view
router.post('/:id/view', async (req, res) => {
  try {
    const website = await Website.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } }, { new: true });
    if (!website) return res.status(404).json({ success: false, message: 'Project not found' });

    await Activity.create({
      type: 'project_view',
      referenceId: website._id,
      referenceTitle: website.title,
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
      sessionId: req.body.sessionId || ''
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin: Create website
router.post('/', protect, async (req, res) => {
  try {
    const website = await Website.create(req.body);
    res.status(201).json({ success: true, website });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin: Update website
router.put('/:id', protect, async (req, res) => {
  try {
    const website = await Website.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!website) return res.status(404).json({ success: false, message: 'Project not found' });
    res.json({ success: true, website });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin: Delete website
router.delete('/:id', protect, async (req, res) => {
  try {
    await Website.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
