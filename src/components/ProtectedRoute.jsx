import { Navigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import BirthdayStep from "./Auth/BirthdayStep.jsx";
import Button from "./ui/Button/Button";

function ProtectedRoute({ children }) {
  const { user, loading, unreachable, checkLogin } = useAuth();

  if (loading) {
    return (
      <div className="page-loader">
        <div className="loader-orb"></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (unreachable) {
    return (
      <div className="page-loader" role="alert">
        <p>We could not reach SmartMoney. Check your connection and try again.</p>
        <Button onClick={checkLogin}>Try again</Button>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  /* Accounts made before we asked for a date of birth. */
  if (!user.accountType) return <BirthdayStep />;

  return children;
}

export default ProtectedRoute;
