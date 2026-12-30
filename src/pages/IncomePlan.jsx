import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";

import { api } from "../api";
import Loaded from "../components/Loaded";
import Page from "../components/Page";
import Slider from "../components/Slider";
import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { patchData, useData } from "../hooks/useData";
import { useMoney } from "../hooks/useMoney";
import { moveSplit } from "../utils/growth";

const SAVE_AFTER = 600;

/* The answer to a change is the whole plan, so there is nothing to ask for again. */
const showPlan = ({ data }) => patchData((path) => path === "/money-plan", () => data);

const NAMES = {
  needs: { name: "Needs", about: "Food, travel, bills, health, school" },
  wants: { name: "Wants", about: "Shopping, fun, trips, other" },
  savings: { name: "Savings", about: "Put into goals this month" }
};

function Split({ data }) {
  const money = useMoney();
  const notify = useNotice();
  const { needs, wants, savings } = data.plan;
  const [moved, setMoved] = useState(null);
  const split = moved ?? { needs, wants, savings };

  /* Saved once the sliders rest. */
  useEffect(() => {
    if (!moved) return undefined;
    const timer = setTimeout(async () => {
      try {
        showPlan(await api.put("/money-plan", moved));
      } catch (error) {
        notify(error.message);
      }
      setMoved(null);
    }, SAVE_AFTER);
    return () => clearTimeout(timer);
  }, [moved, notify]);

  return (
    <section>
      <h2>Split {money(data.income)} this month</h2>
      <p>50, 30 and 20 is a common place to start. Move a slider to make it yours.</p>
      <div className="stack-bar three" aria-hidden="true">
        {Object.entries(split).map(([name, percent]) => (
          <span key={name} className={name} style={{ width: `${percent}%` }} />
        ))}
      </div>
      <ul className="cases">
        {data.rows.map(({ name, used }) => {
          const planned = Math.round((data.income * split[name]) / 100);
          const over = name !== "savings" && used > planned;
          return (
            <li key={name}>
              <Slider
                label={NAMES[name].name}
                show={`${split[name]}%, ${money(planned)}`}
                min={0}
                max={100}
                value={split[name]}
                onChange={(value) => setMoved(moveSplit(split, name, value))}
              />
              <div className="row">
                <small>{NAMES[name].about}</small>
                <b className={over ? "up" : ""}>
                  {money(used)} so far{over && `, ${money(Math.round(used - planned))} over`}
                </b>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Step({ done, title, children }) {
  return (
    <li className={done ? "step done" : "step"}>
      <h3>
        {title} {done && <span className="mark">Done</span>}
      </h3>
      {children}
    </li>
  );
}

function Steps({ data }) {
  const money = useMoney();
  const notify = useNotice();
  const { emergency, costlyDebt, done, plan } = data;

  /* The box moves at once, and moves back if it could not be saved. */
  const tick = (name) => async (event) => {
    const { checked } = event.target;
    showPlan({ data: { ...data, plan: { ...plan, [name]: checked } } });
    try {
      showPlan(await api.put("/money-plan", { [name]: checked }));
    } catch (error) {
      showPlan({ data });
      notify(error.message);
    }
  };

  return (
    <section>
      <h2>Your next steps</h2>
      <p>A common order, from most urgent to least. Yours may differ.</p>
      <ol className="steps">
        <Step done={done.emergency} title="Rainy-day fund">
          {emergency.needsAMonth > 0 ? (
            <>
              <p>
                You have <b>{money(emergency.saved)}</b>, enough for {emergency.months} {emergency.months === 1 ? "month" : "months"} of needs. Three months is{" "}
                {money(emergency.target)}.
              </p>
              <div className="bar" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (emergency.saved / emergency.target) * 100)}%` }} />
              </div>
            </>
          ) : (
            <p>After a full month of records, we can work out how much three months of needs costs you.</p>
          )}
          <p>
            <Link to="/plan">{emergency.saved > 0 ? "See your goals" : "Start a goal of the kind “Emergency Fund”"}</Link>
          </p>
        </Step>
        <Step done={done.debt} title="Clear costly debt">
          <p>
            {costlyDebt > 0 ? (
              <>
                You owe <b>{money(costlyDebt)}</b> on cards and personal loans. These often cost far more than savings earn.
              </>
            ) : (
              "No card or personal loan debt is recorded."
            )}
          </p>
          <p>
            {costlyDebt > 0 ? <Link to="/debt">Plan how to clear it</Link> : <Link to="/learn/costly-debt">Why card bills grow</Link>}
          </p>
        </Step>
        <Step done={done.cover} title="Cover the big risks">
          <label className="tick">
            <input type="checkbox" checked={plan.healthCover} onChange={tick("healthCover")} />I have health cover
          </label>
          <label className="tick">
            <input type="checkbox" checked={plan.lifeCover} onChange={tick("lifeCover")} />I have life cover, or no one needs my income
          </label>
          <p>
            <Link to="/learn/insurance">What to look for</Link>
          </p>
        </Step>
        <Step title="Invest for later">
          <p>{done.emergency && done.debt && done.cover ? "The steps before this are done, so you are ready to learn about this one." : "Most people start once the steps above are under way."}</p>
          <p>
            <Link to="/learn/grow">Compare the options</Link>
          </p>
        </Step>
      </ol>
    </section>
  );
}

function IncomePlan() {
  const { user } = useSession();
  if (user.accountType !== "adult") return <Navigate to="/learn" replace />;
  return <Plan />;
}

function Plan() {
  const state = useData("/money-plan");

  return (
    <Page title="Your income plan" back={{ to: "/learn", name: "Learn" }} addButton={false} layout="income">
      <Loaded state={state}>
        {(data) => (
          <>
            {data.income > 0 ? (
              <Split data={data} />
            ) : (
              <section>
                <h2>Start with your income</h2>
                <p>Add what comes in each month and we will show how you could split it.</p>
                <p>
                  <Link to="/account" className="main-button">
                    Add your income
                  </Link>
                </p>
              </section>
            )}
            <Steps data={data} />
          </>
        )}
      </Loaded>
    </Page>
  );
}

export default IncomePlan;
