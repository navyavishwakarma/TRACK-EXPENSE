import express from "express";
import authMiddleware from "../middleware/auth.js";
import { chatWithFinancialAdvisor } from "../controllers/aiController.js";

const aiRouter = express.Router();

aiRouter.post("/chat", authMiddleware, chatWithFinancialAdvisor);
aiRouter.post("/advisor", authMiddleware, chatWithFinancialAdvisor);

export default aiRouter;
