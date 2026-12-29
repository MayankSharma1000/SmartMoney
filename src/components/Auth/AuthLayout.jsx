import { motion } from "framer-motion";
import { FaChartLine, FaLock, FaWallet } from "react-icons/fa";

import ThemeToggle from "../ThemeToggle.jsx";

/** The frame around every screen you see before (or while) logging in. */
function AuthLayout({ title, intro, error, children }) {
  return (
    <main className="auth-page">
      <div className="auth-bg-orb orb-one"></div>
      <div className="auth-bg-orb orb-two"></div>
      <div className="auth-bg-grid"></div>

      <div className="auth-theme">
        <ThemeToggle />
      </div>

      <section className="auth-left">
        <motion.div
          className="brand-block"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="brand-logo">
            <FaWallet />
          </div>

          <h1>SmartMoney</h1>
          <p>
            See where your money goes, plan what comes next and reach your
            goals. Every number comes from your own records.
          </p>
        </motion.div>

        <div className="auth-feature-row">
          <div>
            <FaChartLine />
            <span>Exact numbers</span>
          </div>
          <div>
            <FaLock />
            <span>No ads, no tracking</span>
          </div>
        </div>
      </section>

      <section className="auth-right">
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
        >
          <div className="auth-card-header">
            <h2>{title}</h2>
            {intro && <p>{intro}</p>}
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {children}
        </motion.div>
      </section>
    </main>
  );
}

export default AuthLayout;
