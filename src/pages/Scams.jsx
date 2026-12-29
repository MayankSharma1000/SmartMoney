import { useState } from "react";

import Page from "../components/Page";
import Source from "../components/Source";
import { useSession } from "../context/Session";
import { judge, SIGNS } from "../learn/scams";

const RESULTS = {
  none: { title: "Tick what fits", text: "Think of a call, message or offer you got. Tick everything that is true." },
  careful: { title: "Be careful", text: "This alone does not prove a trick. Find the person or firm yourself, with a number you already trust, and ask." },
  stop: { title: "Stop. This looks like a scam", text: "Do not pay, click or share a code. Hang up or block them." }
};

function Checker() {
  const [ticked, setTicked] = useState([]);
  const result = judge(ticked);
  const reasons = SIGNS.filter((sign) => sign.stop && ticked.includes(sign.id));

  return (
    <section className="checker">
      <h2>What happened?</h2>
      <div className="signs">
        {SIGNS.map(({ id, text }) => (
          <label key={id} className="tick">
            <input
              type="checkbox"
              checked={ticked.includes(id)}
              onChange={() => setTicked(ticked.includes(id) ? ticked.filter((one) => one !== id) : [...ticked, id])}
            />
            {text}
          </label>
        ))}
      </div>
      <div className={`verdict ${result}`} role="status">
        <h3>{RESULTS[result].title}</h3>
        <p>{RESULTS[result].text}</p>
        {reasons.map(({ id, stop }) => (
          <p key={id}>{stop}</p>
        ))}
      </div>
      {ticked.length > 0 && (
        <button className="quiet" onClick={() => setTicked([])}>
          Start again
        </button>
      )}
    </section>
  );
}

function Scams() {
  const teen = useSession().user.accountType === "teen";

  return (
    <Page title={teen ? "Is it a trick?" : "Is it a scam?"} back={{ to: "/learn", name: "Learn" }} addButton={false} layout="scams">
      <Checker />
      <section className="after">
        <h2>Already lost money?</h2>
        <ol>
          {teen && (
            <li>
              <b>Tell a parent now.</b> It is not your fault, and speed helps.
            </li>
          )}
          <li>
            <b>Call your bank.</b> Ask them to block the card, UPI or account. Use the number on the card.
          </li>
          <li>
            <b>
              Call <a href="tel:1930">1930</a>
            </b>
            , the national helpline, or report it at{" "}
            <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">
              cybercrime.gov.in<span className="hidden"> (opens in a new tab)</span>
            </a>
            . <Source fact="helpline" />
          </li>
          <li>
            <b>Do both within five days.</b> Under RBI’s rules for payments from 1 January 2027, that can decide how much you get back.{" "}
            <Source fact="fraudRules" />
          </li>
          <li>
            <b>Keep the proof.</b> Save the messages, numbers and payment details. Then change your PIN and passwords.
          </li>
        </ol>
      </section>
    </Page>
  );
}

export default Scams;
