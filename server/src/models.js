import mongoose from 'mongoose';

const wholeNumber = { validator: Number.isInteger, message: '{PATH} must be a whole number' };
const count = { type: Number, required: true, validate: wholeNumber };

const componentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80, unique: true },
  category: { type: String, required: true, trim: true, maxlength: 40 },
  total: { ...count, min: 1 },
  available: { ...count, min: 0 },
}, { timestamps: true });

const loanSchema = new mongoose.Schema({
  component: { type: mongoose.Schema.Types.ObjectId, ref: 'Component', required: true },
  student: { type: String, required: true, trim: true, maxlength: 80 },
  rollNo: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
  quantity: { ...count, min: 1 },
  dueDate: { type: Date, required: true },
  returnedAt: { type: Date, default: null },
}, { timestamps: true });

export const Component = mongoose.model('Component', componentSchema);
export const Loan = mongoose.model('Loan', loanSchema);
