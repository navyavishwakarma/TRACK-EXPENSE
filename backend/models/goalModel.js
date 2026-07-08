import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema({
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
  targetAmount: {
    type: Number,
    required: true,
    min: 0,
  },
  savedAmount: {
    type: Number,
    default: 0,
    min: 0,
  },
  deadline: {
    type: Date,
  },
  notes: {
    type: String,
    default: '',
    trim: true,
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'overdue'],
    default: 'active',
  },
  contributions: [
    {
      amount: {
        type: Number,
        required: true,
        min: 0,
      },
      note: {
        type: String,
        default: '',
        trim: true,
      },
      date: {
        type: Date,
        default: Date.now,
      },
    },
  ],
}, {
  timestamps: true,
});

const Goal = mongoose.model('Goal', goalSchema);

export default Goal;
