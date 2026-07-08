import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { getFinancialAdvice } from '../controllers/aiController.js';

const aiRouter = express.Router();

aiRouter.post('/advisor', authMiddleware, getFinancialAdvice);

export default aiRouter;
