const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt']);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    // Random names: the original file name is never used on disk (prevents path tricks / overwrites).
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.has(path.extname(file.originalname).toLowerCase())) return cb(null, true);
    const err = new Error('File type not allowed. Use images, PDF, Word, Excel, CSV or TXT.');
    err.status = 400;
    cb(err);
  },
});

const removeFiles = (files = []) => files.forEach((f) => fs.unlink(f.path, () => {}));

module.exports = { upload, uploadDir, removeFiles };
