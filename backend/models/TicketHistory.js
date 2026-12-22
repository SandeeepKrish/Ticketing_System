const mongoose = require('mongoose');
const { STATUSES } = require('../utils/constants');

const historySchema = new mongoose.Schema(
  {
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    action: { type: String, enum: ['created', 'status_change', 'assigned', 'updated'], required: true },
    fromStatus: { type: String, enum: [...STATUSES, null], default: null },
    toStatus: { type: String, enum: [...STATUSES, null], default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    remarks: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);
historySchema.index({ createdAt: -1 });

module.exports = mongoose.model('TicketHistory', historySchema);
