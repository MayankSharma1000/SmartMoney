import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { api } from "../api";
import BigNumber from "../components/BigNumber";
import Dialog from "../components/Dialog";
import { AmountField, Choices, Field, Problem } from "../components/Form";
import Loaded from "../components/Loaded";
import Page from "../components/Page";
import Slider from "../components/Slider";
import WealthForm from "../components/WealthForm";
import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { patchData, refreshSoon, useData } from "../hooks/useData";
import { useForm } from "../hooks/useForm";
import { useMoney } from "../hooks/useMoney";
import { clearDebts, inOrder, interestAMonth, inWords, monthAfter, payOnlyLeast, payRange } from "../utils/debtPlan";

const PATH = "/debts/plan";
const SAVE_AFTER = 600;
const CUTS = [0, 10, 25, 50];

const ORDERS = [
  { value: "interest", label: "Highest interest first" },
  { value: "smallest", label: "Smallest first" }
];

const sum = (list) => list.reduce((total, amount) => total + amount, 0);

/** "I paid some": lowers what is left on one debt. */
function PayForm({ debt, onClose }) {
  const money = useMoney();
  const notify = useNotice();
  const form = useForm({ amount: debt.payment ? Math.min(debt.payment, debt.balance) : "", addRecord: false }, async (values) => {
    const { data } = await api.post(`/debts/${debt.id}/payments`, values);
    await refreshSoon();
    notify(data.left ? `Saved. ${money(data.left)} left on ${debt.name}.` : `You did it! ${debt.name} is cleared.`);
    onClose();
  });

  return (
    <Dialog title={`Paid ${debt.name}`} typeFirst onClose={onClose}>
      <form onSubmit={form.submit}>
        <AmountField label="How much did you pay?" hint={`${money(debt.balance)} is left to pay.`} {...form.field("amount")} />
        <label className="tick">
          <input
            type="checkbox"
            checked={form.values.addRecord}
            onChange={(event) => form.set({ addRecord: event.target.checked })}
          />
          Add it to Activity too
        </label>
        <p className="hint">Leave this empty if the payment is already one of your bills.</p>
        <Problem>{form.error}</Problem>
        <button className="main-button" disabled={form.saving}>
          Save
        </button>
      </form>
    </Dialog>
  );
}

function Debts({ debts, open }) {
  const money = useMoney();

  return (
    <section>
      <div className="row">
        <h2>What you owe</h2>
        <button className="link" onClick={() => open({ name: "debt" })}>
          Add a debt
        </button>
      </div>
      <ul className="list">
        {debts.map((debt) => (
          <li key={debt.id} className="debt">
            <div className="row">
              <h3>{debt.name}</h3>
              <b>{money(debt.balance)}</b>
            </div>
            <p>
              {debt.rate === null ? "Add its interest to put it in the plan." : `${debt.rate}% a year`}
              {debt.rate !== null && debt.payment !== null && `, at least ${money(debt.payment)} a month`}
            </p>
            <div className="row">
              <button className="link" onClick={() => open({ name: "pay", debt })} aria-label={`I paid some of ${debt.name}`}>
                I paid some
              </button>
              <button className="link" onClick={() => open({ name: "debt", debt })} aria-label={`Change ${debt.name}`}>
                {debt.rate === null ? "Add interest" : "Change"}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="hint">Interest is not added by itself here. Correct the amount when your statement comes.</p>
    </section>
  );
}

function PlanSection({ known, choice, change, range, plan, today }) {
  const money = useMoney();
  const least = payOnlyLeast(known);
  const other = clearDebts({ debts: known, monthly: choice.monthly, first: choice.first === "interest" ? "smallest" : "interest" });
  const dearer = plan && other ? Math.round(plan.interest - other.interest) : 0;

  return (
    <section>
      <h2>Your plan</h2>
      <Slider
        label="Pay each month, on all of them"
        show={money(choice.monthly)}
        min={range.min}
        max={range.max}
        step={range.step}
        value={choice.monthly}
        onChange={(monthly) => change({ monthly })}
      />
      {range.least > 0 && <p>The least you must pay is {money(range.least)}.</p>}
      <Choices label="Which debt goes first" options={ORDERS} value={choice.first} onChange={(first) => change({ first })} />
      <p>
        {choice.first === "interest"
          ? "The extra money goes to the debt that charges most. This costs you the least."
          : "The extra money goes to the smallest debt, so you clear one sooner."}
        {dearer > 0 && ` It costs ${money(dearer)} more than starting with the highest interest.`}
      </p>
      {plan ? (
        <>
          <h3>In this order</h3>
          <ol className="steps">
            {plan.order.map(({ id, name, months }) => (
              <li key={id}>
                <b>{name}</b>, cleared in {monthAfter(today, months)}
              </li>
            ))}
          </ol>
          <p>
            {least === null
              ? known.some(({ payment }) => payment === null)
                ? "Add the least you must pay on each debt, and we will compare this with paying only that."
                : "Paying only the least would never clear them all, because interest is added faster."
              : least.interest - plan.interest >= 1 || least.months > plan.months
                ? `Paying only the least takes ${inWords(least.months)} and ${money(Math.round(least.interest))} in interest.`
                : "This is close to paying only the least. Move the slider to see what a little more does."}
          </p>
        </>
      ) : (
        <p>At this amount the interest grows faster than you pay. Move the slider up.</p>
      )}
    </section>
  );
}

/** Looks at the person's own spending for money that could go to the debts. */
function FindMoney({ wants, known, choice, plan, range, change }) {
  const money = useMoney();
  const notify = useNotice();
  const navigate = useNavigate();
  const [cuts, setCuts] = useState({});
  const [busy, setBusy] = useState(false);

  const freed = Math.round(sum(wants.map(({ category, amount }) => (amount * (cuts[category] ?? 0)) / 100)));
  const faster = freed > 0 ? clearDebts({ debts: known, monthly: choice.monthly + freed, first: choice.first }) : null;
  const [target] = inOrder(known, choice.first);
  const extra = freed || Math.round(choice.monthly - range.least);

  const use = () => {
    change({ monthly: choice.monthly + freed });
    setCuts({});
    notify(`Your plan is now ${money(choice.monthly + freed)} a month.`);
  };

  const saveUp = async () => {
    setBusy(true);
    try {
      await api.post("/savings", { title: `Pay off ${target.name}`.slice(0, 100), targetAmount: target.balance, planPeriod: "month", plan: extra });
      await refreshSoon();
      notify(`Now saving to pay off ${target.name}.`);
      navigate("/plan");
    } catch (error) {
      notify(error.message);
      setBusy(false);
    }
  };

  return (
    <section>
      <h2>Find money to pay faster</h2>
      {wants.length ? (
        <>
          <p>This is what you usually spend a month on things that can wait. What could you spend less on?</p>
          <ul className="cases">
            {wants.map(({ category, amount }) => (
              <li key={category}>
                <Field
                  label={`${category}, ${money(amount)} a month`}
                  options={CUTS.map((cut) => ({
                    value: cut,
                    label: cut ? `${cut}% less, frees ${money(Math.round((amount * cut) / 100))}` : "Keep it the same"
                  }))}
                  value={cuts[category] ?? 0}
                  onChange={(event) => setCuts({ ...cuts, [category]: Number(event.target.value) })}
                />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>After a full month of records, we can show what you spend on things that can wait.</p>
      )}
      <div aria-live="polite">
        {freed > 0 && (
          <p>
            That frees <b>{money(freed)} a month</b>.
            {faster && plan && plan.months > faster.months && ` You would finish ${inWords(plan.months - faster.months)} sooner.`}
            {faster && plan && plan.interest - faster.interest >= 1 && ` You would pay ${money(Math.round(plan.interest - faster.interest))} less interest.`}
          </p>
        )}
      </div>
      {freed > 0 && (
        <button className="main-button" onClick={use}>
          Add it to my plan
        </button>
      )}
      {extra > 0 && target && (
        <>
          <h3>Would you rather save up first?</h3>
          <p>
            Keep paying the least on each debt. You can put {money(extra)} a month aside in a goal and pay off {target.name} in one go.
            {target.rate > 0 && " Paying as you go costs less, because the interest stops sooner."}
          </p>
          <button className="quiet" disabled={busy} onClick={saveUp}>
            Save up to pay off {target.name}
          </button>
        </>
      )}
    </section>
  );
}

function Planner({ data, open, onPlan }) {
  const notify = useNotice();
  const known = data.debts.filter(({ rate }) => rate !== null);
  const [moved, setMoved] = useState(null);

  const saved = moved ?? data.plan;
  const range = payRange(known, saved?.monthly);
  const wanted = saved?.monthly ?? Math.ceil((range.min * 1.2) / range.step) * range.step;
  /* What must be paid can go up after a plan was saved. */
  const choice = { monthly: Math.max(range.min, wanted), first: saved?.first ?? "interest" };
  const plan = known.length ? clearDebts({ debts: known, ...choice }) : null;

  /* Saved once the slider rests. */
  useEffect(() => {
    if (!moved) return undefined;
    const timer = setTimeout(async () => {
      try {
        const answer = await api.put(PATH, moved);
        patchData((path) => path === PATH, () => answer.data);
      } catch (error) {
        notify(error.message);
      }
      setMoved((now) => (now === moved ? null : now));
    }, SAVE_AFTER);
    return () => clearTimeout(timer);
  }, [moved, notify]);

  /* The numbers at the top of the screen follow the slider. */
  const months = plan?.months;
  const interest = plan?.interest;
  useEffect(() => onPlan({ months, interest }), [months, interest, onPlan]);

  const change = (changes) => setMoved({ ...choice, ...changes });

  return (
    <>
      {known.length > 0 ? (
        <PlanSection known={known} choice={choice} change={change} range={range} plan={plan} today={data.today} />
      ) : (
        <section>
          <h2>Your plan</h2>
          <p>Add the interest on a debt, and we will work out when you can be free of it.</p>
        </section>
      )}
      <Debts debts={data.debts} open={open} />
      {known.length > 0 && (
        <FindMoney wants={data.wants} known={known} choice={choice} plan={plan} range={range} change={change} />
      )}
      <section>
        <h2>Good to know</h2>
        <ul className="plain">
          <li>Always pay the least on every debt first. Missing one can add a fee.</li>
          <li>Ask your bank if a loan charges a fee for paying early.</li>
          <li>We leave out new spending on a card, so a card you still use takes longer.</li>
        </ul>
        <p>
          <Link to="/learn/costly-debt">Read the lesson on costly debt</Link>
        </p>
      </section>
    </>
  );
}

function Debt() {
  const { user } = useSession();
  if (user.accountType !== "adult") return <Navigate to="/" replace />;
  return <DebtScreen />;
}

function DebtScreen() {
  const money = useMoney();
  const state = useData(PATH);
  const [form, setForm] = useState(null);
  const [plan, setPlan] = useState({});
  const { data } = state;
  const close = () => setForm(null);
  const known = data?.debts.filter(({ rate }) => rate !== null) ?? [];

  const top = data?.debts.length > 0 && (
    <div className="big">
      <div>
        <h2>{plan.months ? "Free of debt in" : "You owe"}</h2>
        <BigNumber>{plan.months ? monthAfter(data.today, plan.months) : money(sum(data.debts.map(({ balance }) => balance)))}</BigNumber>
      </div>
      <span>
        {plan.months && (
          <>
            in {inWords(plan.months)}
            <br />
            {money(Math.round(plan.interest))} interest in all
          </>
        )}
        {!plan.months && known.length > 0 && <>{money(Math.round(interestAMonth(known)))} interest a month</>}
      </span>
    </div>
  );

  return (
    <Page title="Clear your debts" back={{ to: "/wealth", name: "Wealth" }} top={top} addButton={false} layout="debts">
      <Loaded state={state}>
        {(loaded) =>
          loaded.debts.length ? (
            <Planner data={loaded} open={setForm} onPlan={setPlan} />
          ) : (
            <div className="empty">
              <p>Add a loan or a card bill, and see when you can be free of it.</p>
              <button className="main-button" onClick={() => setForm({ name: "debt" })}>
                Add a debt
              </button>
            </div>
          )
        }
      </Loaded>
      {form?.name === "debt" && <WealthForm kind="owe" record={form.debt} onClose={close} />}
      {form?.name === "pay" && <PayForm debt={form.debt} onClose={close} />}
    </Page>
  );
}

export default Debt;
