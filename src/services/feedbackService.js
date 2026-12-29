import { api } from "../config/http";

export const submitFeedback = (message) => api.post("/feedback", { message });
export const getMyFeedback = () => api.get("/feedback");
