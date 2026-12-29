import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { LESSONS } from "../../shared/lessons.mjs";
import { api } from "../api";
import { Problem } from "../components/Form";
import Page from "../components/Page";
import Question from "../components/Question";
import Source from "../components/Source";
import { WIDGETS } from "../components/Widgets";
import { useSession } from "../context/Session";
import { refresh } from "../hooks/useData";
import { LESSON_WORDS } from "../learn/lessons";
import NotFound from "./NotFound";

const BACK = { to: "/learn", name: "All lessons" };

function Card({ card }) {
  const Widget = WIDGETS[card.widget];
  return (
    <section>
      <h2>{card.title}</h2>
      <p>{card.text}</p>
      {Widget && <Widget />}
      {card.link && (
        <p>
          <Link to={card.link.to}>{card.link.name}</Link>
        </p>
      )}
      {card.fact && <Source fact={card.fact} />}
    </section>
  );
}

function Quiz({ id, questions, next }) {
  const [number, setNumber] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState(0);
  const [error, setError] = useState("");
  const total = questions.length;

  const save = async (score) => {
    setError("");
    try {
      await api.put(`/learn/${id}`, { score, total });
      await refresh();
    } catch (problem) {
      setError(`Your score was not saved. ${problem.message}`);
    }
  };

  const pick = (option) => {
    const score = right + (option === questions[number].answer ? 1 : 0);
    setPicked(option);
    setRight(score);
    if (number === total - 1) save(score);
  };

  const go = (to) => {
    setNumber(to);
    setPicked(null);
    if (!to) setRight(0);
  };

  if (number === total) {
    return (
      <div className="quiz-end" role="status">
        <h2>
          {right} of {total} right
        </h2>
        <p>{right === total ? "You know this one." : "Read the cards again and have another go."}</p>
        <Problem>{error}</Problem>
        {error && (
          <button className="quiet" onClick={() => save(right)}>
            Save it again
          </button>
        )}
        <div className="pair">
          <button className="quiet" onClick={() => go(0)}>
            Try again
          </button>
          <Link className="main-button" to={next ? `/learn/${next}` : "/learn"}>
            {next ? "Next lesson" : "All lessons"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="row">
        <h2>Quiz</h2>
        <span>
          Question {number + 1} of {total}
        </span>
      </div>
      <Question question={questions[number]} picked={picked} onPick={pick}>
        <button className="main-button" onClick={() => go(number + 1)}>
          {number === total - 1 ? "See your score" : "Next question"}
        </button>
      </Question>
    </>
  );
}

function Lesson() {
  const { id } = useParams();
  const ids = LESSONS[useSession().user.accountType];
  if (!ids.includes(id)) return <NotFound />;

  const { title, cards, questions } = LESSON_WORDS[id];
  return (
    <Page title={title} back={BACK} addButton={false} layout="lesson">
      {cards.map((card) => (
        <Card key={card.title} card={card} />
      ))}
      {/* A new key starts the next lesson's quiz from the beginning. */}
      <section className="quiz" key={id}>
        <Quiz id={id} questions={questions} next={ids[ids.indexOf(id) + 1]} />
      </section>
    </Page>
  );
}

export default Lesson;
