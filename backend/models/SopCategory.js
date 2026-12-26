const mongoose = require('mongoose');
const { SOP_COLORS } = require('../utils/constants');

const sopCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'SOP box name is required'], unique: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    color: { type: String, enum: SOP_COLORS, default: 'brand' },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SopCategory', sopCategorySchema);
