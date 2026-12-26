const User = require('../models/User');
const Ticket = require('../models/Ticket');
const asyncHandler = require('../utils/asyncHandler');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const str = (v) => (typeof v === 'string' ? v : '');
const FIELDS = ['name', 'email', 'role', 'department', 'designation', 'phone', 'isActive', 'allowedMenus'];
const { DEFAULT_USER_MENUS, USER_MENUS } = require('../utils/constants');
const normalizeMenus = (v) => [...new Set((Array.isArray(v) ? v : DEFAULT_USER_MENUS).filter((m) => USER_MENUS.includes(m)))];

exports.list = asyncHandler(async (req, res) => {
  const q = req.query;
  const f = {};
  if (['admin', 'user'].includes(q.role)) f.role = q.role;
  if (str(q.department)) f.department = q.department;
  if (q.isActive === 'true' || q.isActive === 'false') f.isActive = q.isActive === 'true';
  if (str(q.search)) {
    const r = new RegExp(esc(q.search.trim()), 'i');
    f.$or = [{ name: r }, { username: r }, { email: r }];
  }
  const users = await User.find(f).populate('department', 'name').sort({ name: 1 });
  res.json({ users });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, username, password, email, role, department, designation, phone, allowedMenus } = req.body;
  const user = await User.create({
    name, username, password, email, role,
    department: department || null,
    designation, phone,
    allowedMenus: role === 'admin' ? [...USER_MENUS] : normalizeMenus(allowedMenus),
  });
  res.status(201).json({ user: await user.populate('department', 'name') });
});

exports.get = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).populate('department', 'name');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user });
});

exports.update = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const self = String(user._id) === String(req.user._id);
  if (self && (req.body.isActive === false || (req.body.role && req.body.role !== user.role))) {
    return res.status(400).json({ message: 'You cannot deactivate or change the role of your own account' });
  }
  FIELDS.forEach((k) => {
    if (req.body[k] === undefined) return;
    if (k === 'department') user[k] = req.body[k] || null;
    else if (k === 'allowedMenus') user[k] = normalizeMenus(req.body[k]);
    else user[k] = req.body[k];
  });
  if (user.role === 'admin') user.allowedMenus = [...USER_MENUS];
  if (req.body.password) {
    user.password = req.body.password; // admin password reset (re-hashed by the model hook)
    user.tokenVersion = (user.tokenVersion || 0) + 1; // immediately revoke all existing sessions
  } else if (req.body.isActive === false) {
    user.tokenVersion = (user.tokenVersion || 0) + 1; // revoke old tokens even if reactivated later
  }
  await user.save();
  res.json({ user: await user.populate('department', 'name') });
});

// Default: deactivate (keeps ticket history intact). ?permanent=true deletes only if the user has no tickets.
exports.remove = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (String(user._id) === String(req.user._id)) return res.status(400).json({ message: 'You cannot delete your own account' });

  if (req.query.permanent === 'true') {
    const used = await Ticket.exists({ $or: [{ createdBy: user._id }, { assignedTo: user._id }] });
    if (used) return res.status(400).json({ message: 'This user is linked to tickets and cannot be deleted. Deactivate the account instead.' });
    await user.deleteOne();
    return res.json({ message: 'User deleted' });
  }
  user.isActive = false;
  await user.save();
  res.json({ message: 'User deactivated', user });
});
