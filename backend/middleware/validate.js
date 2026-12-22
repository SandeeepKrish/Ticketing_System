const { validationResult } = require('express-validator');
const { removeFiles } = require('./upload');

module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  removeFiles(req.files); // don't keep uploads from a rejected request
  res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
};
