import { Suspense, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import BirthdayStep from "../pages/BirthdayStep";
import { logOut } from "../utils/logOut";
import Icon from "./Icon";

const SCREENS = [
  { to: "/", name: "Home", icon: "home" },
  { to: "/activity", name: "Activity", icon: "activity" },
  { to: "/ask", name: "Ask", icon: "ask", onlyWide: true },
  { to: "/plan", name: "Plan", icon: "plan" },
  { to: "/wealth", name: "Wealth", icon: "wealth", adultsOnly: true },
  { to: "/learn", name: "Learn", icon: "learn" }
];

/** Says that this is sample data, and offers the ways out. */
function DemoStrip() {
  const { user, openDemo } = useSession();
  const navigate = useNavigate();
  const notify = useNotice();
  const [busy, setBusy] = useState(false);
  const other = user.accountType === "teen" ? "adult" : "teen";

  const swap = async () => {
    await openDemo(other);
    navigate("/");
  };

  const run = async (work) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      notify(error.message);
    }
    setBusy(false);
  };

  return (
    <aside className="demo-strip" aria-label="Demo">
      <span>Demo with made-up data. Change anything.</span>
      <button disabled={busy} onClick={() => run(logOut)}>
        Leave demo
      </button>
      <button disabled={busy} onClick={() => run(swap)}>
        {other === "teen" ? "Teen demo" : "Adult demo"}
      </button>
      <Link to="/register">Create account</Link>
    </aside>
  );
}

/** Everything around the screens you see after logging in. */
function Shell() {
  const { user } = useSession();

  if (!user) return <Navigate to="/login" replace />;
  /* Accounts made before we asked for a date of birth. */
  if (!user.accountType) return <BirthdayStep />;

  return (
    <div className="shell">
      {user.isDemo && <DemoStrip />}
      <nav aria-label="Main">
        <Link to="/" className="brand">
          SmartMoney
        </Link>
        {SCREENS.filter((screen) => !screen.adultsOnly || user.accountType === "adult").map(
          ({ to, name, icon, onlyWide }) => (
            <NavLink key={to} to={to} end={to === "/"} className={onlyWide && "only-wide"}>
              <Icon name={icon} />
              {name}
            </NavLink>
          )
        )}
        {/* On a phone Ask and Account are at the top of each screen. */}
        <NavLink to="/account" className="only-wide nav-account">
          <Icon name="person" />
          Account
        </NavLink>
      </nav>
      <Suspense fallback={<main className="page" />}>
        <Outlet />
      </Suspense>
    </div>
  );
}

export default Shell;
