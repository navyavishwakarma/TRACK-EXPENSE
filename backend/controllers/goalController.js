import Goal from '../models/goalModel.js';

const buildGoalSummary = (goal) => {
  const targetAmount = Number(goal.targetAmount || 0);
  const savedAmount = Number(goal.savedAmount || 0);
  const remainingAmount = Math.max(targetAmount - savedAmount, 0);
  const progressPercent = targetAmount > 0 ? Math.min(Math.round((savedAmount / targetAmount) * 100), 100) : 0;

  return {
    ...goal.toObject(),
    remainingAmount,
    progressPercent,
  };
};

export const createGoal = async (req, res) => {
  const userId = req.user._id;
  const { name, targetAmount, savedAmount = 0, deadline, notes, status = 'active' } = req.body;

  try {
    if (!name || !targetAmount) {
      return res.status(400).json({ success: false, message: 'Goal name and target amount are required.' });
    }

    const goal = await Goal.create({
      userId,
      name,
      targetAmount: Number(targetAmount),
      savedAmount: Number(savedAmount),
      deadline: deadline ? new Date(deadline) : null,
      notes,
      status,
    });

    res.status(201).json({ success: true, message: 'Goal created successfully.', data: buildGoalSummary(goal) });
  } catch (error) {
    console.error('Create goal error:', error);
    res.status(500).json({ success: false, message: 'Server error while creating goal.' });
  }
};

export const getGoals = async (req, res) => {
  const userId = req.user._id;

  try {
    const goals = await Goal.find({ userId }).sort({ createdAt: -1 });
    const goalsWithSummary = goals.map(buildGoalSummary);
    res.json({ success: true, data: goalsWithSummary });
  } catch (error) {
    console.error('Get goals error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching goals.' });
  }
};

export const updateGoal = async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  try {
    const goal = await Goal.findOneAndUpdate(
      { _id: id, userId },
      { ...req.body, deadline: req.body.deadline ? new Date(req.body.deadline) : null },
      { new: true }
    );

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found.' });
    }

    res.json({ success: true, message: 'Goal updated successfully.', data: buildGoalSummary(goal) });
  } catch (error) {
    console.error('Update goal error:', error);
    res.status(500).json({ success: false, message: 'Server error while updating goal.' });
  }
};

export const deleteGoal = async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  try {
    const goal = await Goal.findOneAndDelete({ _id: id, userId });

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found.' });
    }

    res.json({ success: true, message: 'Goal deleted successfully.' });
  } catch (error) {
    console.error('Delete goal error:', error);
    res.status(500).json({ success: false, message: 'Server error while deleting goal.' });
  }
};

export const addContribution = async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;
  const { amount, note = '' } = req.body;

  try {
    const goal = await Goal.findOne({ _id: id, userId });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found.' });
    }

    const contributionAmount = Number(amount);
    if (!contributionAmount || contributionAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Contribution amount must be greater than zero.' });
    }

    goal.contributions.unshift({ amount: contributionAmount, note, date: new Date() });
    goal.savedAmount = Number(goal.savedAmount || 0) + contributionAmount;
    if (goal.savedAmount >= goal.targetAmount) {
      goal.status = 'completed';
    }
    await goal.save();

    res.json({ success: true, message: 'Contribution added successfully.', data: buildGoalSummary(goal) });
  } catch (error) {
    console.error('Add contribution error:', error);
    res.status(500).json({ success: false, message: 'Server error while adding contribution.' });
  }
};
