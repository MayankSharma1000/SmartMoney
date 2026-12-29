import { useState } from "react";

const QUESTIONS = [
  {
    says: "“You won ₹500! Enter your UPI PIN to get it.”",
    trick: true,
    why: "You never need a PIN to receive money. A PIN only sends money out."
  },
  {
    says: "“This is your bank. Read me the code we just sent you.”",
    trick: true,
    why: "Banks never ask for a code. Anyone who has it can take your money."
  },
  {
    says: "Your friend is next to you and asks you to scan their code to pay back ₹40.",
    trick: false,
    why: "You know them and you owe it. Check the name and the amount before you pay."
  },
  {
    says: "“Pay ₹99 now and get double back tomorrow.”",
    trick: true,
    why: "Nobody can promise to double your money. Ask a parent before you pay anyone new."
  }
];

/** Practice at spotting money tricks. */
function Quiz() {
  const [number, setNumber] = useState(0);
  const [answer, setAnswer] = useState(null);
  const { says, trick, why } = QUESTIONS[number % QUESTIONS.length];

  return (
    <section className="quiz">
      <h2>Real or a trick?</h2>
      <p>{says}</p>
      <div aria-live="polite">
        {answer !== null && (
          <p>
            <b>{answer === trick ? "Right!" : "Not this time."} {trick ? "It’s a trick." : "It’s fine."}</b> {why}
          </p>
        )}
      </div>
      {answer === null ? (
        <div className="pair">
          <button onClick={() => setAnswer(false)}>It’s real</button>
          <button onClick={() => setAnswer(true)}>It’s a trick</button>
        </div>
      ) : (
        <button
          onClick={() => {
            setNumber(number + 1);
            setAnswer(null);
          }}
        >
          Next one
        </button>
      )}
    </section>
  );
}

export default Quiz;
