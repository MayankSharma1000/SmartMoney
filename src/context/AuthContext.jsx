import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { watchForExpiredLogin } from "../config/http";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  recoverAccount,
  registerUser
} from "../services/authService";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreachable, setUnreachable] = useState(false);

  /* The login is a cookie that scripts cannot read, so the server says who this is. */
  const checkLogin = useCallback(async () => {
    setLoading(true);
    setUnreachable(false);

    try {
      setUser((await getCurrentUser()).user);
    } catch {
      setUnreachable(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    /* Left over from before logins moved to a cookie. */
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    checkLogin();
    return watchForExpiredLogin(() => setUser(null));
  }, [checkLogin]);

  const value = useMemo(() => {
    const enter = (request) => async (details) => {
      const result = await request(details);
      setUser(result.user);
      return result;
    };

    return {
      user,
      loading,
      unreachable,
      checkLogin,
      isAuthenticated: Boolean(user),
      register: enter(registerUser),
      login: enter(loginUser),
      recover: enter(recoverAccount),
      updateUser: (updated) => updated && setUser(updated),
      logout: async () => {
        await logoutUser();
        setUser(null);
      }
    };
  }, [user, loading, unreachable, checkLogin]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
