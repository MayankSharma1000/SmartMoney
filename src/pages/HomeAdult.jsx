import { useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../api";
import Ahead from "../components/Ahead";
import Alerts from "../components/Alerts";
import BigNumber from "../components/BigNumber";
import Dialog from "../components/Dialog";
import { AmountField, Problem } from "../components/Form";
import Jar from "../components/Jar";
import Latest from "../components/Latest";
import Page from "../components/Page";
import QuickAdd from "../components/QuickAdd";
import QuickQuestion from "../components/QuickQuestion";
import { useSession } from "../context/Session";
import { refreshSoon } from "../hooks/useData";
import { useForm } from "../hooks/useForm";
import { useMoney } from "../hooks/useMoney";
import { useWide } from "../hooks/useWide";
import { dayMonth, monthName } from "../utils/days";

/** How "safe to spend" was worked out, one line at a time. */
function SafeSum({ home, onClose }) {
  const money = useMoney();
  const { safe } = home;
  const lines = [
    [safe.salaryRecorded ? "Salary this month" : "Your usual monthly income", safe.salary],
    ["Other money in", safe.otherIncome],
    ["Spent so far", -safe.spent],
    [`Bills still to come, to ${dayMonth(home.monthEnd)}`, -safe.billsToCome],
    ["Kept for your goals", -safe.kept]
  ].filter(([, amount], i) => amount || i === 0);

  return (
    <Dialog title="How we worked it out" onClose={onClose}>
      <dl className="sum">
        {lines.map(([label, amount]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{amount < 0 ? `− ${money(-amount)}` : money(amount)}</dd>
          </div>
        ))}
        <div className="sum-total">
          <dt>Safe to spend</dt>
          <dd>{safe.total < 0 ? `− ${money(-safe.total)}` : money(safe.total)}</dd>
        </div>
      </dl>
      {safe.total > 0 && (
        <p>
          {home.daysLeft === 1
            ? "Today is the last day of the month."
            : `Shared over ${home.daysLeft} days, that is about ${money(safe.perDay)} a day.`}
        </p>
      )}
      <p>
        Wrong number? Change your income in <Link to="/account">your account</Link>, or your bills and
        goals in <Link to="/plan">Plan</Link>.
      </p>
    </Dialog>
  );
}

function AskIncome() {
  const { update } = useSession();
  const form = useForm({ monthlyIncome: "" }, async (values) => {
    update((await api.patch("/auth/profile", values)).user);
    await refreshSoon();
  });

  return (
    <form className="ask-income" onSubmit={form.submit}>
      <h2>How much comes in each month?</h2>
      <p>With that we can show what is safe to spend. A rough number is fine.</p>
      <AmountField label="Monthly income" {...form.field("monthlyIncome")} />
      <Problem>{form.error}</Problem>
      <button className="main-button" disabled={form.saving}>
        Save
      </button>
    </form>
  );
}

function SafeToSpend({ home }) {
  const money = useMoney();
  const [open, setOpen] = useState(false);
  const { safe } = home;
  const over = safe.total < 0;

  const bands = [
    { name: "spent", label: "Spent so far", amount: safe.spent },
    { name: "bills", label: "Bills to come", amount: safe.billsToCome },
    { name: "kept", label: "Savings", amount: safe.kept },
    { name: "safe", label: "Safe to spend", amount: Math.max(0, safe.total) }
  ];

  return (
    <>
      <button className="big" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span>
          <span className="big-label">{over ? "Over by" : "Safe to spend"}</span>
          <BigNumber>{money(Math.abs(safe.total))}</BigNumber>
        </span>
        <span>
          {!over && (
            <>
              about {money(safe.perDay)} <br />a day to {dayMonth(home.monthEnd)}
              <br />
            </>
          )}
          <u>See the sum</u>
        </span>
      </button>
      <div className="holder">
        <Jar
          bands={bands}
          label={`This month’s money: ${bands.map((band) => `${band.label} ${money(band.amount)}`).join(", ")}`}
        />
        {/* Same order as the bands in the jar, top to bottom. */}
        <dl className="legend">
          {bands
            .slice(0, 3)
            .reverse()
            .map((band) => (
              <div key={band.name}>
                <dt>
                  <i className={`band-${band.name}`} />
                  {band.label}
                </dt>
                <dd>{money(band.amount)}</dd>
              </div>
            ))}
        </dl>
      </div>
      <Ahead forecast={home.forecast} />
      {open && <SafeSum home={home} onClose={() => setOpen(false)} />}
    </>
  );
}

function Changes({ changes }) {
  const money = useMoney();
  const most = Math.max(1, ...changes.items.flatMap((item) => [item.now, item.before]));

  return (
    <section>
      <div className="row">
        <h2>What changed</h2>
        {changes.hasHistory && <small>line = same days in {monthName(changes.from)}</small>}
      </div>
      {changes.hasHistory ? (
        <ul className="bars">
          {changes.items.map(({ category, now, before }) => {
            const more = now - before;
            return (
              <li key={category}>
                <div className="row">
                  <Link to={`/activity?category=${category}`}>
                    {category} {money(now)}
                  </Link>
                  <span className={more > 0 ? "up" : "down"}>
                    {more ? `${money(Math.abs(more))} ${more > 0 ? "more" : "less"}` : "the same"}
                  </span>
                </div>
                <div className={more > 0 ? "bar more" : "bar"}>
                  <span style={{ width: `${(now / most) * 100}%` }} />
                  <i style={{ left: `${(before / most) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>After a month here, you will see where you spend more or less than before.</p>
      )}
    </section>
  );
}

function HomeAdult({ title, home }) {
  const money = useMoney();
  const wide = useWide();

  return (
    <Page
      title={title}
      name="Home"
      top={home.hasIncome ? <SafeToSpend home={home} /> : <AskIncome />}
      addButton={false}
      layout="home"
    >
      <QuickAdd />
      <Alerts alerts={home.alerts} />
      <section>
        <h2>Bills coming up</h2>
        {home.bills.length ? (
          <ul className="bill-cards">
            {home.bills.map((bill) => (
              <li key={bill.id + bill.date}>
                <span>{dayMonth(bill.date)}</span>
                <b>{money(bill.amount)}</b>
                <span>{bill.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            None yet. <Link to="/plan?new=bill">Add a bill</Link> and we will set the money aside.
          </p>
        )}
      </section>
      <Changes changes={home.changes} />
      {wide && !home.alerts.length && <Latest />}
      <QuickQuestion who="adult" today={home.today} />
    </Page>
  );
}

export default HomeAdult;
