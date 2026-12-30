import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  FREQUENCIES, GOAL_CATEGORIES, kindOf, PAYMENT_METHODS, RECURRING_CATEGORIES, RECURRING_INCOME
} from "../../shared/options.js";
import { api } from "../api";
import Dialog from "../components/Dialog";
import { AmountField, Choices, DeleteButton, Field, Problem } from "../components/Form";
import GoalSlider from "../components/GoalSlider";
import Loaded from "../components/Loaded";
import Page from "../components/Page";
import Term from "../components/Term";
import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { refreshSoon, useData } from "../hooks/useData";
import { useForm } from "../hooks/useForm";
import { useMoney } from "../hooks/useMoney";
import { addDays, dayMonth } from "../utils/days";
import { localToday } from "../utils/localToday";

/** Saves a form's values, updates every number on screen, then closes it. */
const useSave = (onClose) => {
  const notify = useNotice();
  return async (request, message) => {
    await request();
    await refreshSoon();
    notify(message);
    onClose();
  };
};

/* A delete that fails says so and leaves the form open. */
const useDelete = (path, name, onClose) => {
  const notify = useNotice();
  const save = useSave(onClose);
  return () => save(() => api.delete(path), `Deleted ${name}.`).catch((error) => notify(error.message));
};

function GoalForm({ goal, teen, onClose }) {
  const save = useSave(onClose);
  const remove = useDelete(`/savings/${goal?.id}`, goal?.title, onClose);
  const form = useForm(
    goal
      ? { title: goal.title, targetAmount: goal.targetAmount, currentAmount: goal.currentAmount, category: goal.category, targetDate: goal.targetDate ?? "", planPeriod: goal.planPeriod }
      : { title: "", targetAmount: "", currentAmount: "", category: "Other", targetDate: "", planPeriod: teen ? "week" : "month" },
    ({ targetDate, ...rest }) => {
      const values = { ...rest, currentAmount: rest.currentAmount || 0, ...(targetDate && { targetDate }) };
      return save(
        () => (goal ? api.put(`/savings/${goal.id}`, values) : api.post("/savings", values)),
        goal ? "Saved." : `Now saving for ${values.title}.`
      );
    }
  );

  return (
    <Dialog title={goal ? "Change this goal" : "New goal"} typeFirst={!goal} onClose={onClose}>
      <form onSubmit={form.submit}>
        <Field label="What are you saving for?" minLength={2} maxLength={100} {...form.field("title")} />
        <AmountField label="How much does it cost?" {...form.field("targetAmount")} />
        <AmountField label="Saved so far (optional)" required={false} {...form.field("currentAmount")} />
        <Field label="Needed by (optional)" type="date" required={false} {...form.field("targetDate")} />
        {!teen && <Field label="Kind of goal" options={GOAL_CATEGORIES} {...form.field("category")} />}
        <Choices
          label="How often you save"
          options={[
            { value: "week", label: "Save each week" },
            { value: "month", label: "Save each month" }
          ]}
          value={form.values.planPeriod}
          onChange={(planPeriod) => form.set({ planPeriod })}
        />
        <Problem>{form.error}</Problem>
        <button className="main-button" disabled={form.saving}>
          Save
        </button>
        {goal && <DeleteButton onDelete={remove}>Delete this goal</DeleteButton>}
      </form>
    </Dialog>
  );
}

function MoveMoney({ goal, onClose }) {
  const money = useMoney();
  const save = useSave(onClose);
  const [way, setWay] = useState("in");
  const left = Math.round((goal.targetAmount - goal.currentAmount) * 100) / 100;

  const form = useForm({ amount: "" }, ({ amount }) => {
    const total = goal.currentAmount + (way === "in" ? 1 : -1) * Number(amount);
    if (way === "in" && Number(amount) > left) throw new Error(`This goal needs only ${money(left)} more.`);
    if (total < 0) throw new Error(`There is only ${money(goal.currentAmount)} in this goal.`);
    return save(
      () => api.put(`/savings/${goal.id}`, { currentAmount: Math.round(total * 100) / 100 }),
      total >= goal.targetAmount ? `You did it! ${goal.title} is fully saved.` : "Saved."
    );
  });

  return (
    <Dialog title={goal.title} typeFirst onClose={onClose}>
      <form onSubmit={form.submit}>
        <Choices
          label="Put money in or take it out"
          options={[
            { value: "in", label: "Put in" },
            { value: "out", label: "Take out" }
          ]}
          value={way}
          onChange={setWay}
        />
        <AmountField label="Amount" {...form.field("amount")} />
        <Problem>{form.error}</Problem>
        <button className="main-button" disabled={form.saving}>
          {way === "in" ? "Put in" : "Take out"}
        </button>
      </form>
    </Dialog>
  );
}

function BillForm({ bill, teen, income, onClose }) {
  const save = useSave(onClose);
  const remove = useDelete(`/recurring-expenses/${bill?.id}`, bill?.title, onClose);
  const start = {
    title: "",
    amount: "",
    category: income ? (teen ? "Pocket money" : "Salary") : "Bills",
    frequency: income && teen ? "Weekly" : "Monthly",
    nextDueDate: "",
    paymentMethod: teen ? "Cash" : "Auto Debit"
  };
  const form = useForm(
    bill ? Object.fromEntries(Object.keys(start).map((name) => [name, bill[name]])) : start,
    (values) =>
      save(
        () => (bill ? api.put(`/recurring-expenses/${bill.id}`, values) : api.post("/recurring-expenses", values)),
        bill ? "Saved." : `Added ${values.title}.`
      )
  );

  return (
    <Dialog
      title={bill ? `Change ${bill.title}` : income ? "New regular money" : "New bill"}
      typeFirst={!bill}
      onClose={onClose}
    >
      <form onSubmit={form.submit}>
        <Field label="Name" minLength={2} maxLength={100} {...form.field("title")} />
        <AmountField label="Amount" {...form.field("amount")} />
        <div className="pair">
          <Field label="How often" options={FREQUENCIES} {...form.field("frequency")} />
          <Field
            label="Next date"
            type="date"
            min={bill ? undefined : addDays(localToday(), -31)}
            {...form.field("nextDueDate")}
          />
        </div>
        <Field label="Category" options={income ? RECURRING_INCOME : RECURRING_CATEGORIES} {...form.field("category")} />
        <Field label={income ? "Paid by" : "Paid with"} options={PAYMENT_METHODS} {...form.field("paymentMethod")} />
        <p className="hint">We add it to Activity on its day, so you do not have to.</p>
        <Problem>{form.error}</Problem>
        <button className="main-button" disabled={form.saving}>
          Save
        </button>
        {bill && <DeleteButton onDelete={remove}>Stop and delete</DeleteButton>}
      </form>
    </Dialog>
  );
}

function BudgetForm({ amount, onClose }) {
  const save = useSave(onClose);
  const form = useForm({ monthlyBudget: amount ?? "" }, (values) =>
    save(() => api.post("/budget", values), "Budget saved.")
  );

  return (
    <Dialog title="Budget for this month" typeFirst onClose={onClose}>
      <form onSubmit={form.submit}>
        <AmountField label="The most you want to spend" {...form.field("monthlyBudget")} />
        <Problem>{form.error}</Problem>
        <button className="main-button" disabled={form.saving}>
          Save
        </button>
      </form>
    </Dialog>
  );
}

function Goals({ home, open }) {
  const money = useMoney();
  const state = useData("/savings");

  return (
    <section>
      <div className="row">
        <h2>Goals</h2>
        <button className="link" onClick={() => open("goal")}>
          New goal
        </button>
      </div>
      <Loaded state={state}>
        {({ goals }) =>
          goals.length ? (
            <ul className="cards">
              {goals.map((goal) => {
                const percent = Math.floor((goal.currentAmount / goal.targetAmount) * 100);
                return (
                  <li key={goal.id} className="card">
                    <div className="row">
                      <h3>{goal.title}</h3>
                      <button className="link" onClick={() => open("goal", goal)} aria-label={`Change ${goal.title}`}>
                        Change
                      </button>
                    </div>
                    <p>
                      <b>{money(goal.currentAmount)}</b> of {money(goal.targetAmount)}
                    </p>
                    <div className="bar" role="img" aria-label={`${percent}% saved`}>
                      <span style={{ width: `${percent}%` }} />
                    </div>
                    {goal.isCompleted ? (
                      <p>
                        <b>You did it!</b> The whole amount is saved.
                      </p>
                    ) : (
                      <GoalSlider goal={goal} today={home?.today || localToday()} next={home?.nextMoney?.date} />
                    )}
                    <button className="quiet" onClick={() => open("money", goal)} aria-label={`Put money in or take it out of ${goal.title}`}>
                      Put in or take out
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty">
              <p>What do you want to save for? A goal shows how long it takes and keeps the money aside.</p>
              <button className="main-button" onClick={() => open("goal")}>
                Set a goal
              </button>
            </div>
          )
        }
      </Loaded>
    </section>
  );
}

function Regular({ title, income, addText, emptyText, open, children }) {
  const money = useMoney();
  const state = useData("/recurring-expenses");

  return (
    <section>
      <div className="row">
        <h2>{title}</h2>
        <button className="link" onClick={() => open(income ? "income" : "bill")}>
          {addText}
        </button>
      </div>
      {children}
      <Loaded state={state}>
        {(all) => {
          const shown = all.filter((bill) => (kindOf(bill.category) === "income") === Boolean(income));
          return shown.length ? (
            <ul className="list">
              {shown.map((bill) => (
                <li key={bill.id}>
                  <button className="record" onClick={() => open(income ? "income" : "bill", bill)}>
                    <span className="record-name">
                      {bill.title}
                      <small>
                        {bill.frequency}, next on {dayMonth(bill.nextDueDate)}
                      </small>
                    </span>
                    <span className={income ? "amount in" : "amount"}>
                      {income && "+ "}
                      {money(bill.amount)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>{emptyText}</p>
          );
        }}
      </Loaded>
    </section>
  );
}

function Budget({ home, open }) {
  const money = useMoney();
  if (!home) return null;
  const spent = home.safe.spent;
  const left = Math.round((home.budget - spent) * 100) / 100;

  return (
    <section>
      <div className="row">
        <h2>
          <Term>Budget</Term>
        </h2>
        <button className="link" onClick={() => open("budget")}>
          {home.budget ? "Change" : "Set a budget"}
        </button>
      </div>
      {home.budget ? (
        <>
          <p>
            <b>{money(spent)}</b> spent of {money(home.budget)}.{" "}
            {left < 0 ? `You are over by ${money(-left)}.` : `${money(left)} left.`}
          </p>
          <div className={left < 0 ? "bar more" : "bar"} aria-hidden="true">
            <span style={{ width: `${Math.min(100, (spent / home.budget) * 100)}%` }} />
          </div>
        </>
      ) : (
        <p>Pick the most you want to spend this month, and see how much of it is left.</p>
      )}
    </section>
  );
}

function Plan() {
  const { user } = useSession();
  const teen = user.accountType === "teen";
  const { data: home } = useData("/home");

  /* "/plan?new=goal" opens the form straight away. */
  const [search, setSearch] = useSearchParams();
  const [form, setForm] = useState(() => (search.get("new") ? { name: search.get("new") } : null));

  const open = (name, record) => setForm({ name, record });
  const close = () => {
    setForm(null);
    if (search.has("new")) setSearch({}, { replace: true });
  };

  return (
    <Page title="Plan" layout="plan">
      <Goals home={home} open={open} />
      <Regular
        title="Bills"
        addText="New bill"
        emptyText={teen ? "Pay for something every month, like a game or phone plan? Add it here." : "Add rent, phone, insurance and anything else that repeats."}
        open={open}
      />
      <Regular
        income
        title={teen ? "Pocket money" : "Regular income"}
        addText={teen ? "Add pocket money" : "Add income"}
        emptyText={
          teen
            ? "Tell us when you get it and we will count the days for you."
            : "Add your salary with its date, and it is recorded for you on that day."
        }
        open={open}
      >
        {!teen && (
          <p>
            <Link to="/learn/income-plan">See how you could split it</Link>
          </p>
        )}
      </Regular>
      {!teen && <Budget home={home} open={open} />}

      {form?.name === "goal" && <GoalForm goal={form.record} teen={teen} onClose={close} />}
      {form?.name === "money" && <MoveMoney goal={form.record} onClose={close} />}
      {form?.name === "bill" && <BillForm bill={form.record} teen={teen} onClose={close} />}
      {form?.name === "income" && <BillForm bill={form.record} teen={teen} income onClose={close} />}
      {form?.name === "budget" && <BudgetForm amount={home?.budget} onClose={close} />}
    </Page>
  );
}

export default Plan;
