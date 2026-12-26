// Usage:  npm run seed                 -> creates departments + admin if missing
//         npm run seed:reset-admin     -> also resets the admin password to ADMIN_PASSWORD
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Department = require('../models/Department');
const SopCategory = require('../models/SopCategory');
const EesbEntry = require('../models/EesbEntry');
const Counter = require('../models/Counter');
const { DEFAULT_SOP_BOXES } = require('../controllers/sopController');
const { DEFAULT_EESB_ENTRIES } = require('../controllers/eesbController');

const DEPARTMENTS = ['IT', 'Maintenance', 'ACC & FIN', 'Production', 'Security', 'HR', 'Management', 'Assembly'];

(async () => {
  try {
    await connectDB();

    for (const name of DEPARTMENTS) {
      const res = await Department.updateOne({ name }, { $setOnInsert: { name, isActive: true } }, { upsert: true });
      if (res.upsertedCount) console.log(`+ Department created: ${name}`);
    }

    for (const box of DEFAULT_SOP_BOXES) {
      const res = await SopCategory.updateOne({ name: box.name }, { $setOnInsert: { ...box, isActive: true } }, { upsert: true });
      if (res.upsertedCount) console.log(`+ SOP box created: ${box.name}`);
    }

    for (const row of DEFAULT_EESB_ENTRIES) {
      const res = await EesbEntry.updateOne({ no: row.no }, { $setOnInsert: row }, { upsert: true });
      if (res.upsertedCount) console.log(`+ EESB entry created: #${row.no}`);
    }
    await Counter.findByIdAndUpdate('eesb', { $max: { seq: DEFAULT_EESB_ENTRIES.length } }, { upsert: true });

    const username = (process.env.ADMIN_USERNAME || 'Admin').toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!password) throw new Error('ADMIN_PASSWORD is not set in backend/.env');

    const existing = await User.findOne({ username });
    if (!existing) {
      await User.create({ name: 'Administrator', username, password, role: 'admin' }); // hashed by the model hook
      console.log(`+ Admin created (username: ${username})`);
    } else if (process.argv.includes('--reset-password')) {
      existing.password = password;
      existing.isActive = true;
      await existing.save();
      console.log('~ Admin password reset');
    } else {
      console.log('Admin already exists - skipped');
    }
  } catch (e) {
    console.error('Seeding failed:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
