import React from "react";
import { modalStyles } from "../assets/dummyStyles";
import { Pin, Star, X } from "lucide-react";

const AddTransactionModal = ({
  showModal,
  setShowModal,
  newTransaction,
  setNewTransaction,
  handleAddTransaction,
  type = "both",
  title = "Add New Transaction",
  buttonText = "Add Transaction",
  categories = ["Food", "Housing", "Transport", "Shopping", "Entertainment", "Utilities", "Healthcare", "Salary", "Freelance", "Investments","Bonus" , "Other"],
  color = "teal"
}) => {
  if (!showModal) return null;

  // Get current date in YYYY-MM-DD format
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentDate = today.toISOString().split('T')[0];
  const minDate = `${currentYear}-01-01`;

  const colorClass = modalStyles.colorClasses[color];

    return (
        <div className={modalStyles.overlay}>
            <div className={modalStyles.modalContainer}>
                <div className={modalStyles.modalHeader}>
                    <h3 className={modalStyles.modalTitle}>
                        {title}
                    </h3>
                    <button onClick={ () => setShowModal(false)}
                        className={modalStyles.closeButton}>
                            <X size={24}/>
                    </button>
                </div>

                <form onSubmit={(e) => {
                    e.preventDefault();
                    handleAddTransaction();
                }}>
                    <div className={modalStyles.form}>
                    <div>
                        <label className={modalStyles.label}>Description</label>
                        <input type ="text" value ={newTransaction.description}
                        onChange={(e) => 
                            setNewTransaction((prev) => ({
                                ...prev,
                                description: e.target.value,
                            }))
                        } className={modalStyles.input(colorClass.ring)}
                            placeholder={
                                type == "both" ? "Salary, Funds, etc." : "Groceries, Rent, etc."
                            } required
                        />
                    </div>

                     <div>
                        <label className={modalStyles.label}>Amount</label>
                        <input type ="number" value ={newTransaction.amount}
                        onChange={(e) => 
                            setNewTransaction((prev) => ({
                                ...prev,
                                amount: e.target.value,
                            }))
                        } className={modalStyles.input(colorClass.ring)}
                            placeholder="0.00"
                            required
                        />
                    </div>

                    {type === "both" && (
                        <div>
                            <label className={modalStyles.label}>Type</label>
                            <div className={modalStyles.typeButtonContainer}>
                                <button 
                                    type="button"
                                    className={modalStyles.typeButton(
                                        newTransaction.type === 'income', 
                                        modalStyles.colorClasses.teal.typeButtonSelected
                                    )}
                                    onClick={() => setNewTransaction(prev => ({...prev, type: 'income'}))}
                                >
                                Income
                                </button>
                                <button 
                                    type="button"
                                    className={modalStyles.typeButton(
                                        newTransaction.type === 'expense', 
                                        modalStyles.colorClasses.orange.typeButtonSelected
                                    )}  
                                    onClick={() => setNewTransaction(prev => ({...prev, type: 'expense'}))}
                                >
                                Expense
                                </button>
                            </div>
                        </div>
                    )}

                    <div>
                        <label className={modalStyles.label}>Category</label>
                        <select value={newTransaction.category}
                            onChange={(e) =>
                                setNewTransaction((prev) => ({
                                    ...prev,
                                    category: e.target.value
                                }))
                            }
                            className={modalStyles.input(colorClass.ring)}
                        >
                        {categories.map((cat ) => (
                            <option value={cat} key={cat}>
                                {cat}
                            </option>
                        ))}
                        </select>
                    </div>

                    <div>
                        <label className={modalStyles.label}>Date</label>
                        <input 
                            type = "date" 
                            value ={newTransaction.date} 
                            onChange={(e) => 
                                setNewTransaction((prev) => ({
                                    ...prev,
                                    date: e.target.value,
                                }))
                        }
                        className={modalStyles.input(colorClass.ring)}
                        min={minDate}
                        max={currentDate}
                        required
                        />
                    </div>

                    <div>
                        <label className={modalStyles.label}>Notes</label>
                        <textarea
                            value={newTransaction.notes || ""}
                            onChange={(e) =>
                                setNewTransaction((prev) => ({
                                    ...prev,
                                    notes: e.target.value,
                                }))
                            }
                            className={modalStyles.input(colorClass.ring)}
                            placeholder="Add a note"
                            rows="3"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700">
                            <input
                                type="checkbox"
                                checked={Boolean(newTransaction.favorite)}
                                onChange={(e) =>
                                    setNewTransaction((prev) => ({
                                        ...prev,
                                        favorite: e.target.checked,
                                    }))
                                }
                                className="h-4 w-4"
                            />
                            <Star size={16} />
                            Favorite
                        </label>
                        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700">
                            <input
                                type="checkbox"
                                checked={Boolean(newTransaction.pinned)}
                                onChange={(e) =>
                                    setNewTransaction((prev) => ({
                                        ...prev,
                                        pinned: e.target.checked,
                                    }))
                                }
                                className="h-4 w-4"
                            />
                            <Pin size={16} />
                            Pinned
                        </label>
                    </div>

                    <button type= "submit" className={modalStyles.submitButton(colorClass.button)}>
                        {buttonText}
                    </button>

                    </div>
                </form>
            </div>
        </div>
    )
};

export default AddTransactionModal
