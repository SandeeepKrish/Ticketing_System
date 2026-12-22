const Counter = require('../models/Counter');

// Atomic, collision-free sequential ticket IDs: TKT-000001, TKT-000002, ...
module.exports = async function nextTicketId() {
  const c = await Counter.findByIdAndUpdate('ticket', { $inc: { seq: 1 } }, { new: true, upsert: true });
  return `TKT-${String(c.seq).padStart(6, '0')}`;
};
