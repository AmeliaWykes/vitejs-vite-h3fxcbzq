import { DateField } from "./Pickers";
import { askConfirm } from "./ConfirmSheet";
import { useState } from "react";
import type { FormEvent } from "react";
import {
  createExpenseId,
  expenseCategories,
  formatExpenseDate,
  formatExpenseMoney,
  getExpenseName,
  getOutstandingAmount,
  loadExpenses,
  saveExpenses,
} from "./expensesStorage";
import type {
  ExpenseStatus,
  SavedExpense,
} from "./expensesStorage";
import "./Expenses.css";

type ExpenseDraft = {
  category: string;
  categoryDetails: string;
  clinicProvider: string;
  amount: string;
  paymentStatus: ExpenseStatus;
  amountPaid: string;
  dueDate: string;
};

const emptyDraft: ExpenseDraft = {
  category: "",
  categoryDetails: "",
  clinicProvider: "",
  amount: "",
  paymentStatus: "",
  amountPaid: "",
  dueDate: "",
};

export default function Expenses() {
  const [expenses, setExpenses] = useState<SavedExpense[]>(loadExpenses);
  const [draft, setDraft] = useState<ExpenseDraft>(emptyDraft);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [showSavedMessage, setShowSavedMessage] = useState(false);
  const [showAllExpenses, setShowAllExpenses] = useState(false);

  function updateDraft<K extends keyof ExpenseDraft>(
    field: K,
    value: ExpenseDraft[K],
  ) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function resetForm() {
    setDraft(emptyDraft);
    setEditingId(null);
    setIsFormOpen(false);
    setShowSavedMessage(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const now = new Date().toISOString();

    let nextExpenses: SavedExpense[];

    if (editingId) {
      nextExpenses = expenses.map((expense) =>
        expense.id === editingId
          ? {
              ...expense,
              ...draft,
              amountPaid:
                draft.paymentStatus === "Part paid"
                  ? draft.amountPaid
                  : "",
              updatedAt: now,
            }
          : expense,
      );
    } else {
      const newExpense: SavedExpense = {
        id: createExpenseId(),
        ...draft,
        amountPaid:
          draft.paymentStatus === "Part paid" ? draft.amountPaid : "",
        createdAt: now,
        updatedAt: now,
      };

      nextExpenses = [newExpense, ...expenses];
    }

    setExpenses(nextExpenses);
    saveExpenses(nextExpenses);
    setDraft(emptyDraft);
    setEditingId(null);
    setIsFormOpen(false);
    setShowSavedMessage(true);

    window.setTimeout(() => {
      setShowSavedMessage(false);
    }, 2500);
  }

  function handleEdit(expense: SavedExpense) {
    setDraft({
      category: expense.category,
      categoryDetails: expense.categoryDetails,
      clinicProvider: expense.clinicProvider,
      amount: expense.amount,
      paymentStatus: expense.paymentStatus,
      amountPaid: expense.amountPaid,
      dueDate: expense.dueDate,
    });

    setEditingId(expense.id);
    setIsFormOpen(true);
    setShowSavedMessage(false);
  }

  async function handleRemove(expenseId: string) {
    const shouldRemove = await askConfirm({
      title: "Remove this expense?",
      body: "It will be removed from your records.",
      yes: "Remove",
      danger: true,
    });

    if (!shouldRemove) {
      return;
    }

    const nextExpenses = expenses.filter(
      (expense) => expense.id !== expenseId,
    );

    setExpenses(nextExpenses);
    saveExpenses(nextExpenses);
    setExpandedIds((current) =>
      current.filter((id) => id !== expenseId),
    );

    if (editingId === expenseId) {
      resetForm();
    }
  }

  function toggleExpanded(expenseId: string) {
    setExpandedIds((current) =>
      current.includes(expenseId)
        ? current.filter((id) => id !== expenseId)
        : [...current, expenseId],
    );
  }

  return (
    <section id="expenses" className="expenses-section">
      <div className="expenses-heading-row">
        <div>
          <h2>Expenses</h2>
          <p>
            Keep up to date with your fertility treatment expenses.
          </p>
        </div>

        {!isFormOpen && (
          <button
            type="button"
            className="expenses-add-button"
            onClick={() => {
              setDraft(emptyDraft);
              setEditingId(null);
              setIsFormOpen(true);
              setShowSavedMessage(false);
            }}
          >
            Add expense
          </button>
        )}
      </div>

      {showSavedMessage && (
        <p className="expenses-saved-message" role="status">
          Expense saved.
        </p>
      )}

      {isFormOpen && (
        <form className="expenses-form" onSubmit={handleSubmit}>
          <div className="expenses-form-heading">
            <h3>{editingId ? "Edit expense" : "Add expense"}</h3>
            <button
              type="button"
              className="expenses-close-button"
              onClick={resetForm}
              aria-label="Close expense form"
            >
              ×
            </button>
          </div>

          <label className="expenses-field">
            <span>Expense category</span>
            <select
              value={draft.category}
              onChange={(event) =>
                updateDraft("category", event.target.value)
              }
            >
              <option value="">Not selected</option>
              {expenseCategories.map((category) => (
                <option value={category} key={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          {draft.category === "Other" && (
            <label className="expenses-field">
              <span>Expense category details</span>
              <input
                type="text"
                value={draft.categoryDetails}
                onChange={(event) =>
                  updateDraft("categoryDetails", event.target.value)
                }
                placeholder="Add your own category"
              />
            </label>
          )}

          <label className="expenses-field">
            <span>Clinic or provider</span>
            <input
              type="text"
              value={draft.clinicProvider}
              onChange={(event) =>
                updateDraft("clinicProvider", event.target.value)
              }
              placeholder="Clinic, pharmacy or provider"
            />
          </label>

          <div className="expenses-two-column">
            <label className="expenses-field">
              <span>Amount</span>
              <div className="expenses-money-input">
                <span aria-hidden="true">£</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={draft.amount}
                  onChange={(event) =>
                    updateDraft("amount", event.target.value)
                  }
                  placeholder="0.00"
                />
              </div>
            </label>

            <label className="expenses-field">
              <span>Due by</span>
              <DateField
                label="Due by"
                value={draft.dueDate}
                onChange={(v) => updateDraft("dueDate", v)}
                quick={["today", "nextWeek"]}
              />
            </label>
          </div>

          <fieldset className="expenses-status-fieldset">
            <legend>Payment status</legend>

            <div className="expenses-status-options">
              {(["Paid", "Part paid", "Unpaid"] as ExpenseStatus[]).map(
                (status) => (
                  <button
                    type="button"
                    key={status}
                    className={`expenses-status-choice expenses-status-${status
                      .toLowerCase()
                      .replace(" ", "-")} ${
                      draft.paymentStatus === status ? "is-selected" : ""
                    }`}
                    aria-pressed={draft.paymentStatus === status}
                    onClick={() =>
                      updateDraft(
                        "paymentStatus",
                        draft.paymentStatus === status ? "" : status,
                      )
                    }
                  >
                    {status}
                  </button>
                ),
              )}
            </div>
          </fieldset>

          {draft.paymentStatus === "Part paid" && (
            <label className="expenses-field">
              <span>Amount paid</span>
              <div className="expenses-money-input">
                <span aria-hidden="true">£</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={draft.amountPaid}
                  onChange={(event) =>
                    updateDraft("amountPaid", event.target.value)
                  }
                  placeholder="0.00"
                />
              </div>
            </label>
          )}

          <div className="expenses-form-actions">
            <button
              type="button"
              className="expenses-secondary-button"
              onClick={resetForm}
            >
              Cancel
            </button>

            <button type="submit" className="expenses-save-button">
              {editingId ? "Save changes" : "Save expense"}
            </button>
          </div>
        </form>
      )}

{expenses.length === 0 && !isFormOpen ? (
        <div className="expenses-empty-state">
          <p>No expenses saved yet.</p>
        </div>
      ) : (
        <>
          <div className="expenses-list">
            {[...expenses]
              .sort(
                (a, b) =>
                  new Date(b.dueDate || 0).getTime() -
                  new Date(a.dueDate || 0).getTime(),
              )
              .slice(0, showAllExpenses ? expenses.length : 3)
              .map((expense) => {
                const isExpanded = expandedIds.includes(expense.id);
                const outstanding = getOutstandingAmount(expense);

                return (
                  <article className="expense-card" key={expense.id}>
                    <div className="expense-card-summary">
                      <div className="expense-card-title">
                        <h3>{getExpenseName(expense)}</h3>

                        {expense.paymentStatus && (
                          <span
                            className={`expense-status-badge expense-status-${expense.paymentStatus
                              .toLowerCase()
                              .replace(" ", "-")}`}
                          >
                            {expense.paymentStatus}
                          </span>
                        )}
                      </div>

                      <div className="expense-card-meta">
                        {expense.amount && <span>£{expense.amount}</span>}
                        {expense.dueDate && (
                          <span>
                            Due {formatExpenseDate(expense.dueDate)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        className="expense-view-button"
                        onClick={() => toggleExpanded(expense.id)}
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? "Hide details" : "View details"}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="expense-card-details">
                        <dl>
                          <div>
                            <dt>Category</dt>
                            <dd>{getExpenseName(expense)}</dd>
                          </div>

                          <div>
                            <dt>Clinic or provider</dt>
                            <dd>
                              {expense.clinicProvider || "Not recorded"}
                            </dd>
                          </div>

                          <div>
                            <dt>Amount</dt>
                            <dd>
                              {expense.amount
                                ? `£${expense.amount}`
                                : "Not recorded"}
                            </dd>
                          </div>

                          <div>
                            <dt>Payment status</dt>
                            <dd>
                              {expense.paymentStatus || "Not recorded"}
                            </dd>
                          </div>

                          {expense.paymentStatus === "Part paid" && (
                            <div>
                              <dt>Amount paid</dt>
                              <dd>
                                {expense.amountPaid
                                  ? `£${expense.amountPaid}`
                                  : "Not recorded"}
                              </dd>
                            </div>
                          )}

                          <div>
                            <dt>Outstanding</dt>
                            <dd>
                              {outstanding !== null
                                ? formatExpenseMoney(outstanding)
                                : "Not available"}
                            </dd>
                          </div>

                          <div>
                            <dt>Due by</dt>
                            <dd>
                              {expense.dueDate
                                ? formatExpenseDate(expense.dueDate)
                                : "Not recorded"}
                            </dd>
                          </div>
                        </dl>

                        <div className="expense-card-actions">
                          <button
                            type="button"
                            className="expenses-secondary-button"
                            onClick={() => handleEdit(expense)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="expense-remove-button"
                            onClick={() => handleRemove(expense.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
          </div>

          {expenses.length > 3 && (
            <button
              type="button"
              className="expenses-view-all-button"
              onClick={() => setShowAllExpenses((prev) => !prev)}
            >
              {showAllExpenses ? "Show less" : "View all"}
            </button>
          )}
        </>
      )}


    </section>
  );
}