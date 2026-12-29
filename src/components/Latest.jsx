import { useState } from "react";
import { Link } from "react-router-dom";

import { useData } from "../hooks/useData";
import { useMoney } from "../hooks/useMoney";
import { dayTitle } from "../utils/days";
import { localToday } from "../utils/localToday";
import Loaded from "./Loaded";
import RecordForm from "./RecordForm";

/** The newest records: five, or ten on a tall screen. Only computers have room for it on Home. */
function Latest() {
  const money = useMoney();
  const state = useData("/transactions?page=1&limit=10");
  const [editing, setEditing] = useState(null);
  const today = localToday();

  return (
    <section className="latest">
      <div className="row">
        <h2>Latest</h2>
        <Link to="/activity">See all</Link>
      </div>
      <Loaded state={state}>
        {({ transactions }) =>
          transactions.length ? (
            <ul className="list table">
              {transactions.map((record) => (
                <li key={record.id}>
                  <button className="record" onClick={() => setEditing(record)}>
                    <span className="record-name">
                      {record.title}
                      <small>
                        {dayTitle(record.date, today)}, {record.category}
                      </small>
                    </span>
                    <span className={record.kind === "income" ? "amount in" : "amount"}>
                      {record.kind === "income" && "+ "}
                      {money(record.amount)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>What you add shows up here.</p>
          )
        }
      </Loaded>
      {editing && <RecordForm record={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

export default Latest;
