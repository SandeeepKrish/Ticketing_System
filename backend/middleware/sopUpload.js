const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const sopUploadDir = path.join(__dirname, '..', 'uploads', 'sop');
fs.mkdirSync(sopUploadDir, { recursive: true });

const ALLOWED_EXT = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.png', '.jpg', '.jpeg', '.webp', '.txt']);
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'application/octet-stream', // some browsers send this for Office files
]);

const sopUpload = multer({
  storage: multer.diskStorage({
    destination: sopUploadDir,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 }, // max 10 MB per SOP document
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = !file.mimetype || ALLOWED_MIME.has(file.mimetype);
    if (ALLOWED_EXT.has(ext) && mimeOk) return cb(null, true);
    const err = new Error('File type not allowed. Upload PDF, Word, Excel, PowerPoint, Image, or TXT.');
    err.status = 400;
    cb(err);
  },
});

const removeSopFile = (file) => {
  if (file?.path) fs.unlink(file.path, () => {});
};

const removeSopFilename = (filename) => {
  if (!filename) return;
  const safe = path.basename(filename);
  fs.unlink(path.join(sopUploadDir, safe), () => {});
};

module.exports = { sopUpload, sopUploadDir, removeSopFile, removeSopFilename };
