const path = require('path');
const fs = require('fs');
const SopCategory = require('../models/SopCategory');
const SopDocument = require('../models/SopDocument');
const asyncHandler = require('../utils/asyncHandler');
const { sopUploadDir, removeSopFile, removeSopFilename } = require('../middleware/sopUpload');

const DEFAULT_SOP_BOXES = [
  { name: 'Gate SOP', description: 'Entry, exit, visitor pass, and vehicle security procedures', color: 'sky', order: 1 },
  { name: 'GRIN SOP', description: 'Goods Receipt and Inspection Note documentation steps', color: 'indigo', order: 2 },
  { name: 'Assembly SOP', description: 'Standard work instructions for assembly operations', color: 'brand', order: 3 },
  { name: 'Production SOP', description: 'Manufacturing workflow, quality checks, and line guidelines', color: 'emerald', order: 4 },
  { name: 'Inward SOP', description: 'Material inward checking, logging, and store handover', color: 'amber', order: 5 },
  { name: 'Account SOP', description: 'Billing, invoicing, reconciliation, and finance policies', color: 'purple', order: 6 },
  { name: 'Sales SOP', description: 'Order processing, quotation, and customer coordination', color: 'rose', order: 7 },
  { name: 'Marketing SOP', description: 'Branding, campaigns, inquiries, and outreach procedures', color: 'slate', order: 8 },
];

let seededCheckDone = false;
async function ensureDefaultCategories() {
  if (seededCheckDone) return;
  const count = await SopCategory.countDocuments();
  if (count === 0) {
    for (const box of DEFAULT_SOP_BOXES) {
      await SopCategory.updateOne({ name: box.name }, { $setOnInsert: { ...box, isActive: true } }, { upsert: true });
    }
  }
  seededCheckDone = true;
}

const canAccessSop = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  if (Array.isArray(req.user?.allowedMenus) && req.user.allowedMenus.includes('utkpl_sop')) return next();
  return res.status(403).json({ message: 'You do not have access to UTKPL SOP' });
};

exports.canAccessSop = canAccessSop;

exports.listCategories = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();
  const isAdmin = req.user.role === 'admin';
  const filter = isAdmin ? {} : { isActive: true };
  const [categories, counts] = await Promise.all([
    SopCategory.find(filter).sort({ order: 1, name: 1 }).lean(),
    SopDocument.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({
    categories: categories.map((c) => ({ ...c, docCount: map[String(c._id)] || 0 })),
  });
});

exports.createCategory = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();
  const { name, description, color } = req.body;
  const maxOrder = await SopCategory.findOne().sort({ order: -1 }).select('order').lean();
  const category = await SopCategory.create({
    name: name.trim(),
    description: description || '',
    color: color || 'brand',
    order: (maxOrder?.order || 0) + 1,
    createdBy: req.user._id,
  });
  res.status(201).json({ category: { ...category.toObject(), docCount: 0 } });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const cat = await SopCategory.findById(req.params.id);
  if (!cat) return res.status(404).json({ message: 'SOP box not found' });
  ['name', 'description', 'color', 'isActive'].forEach((k) => {
    if (req.body[k] !== undefined) cat[k] = typeof req.body[k] === 'string' ? req.body[k].trim() : req.body[k];
  });
  await cat.save();
  const docCount = await SopDocument.countDocuments({ category: cat._id, isActive: true });
  res.json({ category: { ...cat.toObject(), docCount } });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const cat = await SopCategory.findById(req.params.id);
  if (!cat) return res.status(404).json({ message: 'SOP box not found' });
  const docCount = await SopDocument.countDocuments({ category: cat._id, isActive: true });
  if (docCount > 0) {
    return res.status(400).json({ message: `This SOP box contains ${docCount} uploaded file${docCount === 1 ? '' : 's'}. Delete the files first before removing the box.` });
  }
  await SopDocument.deleteMany({ category: cat._id });
  await cat.deleteOne();
  res.json({ message: 'SOP box deleted' });
});

exports.listDocuments = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const cat = await SopCategory.findOne(isAdmin ? { _id: req.params.id } : { _id: req.params.id, isActive: true }).lean();
  if (!cat) return res.status(404).json({ message: 'SOP box not found' });
  const documents = await SopDocument.find({ category: cat._id, isActive: true })
    .populate('uploadedBy', 'name username')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ category: cat, documents });
});

exports.uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please attach an SOP file' });
  const cat = await SopCategory.findById(req.params.id);
  if (!cat) {
    removeSopFile(req.file);
    return res.status(404).json({ message: 'SOP box not found' });
  }
  const title = (req.body.title || path.parse(req.file.originalname).name).trim().slice(0, 160);
  const doc = await SopDocument.create({
    category: cat._id,
    title,
    version: (req.body.version || '').trim().slice(0, 20),
    description: (req.body.description || '').trim().slice(0, 500),
    originalName: req.file.originalname,
    filename: req.file.filename,
    mimetype: req.file.mimetype || 'application/octet-stream',
    size: req.file.size,
    uploadedBy: req.user._id,
  });
  const populated = await SopDocument.findById(doc._id).populate('uploadedBy', 'name username').lean();
  res.status(201).json({ document: populated });
});

exports.getDocument = asyncHandler(async (req, res) => {
  const doc = await SopDocument.findOne({ _id: req.params.docId, isActive: true })
    .populate('category', 'name color isActive')
    .populate('uploadedBy', 'name username')
    .lean();
  if (!doc) return res.status(404).json({ message: 'SOP document not found' });
  if (req.user.role !== 'admin' && !doc.category?.isActive) {
    return res.status(404).json({ message: 'SOP document not found' });
  }
  res.json({ document: doc });
});

exports.deleteDocument = asyncHandler(async (req, res) => {
  const doc = await SopDocument.findById(req.params.docId);
  if (!doc) return res.status(404).json({ message: 'SOP document not found' });
  removeSopFilename(doc.filename);
  await doc.deleteOne();
  res.json({ message: 'SOP document deleted' });
});

const INLINE_MIME = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
};

exports.serveDocument = asyncHandler(async (req, res) => {
  const doc = await SopDocument.findOne({ _id: req.params.docId, isActive: true }).lean();
  if (!doc) return res.status(404).json({ message: 'SOP document not found' });
  if (req.user.role !== 'admin') {
    const cat = await SopCategory.findOne({ _id: doc.category, isActive: true }).select('_id').lean();
    if (!cat) return res.status(404).json({ message: 'SOP document not found' });
  }
  const safeName = path.basename(doc.filename);
  const filePath = path.join(sopUploadDir, safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'SOP file is missing on server. Please ask the administrator to re-upload it.' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.query.mode === 'download') {
    return res.download(filePath, doc.originalName);
  }
  const ext = path.extname(doc.originalName).toLowerCase();
  const mime = INLINE_MIME[ext] || doc.mimetype || 'application/octet-stream';
  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
  res.sendFile(filePath);
});

exports.DEFAULT_SOP_BOXES = DEFAULT_SOP_BOXES;
