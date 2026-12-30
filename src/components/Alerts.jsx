import { useState } from "react";

import { api } from "../api";
import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { refreshSoon } from "../hooks/useData";
import { useMoney } from "../hooks/useMoney";
import { dayMonth } from "../utils/days";
import RecordForm from "./RecordForm";

const SHOWN = 2;

/* What each kind of alert says, and what "it is fine" means for it. */
const WORDS = {
  double: ({ record }, money, isTeen) => ({
    title: `Paid twice? ${record.title}, ${money(record.amount)}`,
    text: `Two the same around ${dayMonth(record.date)}. Added twice? Delete one. Really paid twice? ${isTeen ? "Ask a parent to help you get it back." : "Ask for it back."}`,
    fine: "Both are right"
  }),
  unusual: ({ record, usual }, money) => ({
    title: `More than usual: ${record.title}, ${money(record.amount)}`,
    text: `You usually pay about ${money(usual)}. Is this one right?`,
    fine: "It is right"
  }),
  rise: ({ record, before }, money) => ({
    title: `${record.title} costs more now`,
    text: `It went from ${money(before)} to ${money(record.amount)} a month. Do you still want it?`,
    fine: "That is fine"
  }),
  regular: ({ record }, money) => ({
    title: `${record.title} takes ${money(record.amount)} every month`,
    text: "It is not in your bills. If you do not use it, cancel it.",
    fine: "Ignore"
  })
};

/** Things worth a second look. Marking one as fine hides it for good. */
function Alerts({ alerts }) {
  const money = useMoney();
  const notify = useNotice();
  const isTeen = useSession().user.accountType === "teen";
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!alerts.length) return null;

  const run = async (change, said, undo) => {
    setBusy(true);
    try {
      await change();
      await refreshSoon();
      notify(said, async () => {
        await undo();
        await refreshSoon();
      });
    } catch (error) {
      notify(error.message);
    }
    setBusy(false);
  };

  const hide = ({ key }) =>
    run(() => api.post("/alerts/dismiss", { key }), "We will not show that again.", () => api.post("/alerts/restore", { key }));

  const addBill = ({ record, nextDueDate }) => {
    let id;
    return run(
      async () => {
        const { title, amount, paymentMethod } = record;
        const { data } = await api.post("/recurring-expenses", {
          title, amount, paymentMethod, category: "Subscription", frequency: "Monthly", nextDueDate
        });
        id = data.id;
      },
      `${record.title} is in your bills now.`,
      () => api.delete(`/recurring-expenses/${id}`)
    );
  };

  return (
    <section className="alerts">
      <div className="row">
        <h2>Worth a look</h2>
        {alerts.length > SHOWN && <small>{alerts.length - SHOWN} more after these</small>}
      </div>
      <ul>
        {alerts.slice(0, SHOWN).map((alert) => {
          const { title, text, fine } = WORDS[alert.kind](alert, money, isTeen);
          return (
            <li key={alert.key}>
              <h3>{title}</h3>
              <p>{text}</p>
              <div className="row">
                {alert.kind === "regular" ? (
                  <button className="link" disabled={busy} onClick={() => addBill(alert)}>
                    Add to bills
                  </button>
                ) : (
                  <button className="link" onClick={() => setEditing(alert.record)}>
                    See the record
                  </button>
                )}
                <button className="link" disabled={busy} onClick={() => hide(alert)}>
                  {fine}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {editing && <RecordForm record={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

export default Alerts;
