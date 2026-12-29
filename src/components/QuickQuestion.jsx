import { useState } from "react";
import { Link } from "react-router-dom";

import { QUICK } from "../learn/quick";
import Question from "./Question";

/** A different question each day. Teens and adults have their own set. */
function QuickQuestion({ who, today }) {
  const questions = QUICK[who];
  const [extra, setExtra] = useState(0);
  const [picked, setPicked] = useState(null);
  const day = Math.floor(new Date(today) / 86400000);

  return (
    <section className="quiz">
      <div className="row">
        <h2>Quick question</h2>
        <Link to="/learn">All lessons</Link>
      </div>
      <Question question={questions[(day + extra) % questions.length]} picked={picked} onPick={setPicked}>
        <button
          className="main-button"
          onClick={() => {
            setExtra(extra + 1);
            setPicked(null);
          }}
        >
          Another one
        </button>
      </Question>
    </section>
  );
}

export default QuickQuestion;
