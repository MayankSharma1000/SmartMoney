import { api } from "../config/http";

export const completeOnboarding = (answers) => api.patch("/auth/onboarding", answers);
