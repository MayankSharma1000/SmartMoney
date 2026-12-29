import { api } from "../config/http";

export const getCurrentUser = () => api.get("/auth/me");
export const registerUser = (details) => api.post("/auth/register", details);
export const loginUser = (details) => api.post("/auth/login", details);
export const recoverAccount = (details) => api.post("/auth/recover", details);
export const logoutUser = () => api.post("/auth/logout");

export const addDateOfBirth = (dateOfBirth) =>
  api.patch("/auth/date-of-birth", { dateOfBirth });

export const updateUserProfile = (profile) => api.patch("/auth/profile", profile);
export const changeUserPassword = (passwords) => api.patch("/auth/password", passwords);
export const createRecoveryCode = (password) => api.post("/auth/recovery-code", { password });
export const deleteUserAccount = (confirmation) => api.delete("/auth/account", confirmation);
