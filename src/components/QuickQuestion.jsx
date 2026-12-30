import { useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../api";
import { patchData, useData } from "../hooks/useData";
import { QUICK } from "../learn/quick";
import Loading from "./Loading";
import Question from "./Question";

const remember = (quick) => patchData((path) => path === "/learn", (data) => ({ ...data, quick: quick(data.quick) }));

/** One question at a time. A question someone has answered does not come back. */
function QuickQuestion({ who, today }) {
  const { data, error } = useData("/learn");
  const [shown, setShown] = useState(null);
  const [picked, setPicked] = useState(null);

  if (!data && error) return null;

  /* Starts at a different place each day, so the first one is not the same for everyone. */
  const start = Math.floor(new Date(today) / 86400000) % QUICK[who].length;
  const inOrder = [...QUICK[who].slice(start), ...QUICK[who].slice(0, start)];
  const question = shown ?? (data && inOrder.find(({ id }) => !data.quick.includes(id)));

  const pick = (choice) => {
    setShown(question);
    setPicked(choice);
    remember((quick) => [...quick, question.id]);
    /* If this fails, the question comes back another day. */
    api.put(`/learn/quick/${question.id}`, { correct: choice === question.answer }).catch(() => {});
  };

  const next = () => {
    setShown(null);
    setPicked(null);
  };

  const again = async () => {
    await api.delete("/learn/quick").then(() => remember(() => []), () => {});
  };

  return (
    <section className="quiz">
      <div className="row">
        <h2>Quick question</h2>
        <Link to="/learn">All lessons</Link>
      </div>
      {!data && <Loading />}
      {question && (
        <Question question={question} picked={picked} onPick={pick}>
          <button className="main-button" onClick={next}>
            Another one
          </button>
        </Question>
      )}
      {data && !question && (
        <div className="quiz-end">
          <p>
            You have answered all {QUICK[who].length}. A lesson is a good next step.
          </p>
          <button className="quiet" onClick={again}>
            Go through them again
          </button>
        </div>
      )}
    </section>
  );
}

export default QuickQuestion;
