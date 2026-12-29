import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, onLoggedOut } from "../api";
import { forgetData } from "../hooks/useData";

const Session = createContext();

/*
 * The login is a cookie that scripts cannot read, so the server says who this
 * is. This note only remembers that somebody was logged in on this device, so a
 * new visitor sees the first screen without waiting.
 */
const NOTE = "sm-was-here";

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => localStorage.getItem(NOTE) !== null);
  const [unreachable, setUnreachable] = useState("");

  const show = useCallback((next) => {
    if (next) localStorage.setItem(NOTE, "");
    else {
      localStorage.removeItem(NOTE);
      forgetData();
    }
    setUser(next);
  }, []);

  const check = useCallback(async () => {
    setUnreachable("");
    try {
      show((await api.get("/auth/me")).user);
    } catch (error) {
      setUnreachable(error.message);
    }
    setChecking(false);
  }, [show]);

  useEffect(() => {
    check();
    return onLoggedOut(() => show(null));
  }, [check, show]);

  /* Teens and adults get their own colours. */
  useEffect(() => {
    document.documentElement.dataset.look = user?.accountType || "teen";
  }, [user]);

  const value = useMemo(() => {
    const enter = async (path, details) => {
      const answer = await api.post(path, details);
      forgetData();
      show(answer.user);
      return answer;
    };

    return {
      user,
      checking,
      unreachable,
      check,
      login: (details) => enter("/auth/login", details),
      register: (details) => enter("/auth/register", details),
      recover: (details) => enter("/auth/recover", details),
      openDemo: (as) => enter("/auth/demo", { as }),
      /** A changed user, or null once logged out. */
      update: show
    };
  }, [user, checking, unreachable, check, show]);

  return <Session.Provider value={value}>{children}</Session.Provider>;
}

export const useSession = () => useContext(Session);
