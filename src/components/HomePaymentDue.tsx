import { useEffect, useState } from "react";
import {
  EXPENSES_STORAGE_KEY,
  EXPENSES_UPDATED_EVENT,
  formatExpenseDate,
  formatExpenseMoney,
  getExpenseName,
  getOutstandingAmount,
  loadExpenses,
} from "./expensesStorage";
import type { SavedExpense } from "./expensesStorage";

type DueLabel = {
  text: string;
  className: string;
};

type HomePaymentsDueProps = {
  onOpenExpenses: () => void;
};
function parseLocalDate(date: string) {
  return new Date(`${date}T00:00:00`);
}

function getStartOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function getDaysUntilDue(dueDate: string) {
  const due = parseLocalDate(dueDate);
  const today = getStartOfToday();

  return Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
}

function getDueLabel(dueDate: string): DueLabel | null {
  const daysUntilDue = getDaysUntilDue(dueDate);

  if (daysUntilDue < 0) {
    return {
      text: "Overdue",
      className: "payment-due-overdue",
    };
  }

  if (daysUntilDue === 0) {
    return {
      text: "Due today",
      className: "payment-due-today",
    };
  }

  if (daysUntilDue <= 7) {
    return {
      text: "Due soon",
      className: "payment-due-soon",
    };
  }

  return null;
}

function isPaymentDue(expense: SavedExpense) {
  return (
    Boolean(expense.dueDate) &&
    (expense.paymentStatus === "Unpaid" ||
      expense.paymentStatus === "Part paid")
  );
}

export default function HomePaymentsDue({
  onOpenExpenses,
}: HomePaymentsDueProps) {
  const [expenses, setExpenses] = useState<SavedExpense[]>(loadExpenses);

  useEffect(() => {
    function refreshExpenses() {
      setExpenses(loadExpenses());
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === EXPENSES_STORAGE_KEY) {
        refreshExpenses();
      }
    }

    window.addEventListener(
      EXPENSES_UPDATED_EVENT,
      refreshExpenses,
    );
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(
        EXPENSES_UPDATED_EVENT,
        refreshExpenses,
      );
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const paymentsDue = expenses
    .filter(isPaymentDue)
    .sort(
      (first, second) =>
        parseLocalDate(first.dueDate).getTime() -
        parseLocalDate(second.dueDate).getTime(),
    );

  if (paymentsDue.length === 0) {
    return null;
  }

  return (
    <section
    className="home-payments-due"
    onClick={onOpenExpenses}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onOpenExpenses();
      }
    }}
    role="button"
    tabIndex={0}
    aria-label="Open Expenses in About Me"
  >
      <div className="home-payments-heading">
        <div>
          <p className="home-payments-eyebrow">Expenses</p>
          <h2>Payments due</h2>
        </div>

        <span className="home-payments-count">
          {paymentsDue.length}
        </span>
      </div>

      <div className="home-payments-list">
        {paymentsDue.map((expense) => {
          const outstanding = getOutstandingAmount(expense);
          const dueLabel = getDueLabel(expense.dueDate);

          return (
            <article
              className="home-payment-item"
              key={expense.id}
            >
              <div className="home-payment-main">
                <h3>{getExpenseName(expense)}</h3>

                {expense.clinicProvider && (
                  <p>{expense.clinicProvider}</p>
                )}

                <span className="home-payment-date">
                  Due {formatExpenseDate(expense.dueDate)}
                </span>
              </div>

              <div className="home-payment-side">
                {outstanding !== null && (
                  <strong>
                    {formatExpenseMoney(outstanding)}
                  </strong>
                )}

                {dueLabel && (
                  <span
                    className={`payment-due-label ${dueLabel.className}`}
                  >
                    {dueLabel.text}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}