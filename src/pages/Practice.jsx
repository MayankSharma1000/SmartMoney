import { useState } from "react";

import Page from "../components/Page";
import Slider from "../components/Slider";
import { useMoney } from "../hooks/useMoney";
import { moveSplit, PRETEND, pretendYear } from "../utils/growth";

const START = 10000;
const YEARS = 10;
const EVEN = { savings: 40, gold: 20, shares: 40 };

const inPots = (split) => Object.fromEntries(Object.entries(split).map(([key, percent]) => [key, (START * percent) / 100]));
const totalOf = (pots) => pots.savings + pots.gold + pots.shares;

/** Ten pretend years, to feel how a mix goes up and down. */
function Practice() {
  const money = useMoney();
  const [split, setSplit] = useState(EVEN);
  const [years, setYears] = useState([]);

  const pots = years.length ? years.at(-1).next : inPots(split);
  const total = totalOf(pots);
  const totals = [START, ...years.map(({ next }) => totalOf(next))];
  const allSavings = Math.round(START * 1.04 ** years.length);
  const worst = Math.min(0, ...totals.slice(1).map((value, i) => value - totals[i]));
  const most = Math.max(...totals);
  const over = years.length === YEARS;
  const last = years.at(-1);

  return (
    <Page title="Practise investing" back={{ to: "/learn", name: "Learn" }} addButton={false} layout="practice">
      <section>
        <h2>{years.length ? "Your mix" : `Share out ${money(START)} of pretend money`}</h2>
        {years.length ? (
          <ul className="list">
            {Object.entries(PRETEND).map(([key, { name }]) => (
              <li key={key} className="record">
                <span className="record-name">
                  {name}
                  <small>{last.changes[key] < 0 ? `down ${-last.changes[key]}%` : `up ${last.changes[key]}%`} this year</small>
                </span>
                <span className="amount">{money(pots[key])}</span>
              </li>
            ))}
          </ul>
        ) : (
          Object.entries(PRETEND).map(([key, { name }]) => (
            <Slider
              key={key}
              label={name}
              show={`${split[key]}%, ${money((START * split[key]) / 100)}`}
              min={0}
              max={100}
              step={5}
              value={split[key]}
              onChange={(value) => setSplit(moveSplit(split, key, value))}
            />
          ))
        )}
        {!over && (
          <button className="main-button" onClick={() => setYears([...years, pretendYear(pots, Math.random())])}>
            {years.length ? "Next year" : "Start year 1"}
          </button>
        )}
        {years.length > 0 && (
          <button className="quiet" onClick={() => setYears([])}>
            Start again
          </button>
        )}
      </section>
      <section className="years">
        <div className="row">
          <h2>{years.length ? `After year ${years.length} of ${YEARS}` : "How it goes"}</h2>
          <b className="amount">{money(total)}</b>
        </div>
        <ol className="year-bars" aria-label="Your total each year">
          {totals.map((value, i) => (
            <li key={i}>
              <span style={{ height: `${(value / most) * 100}%` }} className={i && value < totals[i - 1] ? "fell" : ""} />
              <small>{i || "Start"}</small>
              <span className="hidden">{money(value)}</span>
            </li>
          ))}
        </ol>
        <div role="status">
          {over ? (
            <p>
              <b>{total >= allSavings ? "Your mix beat plain savings." : "Plain savings beat your mix this time."}</b> All in savings, you would
              have {money(allSavings)}. {worst < 0 && `Your worst year lost ${money(-worst)}. `}Play again and see how the end changes.
            </p>
          ) : (
            <p>
              {years.length
                ? `All in savings, you would have ${money(allSavings)} by now.`
                : "Savings grow slowly and do not fall. Gold and shares can jump up or drop."}
            </p>
          )}
        </div>
        <p className="hint">These years are made up. They are not real prices, and no real money is used.</p>
      </section>
    </Page>
  );
}

export default Practice;
