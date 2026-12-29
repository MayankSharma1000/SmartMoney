import { api } from "../config/http";

export const getBudget = () => api.get("/budget");
export const setBudget = (budget) => api.post("/budget", budget);
