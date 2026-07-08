import expenseModel from "../models/expenseModel.js";
import getDateRange from "../utils/dataFilter.js";
import XLSX from 'xlsx';

//add expense
export async function addExpense(req, res){
    const userId = req.user._id
    const {description, amount, category, date, notes = "", favorite = false, pinned = false} = req.body;

    try{
        if(!description || !amount || !category || !date){
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const newExpense= new expenseModel({
                    userId, 
                    description,
                    amount,
                    category, 
                    date: new Date(date),
                    notes,
                    favorite,
                    pinned,
                });
        
                await newExpense.save()
                res.json({
                    success: true,
                    message: "Expense added successfully!"
                });
    }
    
    catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
}

//to get all expense
export async function getAllExpense(req, res){
    const userId = req.user._id;

    try{
        const expense = await expenseModel.find({ userId}).sort({ pinned: -1, date: -1});
        res.json(expense);
    }

    catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
}

//to update the expense
export async function updateExpense (req,res){
    const {id} = req.params;
    const userId = req.user._id;
    const { description, amount, category, date, notes, favorite, pinned} = req.body;

    try{
        const updates = {};
        if (description !== undefined) updates.description = description;
        if (amount !== undefined) updates.amount = amount;
        if (category !== undefined) updates.category = category;
        if (date !== undefined) updates.date = new Date(date);
        if (notes !== undefined) updates.notes = notes;
        if (favorite !== undefined) updates.favorite = favorite;
        if (pinned !== undefined) updates.pinned = pinned;

        const updateExpense= await expenseModel.findOneAndUpdate(
            {_id: id, userId},
            updates,
            {new: true}

        );

        if(!updateExpense){
            return res.status(404).json({
                success: false,
                message: "Expense not found"
            });
        }

        res.json({success: true, message: "Expense updated successfully.", data: 
            updateExpense
        });

    }

     catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
}

//delete an expense 
export async function deleteExpense(req, res){
    try{
        const expense = await expenseModel.findByIdAndDelete({_id: req.params.id });
        if(!expense){
            return res.status(404).json({
                success: false,
                message: "Expense not found"
            });
        }

        return res.json({
            success: true,
            message: "Expense deleted successfully!"
        });
    }

    catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
}

//download excel for expense
export async function downloadExpenseExcel (req, res){
    const userId = req.user._id;
    try{
        const expense = await expenseModel.find({userId}).sort({pinned: -1, date: -1});
        const plainData = expense.map((exp) => ({
            Description: exp.description,
            Amount: exp.amount,
            Category: exp.category,
            Date: new Date(exp.date).toLocaleDateString(),
            Notes: exp.notes,
            Favorite: exp.favorite ? "Yes" : "No",
            Pinned: exp.pinned ? "Yes" : "No",
        }));

        const worksheet = XLSX.utils.json_to_sheet(plainData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "expenseModel");
        XLSX.writeFile(workbook, "expense_details.xlsx");
        res.download("expense_details.xlsx");
    }

    catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
}

// to get overview of expense 
export async function getExpenseOverview(req, res){
try{
        const userId = req.user._id;
        const { range = "monthly"} = req.query;
        const { start, end} = getDateRange(range);

        const expense = await expenseModel.find({
            userId,
            date: {$gte: start, $lte: end},
        }).sort({pinned: -1, date: -1});

        const totalExpense = expense.reduce((acc, cur) => acc + cur.amount, 0);
        const averageExpense = expense.length > 0 ? totalExpense / expense.length : 0;
        const numberOfTransactions = expense.length;

        const recentTransactions = expense.slice(0,5);
        res.json({
            success: true,
            data:{
                totalExpense,
                averageExpense,
                numberOfTransactions,
                recentTransactions,
                range
            }
        });

    }

    catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
}
