/* Empty means "same address as the app", which is the normal setup. */
const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";

export const API_URL = `${API_BASE_URL}/api`;

export default API_URL;
