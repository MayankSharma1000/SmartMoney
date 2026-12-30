import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

import BigNumber from "../components/BigNumber";
import LineChart from "../components/LineChart";
import Loaded from "../components/Loaded";
import Page from "../components/Page";
import Term from "../components/Term";
import WealthForm from "../components/WealthForm";
import { useSession } from "../context/Session";
import { useData } from "../hooks/useData";
import { useMoney } from "../hooks/useMoney";

function Wealth() {
  const { user } = useSession();
  const money = useMoney();
  const state = useData("/wealth");
  const [form, setForm] = useState(null);
  const { data } = state;

  if (user.accountType !== "adult") return <Navigate to="/" replace />;

  const signed = (amount) => (amount < 0 ? `− ${money(-amount)}` : money(amount));

  const top = data && (
    <>
      <div className="big">
        <div>
          <h2>
            <Term>Net worth</Term>
          </h2>
          <BigNumber>{signed(data.netWorth)}</BigNumber>
        </div>
        <span>
          own {money(data.totalOwned)}
          <br />
          owe {money(data.totalOwed)}
        </span>
      </div>
      {data.history.length > 1 ? (
        <LineChart points={data.history} />
      ) : (
        <p>We note this number every month you visit. From next month you will see a line here.</p>
      )}
    </>
  );

  return (
    <Page title="Wealth" top={top} layout="wealth">
      <Loaded state={state}>
        {({ owned, owed, inGoals }) => (
          <>
            <section>
              <div className="row">
                <h2>
                  <Term>What you own</Term>
                </h2>
                <button className="link" onClick={() => setForm({ kind: "own" })}>
                  Add
                </button>
              </div>
              {!owned.length && !inGoals && <p>Start with your bank balance. Then add investments, gold or property.</p>}
              <ul className="list">
                {owned.map((item) => (
                  <li key={item.id}>
                    <button className="record" onClick={() => setForm({ kind: "own", record: item })}>
                      <span className="record-name">
                        {item.name}
                        <small>
                          {item.type}
                          {item.change !== 0 &&
                            `, ${item.change > 0 ? "up" : "down"} ${money(Math.abs(item.change))} since you put it in`}
                        </small>
                      </span>
                      <span className="amount">{money(item.currentValue)}</span>
                    </button>
                  </li>
                ))}
                {inGoals > 0 && (
                  <li>
                    <Link to="/plan" className="record">
                      <span className="record-name">
                        Saved for goals
                        <small>From Plan</small>
                      </span>
                      <span className="amount">{money(inGoals)}</span>
                    </Link>
                  </li>
                )}
              </ul>
              {inGoals > 0 && (
                <p className="hint">
                  Goal savings are counted on their own, so leave them out of your bank balance above.
                </p>
              )}
            </section>
            <section>
              <div className="row">
                <h2>
                  <Term>What you owe</Term>
                </h2>
                <button className="link" onClick={() => setForm({ kind: "owe" })}>
                  Add
                </button>
              </div>
              {owed.length > 0 && (
                <Link to="/debt" className="main-button">
                  Plan how to clear it
                </Link>
              )}
              {owed.length ? (
                <ul className="list">
                  {owed.map((item) => (
                    <li key={item.id}>
                      <button className="record" onClick={() => setForm({ kind: "owe", record: item })}>
                        <span className="record-name">
                          {item.name}
                          <small>
                            {item.type}
                            {item.rate !== null && `, ${item.rate}% a year`}
                          </small>
                        </span>
                        <span className="amount">{money(item.balance)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Nothing here. Add a loan or a credit card bill if you have one.</p>
              )}
            </section>
          </>
        )}
      </Loaded>
      {form && <WealthForm {...form} onClose={() => setForm(null)} />}
    </Page>
  );
}

export default Wealth;
