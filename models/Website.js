const mongoose = require('mongoose');

const websiteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  imageUrl: { type: String, default: '' },
  liveUrl: { type: String, default: '' },
  githubUrl: { type: String, default: '' },
  tags: [{ type: String }],
  category: { type: String, enum: ['website', 'logo', 'video', 'other'], default: 'website' },
  viewCount: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Website', websiteSchema);
