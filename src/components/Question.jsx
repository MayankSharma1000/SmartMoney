/** One question. After an answer it says what was right and why. */
function Question({ question, picked, onPick, level: Heading = "h3", children }) {
  const { ask, options, answer, why } = question;
  const answered = picked !== null;

  return (
    <div className="question">
      <Heading>{ask}</Heading>
      <div className="answers">
        {options.map((option, i) => {
          const state = !answered ? "" : i === answer ? "right" : i === picked ? "wrong" : "";
          return (
            <button key={option} className={state} aria-disabled={answered} onClick={() => !answered && onPick(i)}>
              {option}
              {state && <span className="mark">{state === "right" ? "Right answer" : "Your answer"}</span>}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {answered && (
          <p>
            <b>{picked === answer ? "Right!" : "Not this time."}</b> {why}
          </p>
        )}
      </div>
      {answered && children}
    </div>
  );
}

export default Question;
