import React, { useState } from "react";
import { transactionItemStyles } from "../assets/dummyStyles";
import { colorClasses } from "../assets/color";
import { IndianRupeeIcon, Edit, Pin, Save, Star, StickyNote, Trash2, X } from "lucide-react";

const TransactionItem = ({
  transaction,
  isEditing,
  editForm,
  setEditForm,
  onSave,
  onCancel,
  onDelete,
  onToggleMetadata,
  type = "expense",
  categoryIcons,
  setEditingId,
  amountClass = "font-bold truncate block text-right",
  iconClass = "p-3 rounded-xl flex-shrink-0",
}) => {
  const [errors, setErrors] = useState({ description: "", amount: "" });

  const classes = colorClasses[type];
  const sign = type === "income" ? "+" : "-";

  const validate = () => {
    const nextErrors = { description: "", amount: "" };
    const desc = String(editForm.description ?? "").trim();
    const amtRaw = editForm.amount;
    const amt = amtRaw === "" || amtRaw === null || amtRaw === undefined ? "" : String(amtRaw).trim();

    if (!desc) {
      nextErrors.description = "Description is required.";
    }

    if (amt === "") {
      nextErrors.amount = "Amount is required.";
    }  else if (Number(amt) <= 0) {
      nextErrors.amount = "Amount must be greater than 0.";
    }

    setErrors(nextErrors);
    return !nextErrors.description && !nextErrors.amount;
  };

  const handleSaveClick = () => {
    if (validate()) {
      setErrors({ description: "", amount: "" });
      onSave();
    }
  };


    return (
        <div className={transactionItemStyles.container(isEditing, classes)}>
            <div className={transactionItemStyles.mainContainer}>
                <div className={transactionItemStyles.iconContainer(iconClass, classes)}>
                    {categoryIcons[transaction.category] || (
                        <IndianRupeeIcon className=" w-5 h-5"/>
                    )}
                </div>

                <div className={transactionItemStyles.contentContainer}>
                    {isEditing ? (
                        <>
                        <input type="text" value={editForm.description}
                        onChange={(e) =>
                            setEditForm((prev) => ({
                                ...prev,
                                description: e.target.value 
                            }))
                        } className={transactionItemStyles.input (
                            !!errors.description,
                            classes
                        )}

                        />
                        {errors.description && (
                            <p className={transactionItemStyles.errorText} id={`desc-error-${transaction.id}`}>
                                {errors.description}
                            </p>
                        )}
                        <textarea
                          value={editForm.notes || ""}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              notes: e.target.value,
                            }))
                          }
                          className={`${transactionItemStyles.input(false, classes)} mt-2`}
                          placeholder="Notes"
                          rows="2"
                        />
                        </>

                    ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className={transactionItemStyles.description}>
                                {transaction.description}
                            </p>
                            {transaction.pinned && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-100 px-2 py-0.5 text-[11px] font-semibold text-cyan-700">
                                <Pin size={12} /> Pinned
                              </span>
                            )}
                            {transaction.favorite && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                <Star size={12} /> Favorite
                              </span>
                            )}
                          </div>
                          {transaction.notes && (
                            <p className="mt-1 flex items-start gap-1 text-xs text-gray-500">
                              <StickyNote size={13} className="mt-0.5 flex-shrink-0" />
                              <span className="break-words">{transaction.notes}</span>
                            </p>
                          )}
                        </>
                    )}

                    <p className={transactionItemStyles.details}>
                        {new Date(transaction.date).toLocaleDateString()} {" "}
                        {transaction.category}
                    </p>
                </div>
            </div>

                 <div className={transactionItemStyles.actionsContainer}>
        <div className={transactionItemStyles.amountContainer}>
          {isEditing ? (
            <>
              <input
                type="number"
                value={editForm.amount}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, amount: e.target.value }))
                }
                className={transactionItemStyles.amountInput(
                  !!errors.amount,
                  classes,
                )}
              />
              {errors.amount && (
                <p
                  id={`amt-error-${transaction.id}`}
                  className={transactionItemStyles.errorText}
                >
                  {errors.amount}
                </p>
              )}
            </>
          ) : (
            <span
              className={transactionItemStyles.amountText(amountClass, classes)}
            >
              {sign}₹
              {Number(transaction.amount).toLocaleString("en-IN", {
                maximumFractionDigits: 2,
                minimumFractionDigits: 2,
              })}
            </span>
          )}
        </div>

        <div className={transactionItemStyles.buttonsContainer}>
          {isEditing ? (
            <>
              <button
                onClick={handleSaveClick}
                className={transactionItemStyles.saveButton(classes)}
                title="Save"
              >
                <Save size={16} />
              </button>

              <button
                onClick={() => {
                  setErrors({ description: "", amount: "" });
                  onCancel();
                }}
                className={transactionItemStyles.cancelButton}
                title="Cancel"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setEditForm({
                    description: transaction.description ?? "",
                    amount: transaction.amount ?? "",
                    category: transaction.category ?? "",
                    date: transaction.date ?? "",
                    type: transaction.type ?? "expense",
                    notes: transaction.notes ?? "",
                    favorite: Boolean(transaction.favorite),
                    pinned: Boolean(transaction.pinned),
                  });
                  setErrors({ description: "", amount: "" });
                  setEditingId(transaction.id);
                }}
                className={transactionItemStyles.editButton(classes)}
                title="Edit"
              >
                <Edit size={16} />
              </button>

              <button
                onClick={() =>
                  onToggleMetadata?.(transaction.id, {
                    favorite: !transaction.favorite,
                  })
                }
                className={`p-2 rounded-lg ${
                  transaction.favorite
                    ? "bg-amber-100 text-amber-600"
                    : "text-gray-500 hover:bg-amber-50 hover:text-amber-600"
                }`}
                title={transaction.favorite ? "Remove favorite" : "Favorite"}
              >
                <Star size={16} fill={transaction.favorite ? "currentColor" : "none"} />
              </button>

              <button
                onClick={() =>
                  onToggleMetadata?.(transaction.id, {
                    pinned: !transaction.pinned,
                  })
                }
                className={`p-2 rounded-lg ${
                  transaction.pinned
                    ? "bg-cyan-100 text-cyan-600"
                    : "text-gray-500 hover:bg-cyan-50 hover:text-cyan-600"
                }`}
                title={transaction.pinned ? "Unpin" : "Pin"}
              >
                <Pin size={16} fill={transaction.pinned ? "currentColor" : "none"} />
              </button>

              <button
                onClick={() => onDelete(transaction.id)}
                className={transactionItemStyles.deleteButton(classes)}
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            </>
          )}
        </div>
      </div>
        </div>
    );
};

export default TransactionItem;
