import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { createBudget, deleteBudget, getBudgets, updateBudget } from '../controllers/budgetController.js';

const budgetRouter = express.Router();

budgetRouter.post('/add', authMiddleware, createBudget);
budgetRouter.get('/get', authMiddleware, getBudgets);
budgetRouter.put('/update/:id', authMiddleware, updateBudget);
budgetRouter.delete('/delete/:id', authMiddleware, deleteBudget);

export default budgetRouter;
