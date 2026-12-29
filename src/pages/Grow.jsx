import { useState } from "react";

import { Field } from "../components/Form";
import Page from "../components/Page";
import Slider from "../components/Slider";
import Source from "../components/Source";
import { useSession } from "../context/Session";
import { useMoney } from "../hooks/useMoney";
import { OPTIONS, ROWS } from "../learn/options";
import { grow, inTodaysMoney } from "../utils/growth";

/* Examples to compare, not forecasts. */
const CASES = [
  { name: "Low", rate: 4 },
  { name: "Middle", rate: 7 },
  { name: "High", rate: 10 }
];
const INFLATION = 4;

function Calculator({ teen }) {
  const money = useMoney();
  const [start, setStart] = useState(teen ? 1000 : 10000);
  const [monthly, setMonthly] = useState(teen ? 200 : 3000);
  const [years, setYears] = useState(10);
  const results = CASES.map((one) => ({ ...one, ...grow({ start, monthly, years, rate: one.rate }) }));
  const most = Math.max(1, ...results.map(({ value }) => value));
  const round = (value) => money(Math.round(value));

  return (
    <section className="calculator">
      <h2>What could it become?</h2>
      <div className="sliders">
        <Slider label="Start with" show={money(start)} min={0} max={teen ? 20000 : 500000} step={teen ? 500 : 5000} value={start} onChange={setStart} />
        <Slider label="Add each month" show={money(monthly)} min={0} max={teen ? 2000 : 50000} step={teen ? 50 : 500} value={monthly} onChange={setMonthly} />
        <Slider label="For" show={years === 1 ? "1 year" : `${years} years`} min={1} max={40} value={years} onChange={setYears} />
      </div>
      <p>
        You put in <b>{round(results[0].putIn)}</b> in all.
      </p>
      <ul className="cases">
        {results.map(({ name, rate, value, putIn }) => (
          <li key={name}>
            <div className="row">
              <b>
                {name}, {rate}% a year
              </b>
              <b>{round(value)}</b>
            </div>
            <div className="stack-bar" aria-hidden="true" style={{ width: `${(value / most) * 100}%` }}>
              <span style={{ width: `${value ? (putIn / value) * 100 : 0}%` }} />
            </div>
            <small>Buys what {round(inTodaysMoney(value, years, INFLATION))} buys today</small>
          </li>
        ))}
      </ul>
      <p className="hint">
        <i className="key put-in" /> What you put in <i className="key earned" /> Growth
      </p>
      <p className="hint">
        These are examples, not promises. The small line under each counts prices going up {INFLATION}% a year.
      </p>
      <Source fact="inflation" />
    </section>
  );
}

function Compare({ options }) {
  const [ids, setIds] = useState([options[0].id, options.find(({ id }) => id === "funds").id]);
  const pair = ids.map((id) => options.find((option) => option.id === id));
  const choices = options.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <section className="compare">
      <h2>Compare two</h2>
      <div className="pair">
        {["First", "Second"].map((label, i) => (
          <Field
            key={label}
            label={label}
            options={choices}
            value={ids[i]}
            onChange={(event) => setIds(ids.map((id, at) => (at === i ? event.target.value : id)))}
          />
        ))}
      </div>
      <table>
        <thead className="hidden">
          <tr>
            <th>What</th>
            {pair.map((option, i) => (
              <th key={i}>{option.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              {pair.map((option, i) => (
                <td key={i}>{option[key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Grow() {
  const teen = useSession().user.accountType === "teen";
  const options = OPTIONS.filter((option) => !teen || option.teen !== false);

  return (
    <Page title={teen ? "Ways to save" : "Ways to grow money"} back={{ to: "/learn", name: "Learn" }} addButton={false} layout="grow">
      <Calculator teen={teen} />
      <Compare options={options} />
      <section className="options">
        <h2>How each one works</h2>
        <p>
          We explain the options and never tell you which to buy.
          {teen ? " Talk to a parent before you choose." : " For advice on your own case, ask an adviser registered with SEBI."}
        </p>
        <div className="details">
          {options.map((option) => (
            <details key={option.id}>
              <summary>
                <span>
                  {option.name} <small>{option.risk} risk</small>
                </span>
              </summary>
              <p>{option.how}</p>
              <p>
                <b>How to start:</b> {option.start}
              </p>
              {option.rules.map(([rule, fact]) => (
                <p key={rule} className="rule">
                  {rule} <Source fact={fact} />
                </p>
              ))}
            </details>
          ))}
        </div>
      </section>
    </Page>
  );
}

export default Grow;
