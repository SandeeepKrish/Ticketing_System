const mongoose = require('mongoose');

const sopDocumentSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'SopCategory', required: true, index: true },
    title: { type: String, required: [true, 'SOP title is required'], trim: true, maxlength: 160 },
    version: { type: String, trim: true, maxlength: 20, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    mimetype: { type: String, default: '' },
    size: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

sopDocumentSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model('SopDocument', sopDocumentSchema);
