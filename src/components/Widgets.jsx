import { useState } from "react";

import { useSession } from "../context/Session";
import { useMoney } from "../hooks/useMoney";
import { grow, payOff } from "../utils/growth";
import { Choices } from "./Form";
import Slider from "./Slider";

/* The small things to try inside a lesson. */

function GrowWidget() {
  const money = useMoney();
  const teen = useSession().user.accountType === "teen";
  const [years, setYears] = useState(10);
  const monthly = teen ? 200 : 2000;
  const { putIn, earned, value } = grow({ monthly, years, rate: 7 });

  return (
    <div className="try">
      <Slider label={`Save ${money(monthly)} a month for`} show={years === 1 ? "1 year" : `${years} years`} min={1} max={30} value={years} onChange={setYears} />
      <div className="stack-bar" aria-hidden="true">
        <span style={{ width: `${(putIn / value) * 100}%` }} />
      </div>
      <p>
        You put in <b>{money(Math.round(putIn))}</b>. Growth adds <b>{money(Math.round(earned))}</b>.
      </p>
      <small>An example at 7% a year. Real growth changes from year to year.</small>
    </div>
  );
}

const DEBT = { balance: 50000, monthlyRate: 3.75 };

function DebtWidget() {
  const money = useMoney();
  const [payment, setPayment] = useState(2500);
  const result = payOff({ ...DEBT, payment });

  return (
    <div className="try">
      <Slider label="Pay each month" show={money(payment)} min={2000} max={15000} step={500} value={payment} onChange={setPayment} />
      <p>
        It takes <b>{result.months} months</b> and costs <b>{money(Math.round(result.interest))}</b> in interest.
      </p>
      <small>At 3.75% a month, with nothing new bought on the card.</small>
    </div>
  );
}

const THINGS = [
  { name: "Lunch", need: true },
  { name: "Game add-on", need: false },
  { name: "School notebook", need: true },
  { name: "Third pair of shoes", need: false }
];

function SortWidget() {
  const [picked, setPicked] = useState({});

  return (
    <div className="try">
      {THINGS.map(({ name, need }) => (
        <div key={name} className="sort-row">
          <b>{name}</b>
          <Choices
            label={name}
            options={[
              { value: true, label: "Need" },
              { value: false, label: "Want" }
            ]}
            value={picked[name]}
            onChange={(value) => setPicked({ ...picked, [name]: value })}
          />
          <small aria-live="polite">
            {picked[name] !== undefined && (picked[name] === need ? "Most people agree." : `Most people say ${need ? "need" : "want"}.`)}
          </small>
        </div>
      ))}
    </div>
  );
}

export const WIDGETS = { grow: GrowWidget, debt: DebtWidget, sort: SortWidget };
