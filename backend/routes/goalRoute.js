import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { addContribution, createGoal, deleteGoal, getGoals, updateGoal } from '../controllers/goalController.js';

const goalRouter = express.Router();

goalRouter.post('/add', authMiddleware, createGoal);
goalRouter.get('/get', authMiddleware, getGoals);
goalRouter.put('/update/:id', authMiddleware, updateGoal);
goalRouter.delete('/delete/:id', authMiddleware, deleteGoal);
goalRouter.post('/contribute/:id', authMiddleware, addContribution);

export default goalRouter;
