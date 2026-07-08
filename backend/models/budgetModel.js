import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  categories: {
    type: [String],
    required: true,
    validate: {
      validator: (value) => Array.isArray(value) && value.length > 0,
      message: 'At least one category is required.',
    },
  },
  originalBudget: {
    type: Number,
    required: true,
    min: 0,
  },
  amountSpent: {
    type: Number,
    default: 0,
    min: 0,
  },
  amountRemaining: {
    type: Number,
    default: 0,
    min: 0,
  },
  period: {
    type: String,
    enum: ['weekly', 'monthly', 'yearly'],
    default: 'monthly',
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'paused'],
    default: 'active',
  },
}, {
  timestamps: true,
});

const Budget = mongoose.model('Budget', budgetSchema);

export default Budget;
