import { useState } from "react";
import { Link } from "react-router-dom";

import { useMoney, useSignedMoney } from "../hooks/useMoney";
import { dayMonth, dayTitle, monthYear, periodName } from "../utils/days";
import { localToday } from "../utils/localToday";
import RecordForm from "./RecordForm";

const NEEDS = {
  history: ["I need at least two full months of records before I can look ahead."],
  income: ["Tell me your monthly income first.", "/account", "Add it in your account"],
  budget: ["You have not set a budget for this month.", "/plan", "Set one in Plan"],
  plan: ["That goal has no regular amount yet.", "/plan", "Choose one in Plan"]
};

const VERDICTS = {
  yes: ({ range }, money) => `Yes, it fits. Even if you spend as much as in your costliest recent month, you would have ${money(range.low)} before buying it.`,
  close: () => "It would be close. It fits only if you spend less than in your costliest recent month.",
  no: () => "Not by then, if you spend as usual."
};

/** Said when there is no sure answer. Guessing would be worse. */
export function DontKnow({ answer, onAsk, asked }) {
  const [text, to, link] = NEEDS[answer.reason] ?? [];
  const { suggestion, words } = answer;

  return (
    <section className="answer">
      <h2>{text ? "I cannot say yet" : "I don’t know that one"}</h2>
      <p>
        {text ||
          (words?.length
            ? `I could not match “${words.join(" ")}” to your records. I would rather say so than guess.`
            : "I only answer when I am sure what you mean. Try asking it another way.")}
      </p>
      {suggestion && (
        <p>
          Did you mean{" "}
          <button className="link" onClick={() => onAsk(asked.replace(new RegExp(words[0], "i"), suggestion))}>
            {suggestion}
          </button>
          ?
        </p>
      )}
      {to && <Link to={to}>{link}</Link>}
    </section>
  );
}

const lineName = ({ label, month, period, date }) =>
  [label, (month && monthYear(month)) || (period && periodName(period)) || (date && dayMonth(date))].filter(Boolean).join(", ");

/** "Less in March 2027 than in February 2027." */
const compared = ([one, two]) => {
  const [a, b] = [one, two].map((line) => line.amount ?? line.count);
  if (a === b) return "Both are the same.";
  const [more, less] = a > b ? [one, two] : [two, one];
  return `${lineName(more)} is higher than ${lineName(less)}.`;
};

/** The figure, the sum behind it, and the records it came from. */
export function Answer({ answer }) {
  const money = useMoney();
  const signed = useSignedMoney();
  const [editing, setEditing] = useState(null);
  const today = localToday();
  const { title, figure, unit, lines = [], records = [], count, period, names, verdict, range, until, basedOn } = answer;

  const shown = {
    money: () => signed(figure),
    count: () => figure.toLocaleString("en-IN"),
    date: () => `${dayMonth(figure, true)} ${figure.slice(0, 4)}`,
    month: () => monthYear(figure),
    text: () => figure
  }[unit]();
  const isComparison = title.endsWith("the difference");

  return (
    <>
      <section className="answer">
        <h2>{title}</h2>
        <p className="figure">{shown}</p>
        {verdict && <p className={`verdict ${verdict}`}>{VERDICTS[verdict](answer, signed)}</p>}
        {period && <p>{periodName(period)}</p>}
        {!period && until && <p>On {dayMonth(until, true)} {until.slice(0, 4)}</p>}
        {isComparison && <p>{compared(lines)}</p>}
        {answer.unfinished && <p>One of these is not over yet, so it can still grow.</p>}
        {lines.length > 0 && (
          <dl className="sum">
            {lines.map((line, i) => (
              <div key={i}>
                <dt>{lineName(line)}</dt>
                <dd>{line.amount === undefined ? line.count.toLocaleString("en-IN") : signed(line.amount)}</dd>
              </div>
            ))}
          </dl>
        )}
        {range && !verdict && (
          <p>
            It could be anywhere from <b>{signed(range.low)}</b> to <b>{signed(range.high)}</b>.
          </p>
        )}
        {basedOn && (
          <p>
            Everyday spending is the average of {basedOn.map(monthYear).join(", ")}, without your bills. This is a sum
            from your records, not a promise.
          </p>
        )}
        {verdict && verdict !== "yes" && <Link to="/plan?new=goal">Save up for it with a goal</Link>}
        {names && <p>This counts: {names.join(", ")}.</p>}
      </section>
      {records.length > 0 && (
        <section>
          <h2>{count > records.length ? `${records.length} of ${count} records` : count === 1 ? "1 record" : `${count} records`}</h2>
          <ul className="list table">
            {records.map((record) => (
              <li key={record.id}>
                <button className="record" onClick={() => setEditing(record)}>
                  <span className="record-name">
                    {record.title}
                    <small>
                      {dayTitle(record.date, today)}, {record.category}
                    </small>
                  </span>
                  <span className={record.kind === "income" ? "amount in" : "amount"}>{money(record.amount)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {editing && <RecordForm record={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
