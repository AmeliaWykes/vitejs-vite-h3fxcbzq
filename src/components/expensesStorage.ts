export const EXPENSES_STORAGE_KEY = "ivf-expenses";
export const EXPENSES_UPDATED_EVENT = "ivf-expenses-updated";

export type ExpenseStatus = "" | "Paid" | "Part paid" | "Unpaid";

export type SavedExpense = {
  id: string;
  category: string;
  categoryDetails: string;
  clinicProvider: string;
  amount: string;
  paymentStatus: ExpenseStatus;
  amountPaid: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
};

export const expenseCategories = [
  "Consultation",
  "Treatment package price",
  "Fresh embryo transfer",
  "Frozen embryo transfer",
  "Egg collection",
  "ICSI",
  "IVF laboratory fees",
  "PGT-A testing",
  "PGT-M testing",
  "Medication",
  "Anaesthesia fee",
  "Embryo freezing",
  "Annual storage",
  "Egg storage",
  "Sperm storage",
  "Zymot / PICSI",
  "Scans and monitoring",
  "Blood tests",
  "Additional testing",
  "Donor sperm",
  "Donor eggs",
  "Counselling",
  "Clinic administration fee",
  "Prescription or delivery fee",
  "Travel costs",
  "Accommodation",
  "Insurance or finance fee",
  "Other",
];

export function loadExpenses(): SavedExpense[] {
  try {
    const saved = localStorage.getItem(EXPENSES_STORAGE_KEY);

    if (!saved) {
      return [];
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((expense) => ({
      id: typeof expense.id === "string" ? expense.id : createExpenseId(),
      category:
        typeof expense.category === "string" ? expense.category : "",
      categoryDetails:
        typeof expense.categoryDetails === "string"
          ? expense.categoryDetails
          : "",
      clinicProvider:
        typeof expense.clinicProvider === "string"
          ? expense.clinicProvider
          : "",
      amount: typeof expense.amount === "string" ? expense.amount : "",
      paymentStatus: isExpenseStatus(expense.paymentStatus)
        ? expense.paymentStatus
        : "",
      amountPaid:
        typeof expense.amountPaid === "string" ? expense.amountPaid : "",
      dueDate: typeof expense.dueDate === "string" ? expense.dueDate : "",
      createdAt:
        typeof expense.createdAt === "string"
          ? expense.createdAt
          : new Date().toISOString(),
      updatedAt:
        typeof expense.updatedAt === "string"
          ? expense.updatedAt
          : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: SavedExpense[]) {
  localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
  window.dispatchEvent(new Event(EXPENSES_UPDATED_EVENT));
}

export function createExpenseId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function getExpenseName(expense: SavedExpense) {
  if (expense.category === "Other" && expense.categoryDetails.trim()) {
    return expense.categoryDetails.trim();
  }

  return expense.category.trim() || "Expense not named";
}

export function getOutstandingAmount(
  expense: SavedExpense,
): number | null {
  const total = parseMoney(expense.amount);

  if (total === null) {
    return null;
  }

  if (expense.paymentStatus === "Paid") {
    return 0;
  }

  if (expense.paymentStatus === "Unpaid") {
    return total;
  }

  if (expense.paymentStatus === "Part paid") {
    const paid = parseMoney(expense.amountPaid);

    if (paid === null) {
      return null;
    }

    return Math.max(total - paid, 0);
  }

  return null;
}

export function formatExpenseMoney(amount: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);
}

export function formatExpenseDate(date: string) {
  if (!date) {
    return "Date not recorded";
  }

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function parseMoney(value: string): number | null {
  if (!value.trim()) {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

function isExpenseStatus(value: unknown): value is ExpenseStatus {
  return (
    value === "" ||
    value === "Paid" ||
    value === "Part paid" ||
    value === "Unpaid"
  );
}