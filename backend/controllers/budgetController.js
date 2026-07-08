import Budget from '../models/budgetModel.js';
import Expense from '../models/expenseModel.js';

const getCategoryNames = (budget) => {
  if (Array.isArray(budget.categories) && budget.categories.length > 0) {
    return budget.categories.map((category) => String(category).trim()).filter(Boolean);
  }

  if (budget.category) {
    return [String(budget.category).trim()].filter(Boolean);
  }

  return [];
};

const buildBudgetSummary = async (budget, userId) => {
  const categoryNames = getCategoryNames(budget);
  let spent = Number(budget.amountSpent || 0);

  if (categoryNames.length > 0) {
    const expenses = await Expense.find({
      userId,
      type: 'expense',
      category: { $in: categoryNames },
    });

    spent = expenses.reduce((total, expense) => total + Number(expense.amount || 0), 0);
  }

  const original = Number(budget.originalBudget || 0);
  const remaining = Math.max(original - spent, 0);
  const usagePercent = original > 0 ? Math.min(Math.round((spent / original) * 100), 100) : 0;

  return {
    ...budget.toObject(),
    amountSpent: spent,
    amountRemaining: remaining,
    usagePercent,
  };
};

export const createBudget = async (req, res) => {
  const userId = req.user._id;
  const {
    name,
    categories,
    originalBudget,
    amountSpent = 0,
    period = 'monthly',
    startDate,
    endDate,
    status = 'active',
  } = req.body;

  try {
    const normalizedCategories = Array.isArray(categories)
      ? categories.map((item) => String(item).trim()).filter(Boolean)
      : [];

    if (!name || normalizedCategories.length === 0 || !originalBudget || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'Please provide all required budget fields.' });
    }

    const budget = await Budget.create({
      userId,
      name,
      categories: normalizedCategories,
      originalBudget: Number(originalBudget),
      amountSpent: Number(amountSpent),
      amountRemaining: Number(originalBudget) - Number(amountSpent),
      period,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status,
    });

    const budgetSummary = await buildBudgetSummary(budget, userId);
    res.status(201).json({ success: true, message: 'Budget created successfully.', data: budgetSummary });
  } catch (error) {
    console.error('Create budget error:', error);
    res.status(500).json({ success: false, message: 'Server error while creating budget.' });
  }
};

export const getBudgets = async (req, res) => {
  const userId = req.user._id;

  try {
    const budgets = await Budget.find({ userId }).sort({ createdAt: -1 });
    const budgetsWithSummary = await Promise.all(budgets.map((budget) => buildBudgetSummary(budget, userId)));

    res.json({ success: true, data: budgetsWithSummary });
  } catch (error) {
    console.error('Get budgets error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching budgets.' });
  }
};

export const updateBudget = async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  try {
    const budget = await Budget.findOneAndUpdate(
      { _id: id, userId },
      { ...req.body, amountRemaining: Number(req.body.originalBudget || 0) - Number(req.body.amountSpent || 0) },
      { new: true }
    );

    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }

    const budgetSummary = await buildBudgetSummary(budget, userId);
    res.json({ success: true, message: 'Budget updated successfully.', data: budgetSummary });
  } catch (error) {
    console.error('Update budget error:', error);
    res.status(500).json({ success: false, message: 'Server error while updating budget.' });
  }
};

export const deleteBudget = async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  try {
    const budget = await Budget.findOneAndDelete({ _id: id, userId });

    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }

    res.json({ success: true, message: 'Budget deleted successfully.' });
  } catch (error) {
    console.error('Delete budget error:', error);
    res.status(500).json({ success: false, message: 'Server error while deleting budget.' });
  }
};
