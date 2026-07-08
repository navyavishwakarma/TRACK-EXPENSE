import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { connectDB } from './config/db.js';
import userRouter from './routes/userRoute.js';
import incomeRouter from './routes/incomeRoute.js';
import expenseRouter from './routes/expenseRoute.js';
import dashboardRouter from './routes/dashboardRoute.js';
import budgetRouter from './routes/budgetRoute.js';
import goalRouter from './routes/goalRoute.js';
import aiRouter from './routes/aiRoutes.js';


const app = express();
const port = process.env.PORT || 4000;

//MIDDLEWARES
app.use(cors())
app.use(express.json());
app.use(express.urlencoded({extended: true}));


//DB
connectDB();


//ROUTES
app.use("/api/user", userRouter);
app.use("/api/income", incomeRouter);
app.use("/api/expense", expenseRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/budget", budgetRouter);
app.use("/api/goals", goalRouter);
app.use("/api/ai", aiRouter);


app.get('/', (req, res) => {
    res.send("API WORKING");
})


app.listen(port, () =>{
    console.log(`Server Started on http://localhost:${port}`);
})
