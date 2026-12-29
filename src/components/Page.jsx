import { useEffect, useRef, useState } from "react";
import { Link, useNavigationType } from "react-router-dom";

import { useSession } from "../context/Session";
import { shortDay } from "../utils/days";
import { localToday } from "../utils/localToday";
import Dialog from "./Dialog";
import Icon from "./Icon";
import QuickAdd from "./QuickAdd";

/**
 * The frame of every screen after logging in: title, coloured top, white panel.
 * `layout` names how app.css arranges it on a computer; without one, the panel
 * is a single card. `back` links to the screen this one belongs to.
 */
function Page({ title, name = title, back, top, addButton = true, layout, children }) {
  const { user } = useSession();
  const [adding, setAdding] = useState(false);
  const heading = useRef(null);
  const arrived = useNavigationType();

  /* Tells screen readers and the keyboard that a new screen has opened. */
  useEffect(() => {
    document.title = `${name} | SmartMoney`;
    if (arrived === "PUSH") heading.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [name, arrived]);

  return (
    <main className={layout ? `page spread ${layout}` : "page"}>
      <header className="page-head">
        <div className="page-title">
          {back && <Link to={back.to}>{back.name}</Link>}
          <h1 ref={heading} tabIndex={-1}>
            {title}
          </h1>
        </div>
        <span className="date">{shortDay(localToday())}</span>
        {layout !== "ask" && (
          <Link to="/ask" className={addButton ? "icon-button" : "ask-link"} aria-label="Ask a question">
            <Icon name="ask" />
            {!addButton && "Ask"}
          </Link>
        )}
        {addButton && (
          <button className="add-button" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} /> Add
          </button>
        )}
        <Link to="/account" className="icon-button" aria-label={`${user.name}'s account and settings`}>
          <Icon name="person" />
        </Link>
      </header>
      {top && <section className="top">{top}</section>}
      <div className="panel">{children}</div>
      {adding && (
        <Dialog title="Add money out or in" typeFirst onClose={() => setAdding(false)}>
          <QuickAdd onDone={() => setAdding(false)} />
        </Dialog>
      )}
    </main>
  );
}

export default Page;
