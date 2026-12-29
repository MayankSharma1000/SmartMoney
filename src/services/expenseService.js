import { api } from "../config/http";

/** One page: `{ page, search, category, paymentMethod, from, to }`, all optional. */
export const getExpenses = (filters) => api.get("/expenses", filters);

/** Every expense, for a report. */
export const getAllExpenses = () => api.get("/expenses/export");

export const addExpense = (expense) => api.post("/expenses", expense);
export const updateExpense = (id, changes) => api.put(`/expenses/${id}`, changes);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);
