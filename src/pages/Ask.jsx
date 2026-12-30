import { useEffect, useId, useState } from "react";
import { useLocation } from "react-router-dom";

import { api } from "../api";
import { Answer, DontKnow } from "../components/Answer";
import { Problem } from "../components/Form";
import Loading from "../components/Loading";
import Page from "../components/Page";
import { useSession } from "../context/Session";
import { onRefresh } from "../hooks/useData";

const EXAMPLES = {
  teen: [
    "How much did I spend on food last month?",
    "Can I afford 500 this month?",
    "What was my biggest expense last month?",
    "How much more do I need for my goal?",
    "What did I spend the most on last month?"
  ],
  adult: [
    "Food last month vs this month",
    "Can I afford 30,000 in 2 months?",
    "How much will I have left at the end of the month?",
    "What was my biggest expense last month?",
    "How many times did I use Uber last month?",
    "What bills are due next month?"
  ]
};

/** Ask about your own money in plain words. The answer comes from sums, not from guesses. */
function Ask() {
  const { user } = useSession();
  const { state, key } = useLocation();
  const id = useId();
  const [typed, setTyped] = useState(state?.question ?? "");
  const [asked, setAsked] = useState({ question: state?.question ?? "" });
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);

  const askFor = (question) => {
    setTyped(question);
    setAsked({ question });
  };

  /* A link from another screen can bring its own question. */
  useEffect(() => {
    if (state?.question) askFor(state.question);
  }, [state, key]);

  useEffect(() => {
    if (!asked.question) return undefined;
    let current = true;
    setWaiting(true);
    const load = async () => {
      try {
        const { data } = await api.post("/ask", asked, { repeat: true });
        if (current) setAnswer(data);
        if (current) setError("");
      } catch (problem) {
        if (current) setError(problem.message);
      }
      if (current) setWaiting(false);
    };
    load();
    /* Changing a record below the answer changes the answer too. */
    const stop = onRefresh(load);
    return () => {
      current = false;
      stop();
    };
  }, [asked]);

  const submit = (event) => {
    event.preventDefault();
    if (typed.trim().length > 1) askFor(typed.trim());
  };

  const top = (
    <form className="ask-box" onSubmit={submit}>
      <label className="hidden" htmlFor={id}>
        Your question
      </label>
      <input
        id={id}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={200}
        placeholder="Ask about your money"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
      <button className="main-button">Ask</button>
    </form>
  );

  return (
    <Page title="Ask" top={top} layout="ask">
      <Problem>{error}</Problem>
      <div className="hidden" aria-live="polite">
        {answer && !error && !waiting ? (answer.understood ? `Answer ready: ${answer.title}` : "I don’t know that one") : ""}
      </div>
      {waiting && <Loading />}
      {answer && !waiting && (answer.understood ? <Answer answer={answer} /> : <DontKnow answer={answer} asked={asked.question} onAsk={askFor} />)}
      <section className="tries">
        <h2>{answer ? "Ask something else" : "Try one of these"}</h2>
        <div className="examples">
          {EXAMPLES[user.accountType].map((question) => (
            <button key={question} onClick={() => askFor(question)}>
              {question}
            </button>
          ))}
        </div>
        <p className="hint">
          Every answer is added up from your own records. No AI is used, and nothing leaves SmartMoney.
        </p>
      </section>
    </Page>
  );
}

export default Ask;
