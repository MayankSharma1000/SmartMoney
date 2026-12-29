import { api } from "../config/http";

export const getSavingsGoals = () => api.get("/savings");
export const createSavingsGoal = (goal) => api.post("/savings", goal);
export const updateSavingsGoal = (id, changes) => api.put(`/savings/${id}`, changes);
export const deleteSavingsGoal = (id) => api.delete(`/savings/${id}`);
