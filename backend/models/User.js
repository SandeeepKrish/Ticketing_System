const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { DEFAULT_USER_MENUS, USER_MENUS } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 100 },
    username: { type: String, required: [true, 'Username is required'], unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 50 },
    email: { type: String, trim: true, lowercase: true, default: '' },
    password: { type: String, required: [true, 'Password is required'], minlength: [8, 'Password must be at least 8 characters'], select: false },
    role: { type: String, enum: ['admin', 'user'], default: 'user', index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
    designation: { type: String, trim: true, maxlength: 100, default: '' },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    allowedMenus: { type: [String], enum: USER_MENUS, default: () => [...DEFAULT_USER_MENUS] },
    tokenVersion: { type: Number, default: 0 },
    lastLogin: Date,
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
