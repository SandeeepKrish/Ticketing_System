const EesbEntry = require('../models/EesbEntry');
const Counter = require('../models/Counter');
const asyncHandler = require('../utils/asyncHandler');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Seeded from the uploaded "Error Solutions" Excel sheet.
// Sensitive AnyDesk passwords are intentionally redacted so secrets are never committed to Git.
const DEFAULT_EESB_ENTRIES = [
  {
    no: 1,
    errorProblem: 'Who created the Sales Order, and how to check which person created the Sales Order?',
    errorCode: '',
    solution: [
      '1. Go to QAD and type 875.7.2.1',
      '2. Click on Sales Order Detail Browse',
      '3. Filter by Sales Order and fill in the Sales Order No.',
      '4. Scroll to the end',
      '5. You will see the Entry and the User Name',
    ].join('\n'),
  },
  {
    no: 2,
    errorProblem: 'Stock UOM is not showing in Evolve - creating error',
    errorCode: '',
    solution: [
      '1. Go to Items',
      '2. Filter the Item Code',
      '3. Click on Edit option',
      '4. Choose Inventory Data',
      '5. Select Site 1001A',
      '6. You will see Item UOM is Blank',
      '7. Search No. and Save',
      '8. Error resolved',
    ].join('\n'),
  },
  {
    no: 3,
    errorProblem: 'There is no location found of Supplier Code: V00907 Unit',
    errorCode: '',
    solution: [
      '1. Go to QAD and search Location Maintenance',
      '2. Enter the Site, then the code that shows the error',
      '3. After that, click Next',
      '4. The Description entered is the Supplier Name, and you can get it',
      '5. Go to Purchase Request',
      '6. Under Supplier Code, paste the code and copy the name',
      '7. Click Sent / Next -> Next -> Next',
      '8. Then Save',
      '9. Then press Back, Back, Back',
    ].join('\n'),
  },
  {
    no: 4,
    errorProblem: 'Message not found 240',
    errorCode: '240',
    solution: 'Meaning: Stock is not available at the particular location (e.g. in Packsul). Move the stock from the available location to the given location.',
  },
  {
    no: 5,
    errorProblem: 'Gate scanning does not work in plant 1',
    errorCode: '8008, 8080',
    solution: [
      '1. Open AnyDesk and enter the Plant 1 AnyDesk ID (ask administrator for ID/password).',
      '2. Log in to the Administrator account (password available from your admin).',
      '3. Go to D: drive and open the aliter scanner folder.',
      '4. Open this folder with CMD and run: python scan.py',
      '5. Once done, log out from Administrator and close AnyDesk.',
    ].join('\n'),
  },
  {
    no: 6,
    errorProblem: 'Gate scanning does not work in plant 2',
    errorCode: '8008, 8080',
    solution: [
      '1. Open AnyDesk and enter the Plant 2 AnyDesk ID (ask administrator for ID/password).',
      '2. Log in to the Administrator account (password available from your admin).',
      '3. Go to D: drive and open the aliter scanner folder.',
      '4. Open this folder with CMD and run: python scan.py',
      '5. Once done, log out from Administrator and close AnyDesk.',
    ].join('\n'),
  },
  {
    no: 7,
    errorProblem: 'Server not Respond. Please contact to your administrator',
    errorCode: '',
    solution: [
      '1. Identify which plant the error occurs in (Plant 1 or Plant 2).',
      '2. Connect via AnyDesk and switch to the Administrator account (credentials from admin).',
      '3. Check Windows Firewall settings (allow required ports rather than leaving firewall off permanently).',
      '4. If it still does not work, restart the server twice from the server room.',
    ].join('\n'),
  },
  {
    no: 8,
    errorProblem: 'Tax Usage is not showing in line items',
    errorCode: '',
    solution: [
      '1. Go to QAD -> search Purchase Order Maintenance.',
      '2. Enter the PO number, then click Next.',
      '3. Enter the Supplier Code (confirm with the purchase person) and click Next.',
      '4. Enter the Site and click Next.',
      '5. Check if Tax Class is filled, then click Next -> Next.',
      '6. In the dialog box, fill the Tax Usage as confirmed by the purchase person.',
      '7. Click Next three times until you reach Item Number.',
      '8. Enter the Item Number, click Next, then enter the PO Qty as per the original PO.',
      '9. Click Next -> Next -> Next, then Back -> Back -> Back and close the tab in QAD.',
    ].join('\n'),
  },
];

let seededCheckDone = false;
async function ensureDefaultEntries() {
  if (seededCheckDone) return;
  const count = await EesbEntry.countDocuments();
  if (count === 0) {
    for (const row of DEFAULT_EESB_ENTRIES) {
      await EesbEntry.updateOne({ no: row.no }, { $setOnInsert: row }, { upsert: true });
    }
    const maxDoc = await EesbEntry.findOne().sort({ no: -1 }).select('no').lean();
    if (maxDoc?.no) {
      await Counter.findByIdAndUpdate('eesb', { $max: { seq: maxDoc.no } }, { upsert: true });
    }
  }
  seededCheckDone = true;
}

async function nextEntryNo() {
  const maxDoc = await EesbEntry.findOne().sort({ no: -1 }).select('no').lean();
  const minSeq = maxDoc?.no || 0;
  await Counter.updateOne({ _id: 'eesb', seq: { $lt: minSeq } }, { $set: { seq: minSeq } });
  const c = await Counter.findByIdAndUpdate('eesb', { $inc: { seq: 1 } }, { new: true, upsert: true });
  return c.seq;
}

const canAccessEesb = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  if (Array.isArray(req.user?.allowedMenus) && req.user.allowedMenus.includes('eesb')) return next();
  return res.status(403).json({ message: 'You do not have access to EESB' });
};

exports.canAccessEesb = canAccessEesb;
exports.DEFAULT_EESB_ENTRIES = DEFAULT_EESB_ENTRIES;

exports.list = asyncHandler(async (req, res) => {
  await ensureDefaultEntries();
  const q = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  const filter = {};
  if (q) {
    const r = new RegExp(esc(q), 'i');
    const or = [{ errorProblem: r }, { errorCode: r }, { solution: r }];
    const num = Number(q);
    if (Number.isInteger(num) && num > 0) or.push({ no: num });
    filter.$or = or;
  }
  const [entries, maxDoc] = await Promise.all([
    EesbEntry.find(filter)
      .populate('createdBy', 'name username')
      .populate('updatedBy', 'name username')
      .sort({ no: 1 })
      .lean(),
    EesbEntry.findOne().sort({ no: -1 }).select('no').lean(),
  ]);
  res.json({ entries, nextNo: (maxDoc?.no || 0) + 1 });
});

exports.create = asyncHandler(async (req, res) => {
  await ensureDefaultEntries();
  const { errorProblem, errorCode, solution } = req.body;
  const no = await nextEntryNo();
  const entry = await EesbEntry.create({
    no,
    errorProblem: errorProblem.trim(),
    errorCode: (errorCode || '').trim(),
    solution: solution.trim(),
    createdBy: req.user._id,
    updatedBy: req.user._id,
  });
  const populated = await EesbEntry.findById(entry._id)
    .populate('createdBy', 'name username')
    .populate('updatedBy', 'name username')
    .lean();
  res.status(201).json({ entry: populated });
});

exports.update = asyncHandler(async (req, res) => {
  const entry = await EesbEntry.findById(req.params.id);
  if (!entry) return res.status(404).json({ message: 'EESB entry not found' });
  if (req.body.errorProblem !== undefined) entry.errorProblem = req.body.errorProblem.trim();
  if (req.body.errorCode !== undefined) entry.errorCode = req.body.errorCode.trim();
  if (req.body.solution !== undefined) entry.solution = req.body.solution.trim();
  entry.updatedBy = req.user._id;
  await entry.save();
  const populated = await EesbEntry.findById(entry._id)
    .populate('createdBy', 'name username')
    .populate('updatedBy', 'name username')
    .lean();
  res.json({ entry: populated });
});

exports.remove = asyncHandler(async (req, res) => {
  const entry = await EesbEntry.findById(req.params.id);
  if (!entry) return res.status(404).json({ message: 'EESB entry not found' });
  await entry.deleteOne();
  res.json({ message: 'EESB entry deleted' });
});
