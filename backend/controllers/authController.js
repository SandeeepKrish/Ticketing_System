const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const sign = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, tv: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

exports.login = asyncHandler(async (req, res) => {
  const username = String(req.body.username).trim().toLowerCase();
  const user = await User.findOne({ username }).select('+password').populate('department', 'name');
  // Same message for unknown user / wrong password to avoid user enumeration.
  if (!user || !(await user.comparePassword(String(req.body.password)))) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }
  if (!user.isActive) return res.status(403).json({ message: 'Your account has been deactivated. Contact the administrator.' });
  user.lastLogin = new Date();
  await user.save();
  res.json({ token: sign(user), user });
});

exports.logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.json({ message: 'Logged out' });
});

exports.me = (req, res) => res.json({ user: req.user });

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  if (req.body.currentPassword === req.body.newPassword) {
    return res.status(400).json({ message: 'New password must be different from the current password' });
  }
  user.password = req.body.newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  res.json({ message: 'Password changed successfully', token: sign(user) });
});
