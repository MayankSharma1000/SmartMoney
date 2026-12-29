import { api } from "../config/http";

export const getInvestments = () => api.get("/investments");
export const createInvestment = (investment) => api.post("/investments", investment);
export const updateInvestment = (id, changes) => api.put(`/investments/${id}`, changes);
export const deleteInvestment = (id) => api.delete(`/investments/${id}`);
