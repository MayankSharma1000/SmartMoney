import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

import { DEBT_TYPES, HOLDING_TYPES } from "../../shared/options.mjs";
import { api } from "../api";
import BigNumber from "../components/BigNumber";
import Dialog from "../components/Dialog";
import { AmountField, DeleteButton, Field, Problem } from "../components/Form";
import LineChart from "../components/LineChart";
import Loaded from "../components/Loaded";
import Page from "../components/Page";
import Term from "../components/Term";
import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { refresh, useData } from "../hooks/useData";
import { useForm } from "../hooks/useForm";
import { useMoney } from "../hooks/useMoney";

/* The two things this screen adds to and changes. */
const KINDS = {
  own: {
    path: "/investments",
    title: "something you own",
    start: { name: "", type: "Bank account", investedAmount: "", currentValue: "" },
    fields: (form) => (
      <>
        <Field label="Kind" options={HOLDING_TYPES} {...form.field("type")} />
        <AmountField label="Worth now" {...form.field("currentValue")} />
        <AmountField
          label="What you paid or put in (optional)"
          hint="Leave this empty for a bank account or cash."
          required={false}
          {...form.field("investedAmount")}
        />
      </>
    ),
    toSend: (values) => ({ ...values, investedAmount: values.investedAmount || values.currentValue })
  },
  owe: {
    path: "/debts",
    title: "something you owe",
    start: { name: "", type: "Credit card", balance: "" },
    fields: (form) => (
      <>
        <Field label="Kind" options={DEBT_TYPES} {...form.field("type")} />
        <AmountField label="Left to pay" {...form.field("balance")} />
      </>
    ),
    toSend: (values) => values
  }
};

function WealthForm({ kind, record, onClose }) {
  const { path, title, start, fields, toSend } = KINDS[kind];
  const notify = useNotice();

  const run = async (request, message) => {
    await request();
    await refresh();
    notify(message);
    onClose();
  };

  const form = useForm(
    record ? Object.fromEntries(Object.keys(start).map((name) => [name, record[name]])) : start,
    (values) =>
      run(
        () => (record ? api.put(`${path}/${record.id}`, toSend(values)) : api.post(path, toSend(values))),
        record ? "Saved." : `Added ${values.name}.`
      )
  );

  return (
    <Dialog title={record ? `Change ${record.name}` : `Add ${title}`} typeFirst={!record} onClose={onClose}>
      <form onSubmit={form.submit}>
        <Field label="Name" minLength={2} maxLength={100} {...form.field("name")} />
        {fields(form)}
        <Problem>{form.error}</Problem>
        <button className="main-button" disabled={form.saving}>
          Save
        </button>
        {record && (
          <DeleteButton
            onDelete={() =>
              run(() => api.delete(`${path}/${record.id}`), `Deleted ${record.name}.`).catch((error) =>
                notify(error.message)
              )
            }
          >
            Delete
          </DeleteButton>
        )}
      </form>
    </Dialog>
  );
}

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
              {owed.length ? (
                <ul className="list">
                  {owed.map((item) => (
                    <li key={item.id}>
                      <button className="record" onClick={() => setForm({ kind: "owe", record: item })}>
                        <span className="record-name">
                          {item.name}
                          <small>{item.type}</small>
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
