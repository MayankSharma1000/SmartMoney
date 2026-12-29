import { useEffect } from "react";
import { Link } from "react-router-dom";

import { Problem } from "./Form";

/** The frame around log in, sign up and the first questions. */
function AuthPage({ title, intro, error, children }) {
  useEffect(() => {
    document.title = `${title} | SmartMoney`;
  }, [title]);

  return (
    <main className="auth">
      <Link to="/" className="brand">
        SmartMoney
      </Link>
      <div className="auth-box">
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
        <Problem>{error}</Problem>
        {children}
      </div>
    </main>
  );
}

export default AuthPage;
