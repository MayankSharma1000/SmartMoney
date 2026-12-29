import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { useSession } from "./context/Session";
import Welcome from "./pages/Welcome";

const Shell = lazy(() => import("./components/Shell"));
const Account = lazy(() => import("./pages/Account"));
const Activity = lazy(() => import("./pages/Activity"));
const Ask = lazy(() => import("./pages/Ask"));
const Grow = lazy(() => import("./pages/Grow"));
const Home = lazy(() => import("./pages/Home"));
const IncomePlan = lazy(() => import("./pages/IncomePlan"));
const Learn = lazy(() => import("./pages/Learn"));
const Lesson = lazy(() => import("./pages/Lesson"));
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Plan = lazy(() => import("./pages/Plan"));
const Practice = lazy(() => import("./pages/Practice"));
const Recover = lazy(() => import("./pages/Recover"));
const Register = lazy(() => import("./pages/Register"));
const Scams = lazy(() => import("./pages/Scams"));
const Setup = lazy(() => import("./pages/Setup"));
const Wealth = lazy(() => import("./pages/Wealth"));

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

  if (checking) return <p className="loading">Loading</p>;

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
    <Suspense fallback={<p className="loading">Loading</p>}>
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
