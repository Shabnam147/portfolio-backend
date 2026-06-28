const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const Contact = require('../models/Contact');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');

const createTransporter = () => nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
});

// Public: Send contact message
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message, sessionId } = req.body;
    if (!name || !email || !message)
      return res.status(400).json({ success: false, message: 'Name, email and message are required' });

    const contact = await Contact.create({ name, email, subject, message });

    await Activity.create({
      type: 'contact_form',
      referenceTitle: `Contact from ${name}`,
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
      sessionId: sessionId || ''
    });

    // Send email notification
    try {
      const transporter = createTransporter();
      await transporter.sendMail({
        from: process.env.GMAIL_USER,
        to: process.env.GMAIL_USER,
        subject: `📩 New Portfolio Contact: ${subject || 'No Subject'} – from ${name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
            <h2 style="color: #6366f1;">New Contact Form Submission</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px; font-weight: bold; color: #555;">Name:</td><td style="padding: 8px;">${name}</td></tr>
              <tr style="background:#f9f9f9"><td style="padding: 8px; font-weight: bold; color: #555;">Email:</td><td style="padding: 8px;"><a href="mailto:${email}">${email}</a></td></tr>
              <tr><td style="padding: 8px; font-weight: bold; color: #555;">Subject:</td><td style="padding: 8px;">${subject || 'N/A'}</td></tr>
            </table>
            <div style="margin-top: 16px; padding: 16px; background: #f4f4f4; border-radius: 6px;">
              <p style="font-weight: bold; color: #555; margin: 0 0 8px;">Message:</p>
              <p style="margin: 0; line-height: 1.6;">${message}</p>
            </div>
            <p style="margin-top: 16px; font-size: 12px; color: #999;">Sent from your portfolio website</p>
          </div>
        `
      });
    } catch (emailErr) {
      console.error('Email send failed:', emailErr.message);
      // Still return success — message saved to DB
    }

    res.status(201).json({ success: true, message: 'Message sent successfully!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin: Get all messages
router.get('/', protect, async (req, res) => {
  try {
    const messages = await Contact.find().sort({ createdAt: -1 });
    res.json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin: Mark as read
router.put('/:id/read', protect, async (req, res) => {
  try {
    await Contact.findByIdAndUpdate(req.params.id, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin: Delete message
router.delete('/:id', protect, async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
