import { createContext, useCallback, useContext, useEffect, useState } from "react";

const Notice = createContext();

const SHOWN_FOR = 8000;

/** One short message at the bottom of the screen, with "Undo" when there is a way back. */
export function NoticeProvider({ children }) {
  const [notice, setNotice] = useState(null);
  const [held, setHeld] = useState(false);

  const notify = useCallback((text, undo) => setNotice({ text, undo }), []);

  /* Stays while the pointer or keyboard is on it, so nobody has to race it. */
  useEffect(() => {
    if (!notice || held) return undefined;
    const timer = setTimeout(() => setNotice(null), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [notice, held]);

  const undo = async () => {
    setNotice(null);
    setHeld(false);
    try {
      await notice.undo();
      notify("Undone.");
    } catch (error) {
      notify(`That could not be undone. ${error.message}`);
    }
  };

  return (
    <Notice.Provider value={notify}>
      {children}
      <div
        className="notice"
        role="status"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        {notice && (
          <div className="notice-box">
            <span>{notice.text}</span>
            {notice.undo && <button onClick={undo}>Undo</button>}
          </div>
        )}
      </div>
    </Notice.Provider>
  );
}

export const useNotice = () => useContext(Notice);
