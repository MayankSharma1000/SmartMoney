import { useId, useState } from "react";

import { useSession } from "../context/Session";
import { useData } from "../hooks/useData";
import { useMoney } from "../hooks/useMoney";
import { useRecords } from "../hooks/useRecords";
import { dayTitle } from "../utils/days";
import { localToday } from "../utils/localToday";
import { readQuickAdd } from "../utils/quickAdd";
import { Problem } from "./Form";
import RecordForm from "./RecordForm";

/** One line to add a purchase: "450 swiggy yesterday upi". Shows what it understood. */
function QuickAdd({ onDone }) {
  const { user } = useSession();
  const money = useMoney();
  const records = useRecords();
  const id = useId();

  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const today = localToday();
  const learned = useData("/transactions/learned").data;
  const { record, hint } = readQuickAdd(typed, today, learned);
  const example = user.accountType === "teen" ? "60 samosa today cash" : "450 swiggy yesterday upi";

  const finish = () => {
    setTyped("");
    onDone?.();
  };

  const add = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (!record) {
      setError(hint || `Type an amount and what it was for, like ${example}`);
      return;
    }

    setSaving(true);
    setError("");
    try {
      await records.add(record);
      finish();
    } catch (problem) {
      setError(problem.message);
    }
    setSaving(false);
  };

  return (
    <div className="quick-add">
      <form onSubmit={add}>
        <label className="hidden" htmlFor={id}>
          Add money you spent or got
        </label>
        <input
          id={id}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={example}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setError("");
          }}
        />
        <button className="main-button" disabled={saving}>
          {saving ? "Adding" : "Add"}
        </button>
      </form>
      <Problem>{error}</Problem>
      {!error && typed && (
        <p className="understood" aria-live="polite">
          {record
            ? [money(record.amount), record.title, record.category, dayTitle(record.date, today), record.paymentMethod].join(" · ")
            : hint}
        </p>
      )}
      {(typed || onDone) && (
        <button type="button" className="link" onClick={() => setEditing(true)}>
          Fill in the details myself
        </button>
      )}
      {editing && (
        <RecordForm
          record={record}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            finish();
          }}
        />
      )}
    </div>
  );
}

export default QuickAdd;
