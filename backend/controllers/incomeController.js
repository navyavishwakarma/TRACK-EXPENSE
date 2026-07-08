import incomeModel from "../models/incomeModel.js";
import XLSX from 'xlsx';
import getDateRange from "../utils/dataFilter.js";

//add income
export async function addIncome(req, res){
    const userId = req.user._id
    const {description, amount, category, date, notes = "", favorite = false, pinned = false} = req.body;

    try{
        if(!description || !amount || !category || !date){
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const newIncome= new incomeModel({
            userId, 
            description,
            amount,
            category, 
            date: new Date(date),
            notes,
            favorite,
            pinned,
        });

        await newIncome.save()
        res.json({
            success: true,
            message: "Income added successfully!"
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

//to get income(all)
export async function getAllIncome(req, res){
    const userId = req.user._id;

    try{
        const income = await incomeModel.find({ userId}).sort({ pinned: -1, date: -1});
        res.json(income);
    }

    catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }


}

//update an income 
export async function updateIncome(req, res) {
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

        const updateIncome= await incomeModel.findOneAndUpdate(
            {_id: id, userId},
            updates,
            {new: true}

        );

        if(!updateIncome){
            return res.status(404).json({
                success: false,
                message: "Income not found"
            });
        }

        res.json({success: true, message: "Income updated successfully.", data: 
            updateIncome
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

//to delete an income 
export async function deleteIncome(req, res){
    try{
        const income = await incomeModel.findByIdAndDelete({_id: req.params.id });
        if(!income){
            return res.status(404).json({
                success: false,
                message: "Income not found"
            });
        }

        return res.json({
            success: true,
            message: "Income deleted successfully!"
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

// to download the data in an excel sheet 
export async function downloadIncomeExcel(req, res){
    const userId = req.user._id;
    try{
        const income = await incomeModel.find({userId}).sort({pinned: -1, date: -1});
        const plainData = income.map((inc) => ({
            Description: inc.description,
            Amount: inc.amount,
            Category: inc.category,
            Date: new Date(inc.date).toLocaleDateString(),
            Notes: inc.notes,
            Favorite: inc.favorite ? "Yes" : "No",
            Pinned: inc.pinned ? "Yes" : "No",
        }));

        const worksheet = XLSX.utils.json_to_sheet(plainData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "incomeModel");
        XLSX.writeFile(workbook, "income_details.xlsx");
        res.download("income_details.xlsx");
    }

    catch(error){
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
}

//to get income overview
export async function getIncomeOverview(req,res){
    try{
        const userId = req.user._id;
        const { range = "monthly"} = req.query;
        const { start, end} = getDateRange(range);

        const incomes = await incomeModel.find({
            userId,
            date: {$gte: start, $lte: end},
        }).sort({pinned: -1, date: -1});

        const totalIncome = incomes.reduce((acc, cur) => acc + cur.amount, 0);
        const averageIncome = incomes.length > 0 ? totalIncome / incomes.length : 0;
        const numberOfTransactions = incomes.length;

        const recentTransactions = incomes.slice(0, 9);

        res.json({
            success: true,
            data:{
                totalIncome,
                averageIncome,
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
