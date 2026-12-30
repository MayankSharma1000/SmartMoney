import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../api";
import { Problem } from "../components/Form";
import Jar from "../components/Jar";
import PiggyBank from "../components/PiggyBank";
import { useSession } from "../context/Session";

const SAMPLE_JAR = [
  { name: "spent", amount: 21400 },
  { name: "bills", amount: 5200 },
  { name: "kept", amount: 10000 },
  { name: "safe", amount: 23400 }
];

/** The first screen: what the app does, and four ways in. */
function Welcome() {
  const { openDemo, unreachable } = useSession();
  const [opening, setOpening] = useState("");
  const [error, setError] = useState("");

  /* A database that has been quiet takes a second to wake. Start now, before anyone taps. */
  useEffect(() => {
    api.get("/health").catch(() => {});
  }, []);

  const open = (as) => async () => {
    setOpening(as);
    setError("");
    try {
      await openDemo(as);
    } catch (problem) {
      setError(problem.message);
      setOpening("");
    }
  };

  return (
    <main className="welcome">
      <header>
        <span className="brand">SmartMoney</span>
        <nav aria-label="Account">
          <Link to="/login">Log in</Link>
          <Link to="/register" className="main-button">
            Create account
          </Link>
        </nav>
      </header>

      <div className="welcome-words">
        <h1>Know what you can spend. Save for what you want.</h1>
        <p>
          Write down what you spend in one line. SmartMoney sets aside your bills and savings, then
          shows the money that is really yours to use.
        </p>
        <Problem>{error || unreachable}</Problem>
      </div>

      <div className="welcome-demos">
        <section className="welcome-demo teen" aria-labelledby="teen-demo">
          <PiggyBank percent={60} label="A piggy bank, 60% full" />
          <div>
            <h2 id="teen-demo">For ages 12 to 17</h2>
            <p>Pocket money, one goal at a time, and practice at spotting money tricks.</p>
            <button className="main-button" disabled={Boolean(opening)} onClick={open("teen")}>
              {opening === "teen" ? "Opening" : "Demo as a teen"}
            </button>
          </div>
        </section>

        <section className="welcome-demo adult" aria-labelledby="adult-demo">
          <Jar bands={SAMPLE_JAR} label="A jar holding a month’s salary: spent, bills, savings and safe to spend" />
          <div>
            <h2 id="adult-demo">For adults</h2>
            <p>Salary, bills, goals, what you own and what you owe, all in one place.</p>
            <button className="main-button" disabled={Boolean(opening)} onClick={open("adult")}>
              {opening === "adult" ? "Opening" : "Demo as an adult"}
            </button>
          </div>
        </section>
      </div>

      <p className="welcome-note">
        The demos need no email or password. You get your own copy of made-up data, and it deletes
        itself after a day. <a href="https://github.com/MayankSharma1000/SmartMoney">See the code on GitHub</a>
      </p>
    </main>
  );
}

export default Welcome;
