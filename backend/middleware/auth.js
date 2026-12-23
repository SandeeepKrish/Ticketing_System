const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verifies the JWT and loads the CURRENT user from the database on every request,
// so deactivated users lose access immediately.
exports.protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ message: 'Authentication required' });
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).populate('department', 'name');
    if (!user || !user.isActive) return res.status(401).json({ message: 'Account not found or deactivated' });
    if ((decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    req.user = user;
    next();
  } catch (e) {
    res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
};

exports.adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Administrator access required' });
};
