import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../../shared/options.mjs";
import { Choices, Field, Problem } from "../components/Form";
import Loaded from "../components/Loaded";
import Page from "../components/Page";
import RecordForm from "../components/RecordForm";
import { useSession } from "../context/Session";
import { useData } from "../hooks/useData";
import { useMoney } from "../hooks/useMoney";
import { useRecords } from "../hooks/useRecords";
import { dayTitle } from "../utils/days";
import { localToday } from "../utils/localToday";

const PER_PAGE = 30;
const TYPING_PAUSE = 250;
const CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

const KINDS = [
  { value: "", label: "All" },
  { value: "expense", label: "Money out" },
  { value: "income", label: "Money in" }
];

/** The text, once the person has stopped typing for a moment. */
const useSettled = (text) => {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), TYPING_PAUSE);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
};

/* Records arrive newest first, so the days come out in that order too. */
const byDay = (records) => {
  const days = new Map();
  records.forEach((record) => days.set(record.date, [...(days.get(record.date) || []), record]));
  return [...days];
};

function Activity() {
  const { user } = useSession();
  const money = useMoney();
  const { categorise } = useRecords();
  /* "/activity?category=Food" opens with that category chosen. */
  const [address] = useSearchParams();
  const asked = CATEGORIES.find((name) => name === address.get("category")) || "";
  const [filters, setFilters] = useState({ typed: "", kind: "", category: asked, page: 1 });
  const [editing, setEditing] = useState(null);
  /* Null when not choosing; otherwise the records ticked so far. */
  const [chosen, setChosen] = useState(null);
  const [error, setError] = useState("");
  const search = useSettled(filters.typed);
  const { kind, category, page } = filters;

  const list = useData(
    `/transactions?${new URLSearchParams({ search, kind, category, page, limit: PER_PAGE })}`
  );
  const today = localToday();
  const teen = user.accountType === "teen";

  const filter = (changes) => {
    setFilters((current) => ({ ...current, page: 1, ...changes }));
    if (chosen) setChosen([]);
  };

  const toggle = (record) =>
    setChosen((current) =>
      current.some(({ id }) => id === record.id)
        ? current.filter(({ id }) => id !== record.id)
        : [...current, record]
    );

  const move = async (event) => {
    const to = event.target.value;
    setError("");
    try {
      await categorise(chosen, to);
      setChosen(null);
    } catch (problem) {
      setError(problem.message);
    }
  };

  const amountOf = (record) => (
    <span className={record.kind === "income" ? "amount in" : "amount"}>
      {record.kind === "income" && "+ "}
      {money(record.amount)}
    </span>
  );

  const details = (record) => (
    <>
      <span className="record-name">
        {record.title}
        <small>
          {record.category}, {record.paymentMethod}
          {record.note && `. ${record.note}`}
        </small>
      </span>
      {amountOf(record)}
    </>
  );

  return (
    <Page title="Activity" layout="activity">
      <div className="filters">
        <Field
          label="Search"
          type="search"
          required={false}
          placeholder={teen ? "samosa" : "swiggy"}
          value={filters.typed}
          onChange={(event) => filter({ typed: event.target.value })}
        />
        <Field
          label="Category"
          options={[{ value: "", label: "Every category" }, ...CATEGORIES]}
          value={category}
          onChange={(event) => filter({ category: event.target.value })}
        />
        <Choices label="Show" options={KINDS} value={kind} onChange={(value) => filter({ kind: value })} />
      </div>

      <Loaded state={list}>
        {(data) =>
          data.count === 0 ? (
            <div className="empty">
              <p>
                {search || kind || category
                  ? "Nothing matches. Try another word or category."
                  : "Nothing here yet. Tap Add and type what you last bought, like 60 samosa."}
              </p>
            </div>
          ) : (
            <>
              <div className="row list-head">
                <p>
                  {data.count} {data.count === 1 ? "record" : "records"}
                  {data.totals.amount > 0 && `, ${money(data.totals.amount)} out`}
                  {data.totals.received > 0 && `, ${money(data.totals.received)} in`}
                </p>
                <button className="link" onClick={() => setChosen(chosen ? null : [])}>
                  {chosen ? "Cancel" : "Change many"}
                </button>
              </div>

              {chosen && (
                <div className="bulk">
                  <Field
                    label={chosen.length ? `Move ${chosen.length} chosen to` : "Tick the records to move"}
                    options={[{ value: "", label: "Choose a category" }, ...CATEGORIES]}
                    disabled={!chosen.length}
                    value=""
                    onChange={move}
                  />
                  <button
                    className="link"
                    onClick={() =>
                      setChosen(chosen.length === data.transactions.length ? [] : data.transactions)
                    }
                  >
                    {chosen.length === data.transactions.length ? "Clear" : "Tick all on this page"}
                  </button>
                  <Problem>{error}</Problem>
                </div>
              )}

              {byDay(data.transactions).map(([day, records]) => (
                <section key={day} className="day">
                  <h2>{dayTitle(day, today)}</h2>
                  <ul className="table">
                    {records.map((record) => (
                      <li key={record.id}>
                        {chosen ? (
                          <label className="record">
                            <input
                              type="checkbox"
                              checked={chosen.some(({ id }) => id === record.id)}
                              onChange={() => toggle(record)}
                            />
                            {details(record)}
                          </label>
                        ) : (
                          <button className="record" onClick={() => setEditing(record)}>
                            {details(record)}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              {data.pages > 1 && (
                <nav className="row pager" aria-label="Pages">
                  <button className="quiet" disabled={data.page === 1} onClick={() => filter({ page: data.page - 1 })}>
                    Newer
                  </button>
                  <span>
                    Page {data.page} of {data.pages}
                  </span>
                  <button
                    className="quiet"
                    disabled={data.page === data.pages}
                    onClick={() => filter({ page: data.page + 1 })}
                  >
                    Older
                  </button>
                </nav>
              )}
            </>
          )
        }
      </Loaded>
      {editing && <RecordForm record={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}

export default Activity;
