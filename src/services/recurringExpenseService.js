import { api } from "../config/http";

export const getRecurringExpenses = () => api.get("/recurring-expenses");
export const createRecurringExpense = (bill) => api.post("/recurring-expenses", bill);
export const deleteRecurringExpense = (id) => api.delete(`/recurring-expenses/${id}`);
