const Department = require('../models/Department');
const Ticket = require('../models/Ticket');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const admin = req.user.role === 'admin';
  const f = {};
  if (!admin || req.query.active === 'true') f.isActive = true;
  const departments = await Department.find(f).sort({ name: 1 }).lean();
  if (admin) {
    const counts = await Ticket.aggregate([{ $group: { _id: '$department', n: { $sum: 1 } } }]);
    const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    departments.forEach((d) => (d.ticketCount = map[String(d._id)] || 0));
  }
  res.json({ departments });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, code, description } = req.body;
  const department = await Department.create({ name, code, description });
  res.status(201).json({ department });
});

exports.update = asyncHandler(async (req, res) => {
  const d = await Department.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Department not found' });
  ['name', 'code', 'description', 'isActive'].forEach((k) => {
    if (req.body[k] !== undefined) d[k] = req.body[k];
  });
  await d.save();
  res.json({ department: d });
});

// Departments are deactivated, never hard-deleted, so existing tickets keep their reference.
exports.remove = asyncHandler(async (req, res) => {
  const d = await Department.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Department not found' });
  d.isActive = false;
  await d.save();
  res.json({ message: 'Department deactivated', department: d });
});
