import { Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import Loading from "./components/Loading";
import { useSession } from "./context/Session";
import Welcome from "./pages/Welcome";
import {
  Account, Activity, Ask, Debt, Grow, Home, IncomePlan, Learn, Lesson, loadScreens, Login, NotFound,
  Plan, Practice, Recover, Register, Scams, Setup, Shell, Wealth
} from "./screens";

/* Addresses from before the redesign, in case someone saved one. */
const MOVED = {
  dashboard: "/",
  expenses: "/activity",
  savings: "/plan",
  recurring: "/plan",
  investments: "/wealth",
  analytics: "/",
  settings: "/account",
  onboarding: "/setup"
};

function App() {
  const { user, checking, unreachable, check } = useSession();

  useEffect(loadScreens, []);

  if (checking) return <Loading />;

  /* Someone who is not logged in can still read the first screen. */
  if (unreachable && !user && window.location.pathname !== "/") {
    return (
      <main className="empty" role="alert">
        <p>{unreachable}</p>
        <button className="main-button" onClick={check}>
          Try again
        </button>
      </main>
    );
  }

  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        {!user && <Route path="/" element={<Welcome />} />}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/recover" element={<Recover />} />
        <Route path="/setup" element={user ? <Setup /> : <Navigate to="/login" replace />} />

        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/ask" element={<Ask />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="/wealth" element={<Wealth />} />
          <Route path="/debt" element={<Debt />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/grow" element={<Grow />} />
          <Route path="/learn/income-plan" element={<IncomePlan />} />
          <Route path="/learn/practice" element={<Practice />} />
          <Route path="/learn/scams" element={<Scams />} />
          <Route path="/learn/:id" element={<Lesson />} />
          <Route path="/account" element={<Account />} />
        </Route>

        {Object.entries(MOVED).map(([from, to]) => (
          <Route key={from} path={from} element={<Navigate to={to} replace />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default App;
