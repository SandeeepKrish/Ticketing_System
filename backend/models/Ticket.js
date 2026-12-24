const mongoose = require('mongoose');
const { STATUSES, PRIORITIES } = require('../utils/constants');

const ticketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true },
    subject: { type: String, required: [true, 'Subject is required'], trim: true, maxlength: 200 },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 5000 },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Open' },
    previousStatus: { type: String, enum: [...STATUSES, null], default: null },
    attachments: [
      {
        originalName: String,
        filename: String,
        mimetype: String,
        size: Number,
        _id: false,
      },
    ],
    resolvedAt: Date,
    closedAt: Date,
  },
  { timestamps: true }
);

ticketSchema.index({ status: 1, department: 1 });
ticketSchema.index({ createdBy: 1, createdAt: -1 });
ticketSchema.index({ assignedTo: 1, createdAt: -1 });
ticketSchema.index({ priority: 1 });
ticketSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);
