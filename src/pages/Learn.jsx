import { Link } from "react-router-dom";

import { LESSONS } from "../../shared/lessons.js";
import Loaded from "../components/Loaded";
import Page from "../components/Page";
import { useSession } from "../context/Session";
import { useData } from "../hooks/useData";
import { LESSON_WORDS } from "../learn/lessons";

const TOOLS = {
  teen: [
    { to: "/learn/practice", name: "Practise investing", about: "Pretend money, ten pretend years." },
    { to: "/learn/grow", name: "Ways to save", about: "Compare them, and see how money grows." },
    { to: "/learn/scams", name: "Is it a trick?", about: "Check a message before you answer it." }
  ],
  adult: [
    { to: "/learn/income-plan", name: "Your income plan", about: "Split your pay and see your next step." },
    { to: "/debt", name: "Clear your debts", about: "See when you will be free, and how to get there sooner." },
    { to: "/learn/grow", name: "Ways to grow money", about: "Compare eight options and do the sums." },
    { to: "/learn/scams", name: "Is it a scam?", about: "Check a message, or act after a fraud." }
  ]
};

function Learn() {
  const who = useSession().user.accountType;
  const state = useData("/learn");

  return (
    <Page title="Learn" layout="learn">
      <section className="tools">
        <h2>Tools</h2>
        <ul>
          {TOOLS[who].map(({ to, name, about }) => (
            <li key={to}>
              <Link to={to}>
                <b>{name}</b>
                <span>{about}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Loaded state={state}>
        {({ done }) => {
          const ids = LESSONS[who];
          const finished = done.filter(({ lesson }) => ids.includes(lesson));
          const next = ids.find((id) => !finished.some(({ lesson }) => lesson === id));

          return (
            <section className="lessons">
              <div className="row">
                <h2>Lessons</h2>
                <span>
                  {finished.length} of {ids.length} done
                </span>
              </div>
              <div className="bar" aria-hidden="true">
                <span style={{ width: `${(finished.length / ids.length) * 100}%` }} />
              </div>
              <ol className="lesson-list">
                {ids.map((id) => {
                  const result = finished.find(({ lesson }) => lesson === id);
                  return (
                    <li key={id}>
                      <Link to={`/learn/${id}`} className="lesson-card">
                        <b>{LESSON_WORDS[id].title}</b>
                        <span>{LESSON_WORDS[id].about}</span>
                        <small>
                          {result ? `Done, ${result.score} of ${result.total} right` : id === next ? "Up next" : "4 cards and a quiz"}
                        </small>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        }}
      </Loaded>
    </Page>
  );
}

export default Learn;
