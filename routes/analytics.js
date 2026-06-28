const express = require('express');
const router = express.Router();
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');

// Track page visit (public)
router.post('/track', async (req, res) => {
  try {
    const { page, sessionId, duration } = req.body;
    await Activity.create({
      type: 'page_visit',
      page: page || '/',
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
      sessionId: sessionId || '',
      duration: duration || 0
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// Admin: Get analytics summary
router.get('/summary', protect, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [totalVisits, serviceViews, projectViews, contactForms, recentActivity, topPages, topServices] = await Promise.all([
      Activity.countDocuments({ type: 'page_visit', createdAt: { $gte: since } }),
      Activity.countDocuments({ type: 'service_view', createdAt: { $gte: since } }),
      Activity.countDocuments({ type: 'project_view', createdAt: { $gte: since } }),
      Activity.countDocuments({ type: 'contact_form', createdAt: { $gte: since } }),
      Activity.find({ createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(20),
      Activity.aggregate([
        { $match: { type: 'page_visit', createdAt: { $gte: since } } },
        { $group: { _id: '$page', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ]),
      Activity.aggregate([
        { $match: { type: 'service_view', createdAt: { $gte: since } } },
        { $group: { _id: '$referenceTitle', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ]),
    ]);

    // Visits per day for chart
    const visitsPerDay = await Activity.aggregate([
      { $match: { type: 'page_visit', createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      summary: { totalVisits, serviceViews, projectViews, contactForms },
      recentActivity,
      topPages,
      topServices,
      visitsPerDay
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
