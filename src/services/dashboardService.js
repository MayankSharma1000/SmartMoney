import { api } from "../config/http";

export const getDashboardSummary = () => api.get("/dashboard/summary");
