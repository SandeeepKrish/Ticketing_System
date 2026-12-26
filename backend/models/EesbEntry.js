const mongoose = require('mongoose');

const eesbEntrySchema = new mongoose.Schema(
  {
    no: { type: Number, required: true, unique: true, index: true },
    errorProblem: { type: String, required: [true, 'Error / Problem is required'], trim: true, maxlength: 500 },
    errorCode: { type: String, trim: true, maxlength: 100, default: '' },
    solution: { type: String, required: [true, 'Solution is required'], trim: true, maxlength: 5000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EesbEntry', eesbEntrySchema);
