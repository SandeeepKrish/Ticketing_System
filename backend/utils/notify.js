const Notification = require('../models/Notification');
const User = require('../models/User');

// Notifications must never break the main request, so failures are swallowed.
async function notify(userIds, { title, message, ticket }) {
  try {
    const ids = [...new Set(userIds.filter(Boolean).map(String))];
    if (!ids.length) return;
    await Notification.insertMany(ids.map((user) => ({ user, title, message, ticket })));
  } catch (e) {
    console.error('Notification error:', e.message);
  }
}

async function notifyAdmins(payload, excludeId) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  return notify(admins.map((a) => a._id).filter((id) => String(id) !== String(excludeId)), payload);
}

async function notifyDepartment(departmentId, payload, excludeIds = []) {
  if (!departmentId) return;
  const exclude = new Set((Array.isArray(excludeIds) ? excludeIds : [excludeIds]).filter(Boolean).map(String));
  const members = await User.find({ role: 'user', department: departmentId, isActive: true }).select('_id').lean();
  return notify(members.map((m) => m._id).filter((id) => !exclude.has(String(id))), payload);
}

module.exports = { notify, notifyAdmins, notifyDepartment };
