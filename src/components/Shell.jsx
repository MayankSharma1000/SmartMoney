import { Suspense, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { preload } from "../hooks/useData";
import BirthdayStep from "../pages/BirthdayStep";
import { activityPath } from "../utils/activityPath";
import { logOut } from "../utils/logOut";
import Icon from "./Icon";
import Loading from "./Loading";

const SCREENS = [
  { to: "/", name: "Home", icon: "home" },
  { to: "/activity", name: "Activity", icon: "activity" },
  { to: "/ask", name: "Ask", icon: "ask", onlyWide: true },
  { to: "/plan", name: "Plan", icon: "plan" },
  { to: "/wealth", name: "Wealth", icon: "wealth", adultsOnly: true },
  { to: "/learn", name: "Learn", icon: "learn" }
];

/* What Activity asks for when it opens. */
const RECENT = activityPath({ search: "", kind: "", category: "", page: 1 });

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
  const ready = Boolean(user?.accountType);
  const adult = user?.accountType === "adult";

  /* Once the first screen has had its turn, get what the other tabs show. */
  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(
      () => ["/home", "/savings", "/recurring-expenses", "/learn", RECENT, ...(adult ? ["/wealth", "/debts/plan"] : [])].forEach(preload),
      1200
    );
    return () => clearTimeout(timer);
  }, [ready, adult]);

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
      <Suspense fallback={<main className="page"><div className="panel"><Loading /></div></main>}>
        <Outlet />
      </Suspense>
    </div>
  );
}

export default Shell;
