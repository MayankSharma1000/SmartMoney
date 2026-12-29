import {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, kindOf, PAYMENT_METHODS
} from "../../shared/options.mjs";
import { useForm } from "../hooks/useForm";
import { useRecords } from "../hooks/useRecords";
import { localToday } from "../utils/localToday";
import Dialog from "./Dialog";
import { AmountField, Choices, Field, Problem } from "./Form";

const KINDS = [
  { value: "expense", label: "Money out" },
  { value: "income", label: "Money in" }
];

/** Adds a record, or changes one that has an `id`. */
function RecordForm({ record, onClose, onSaved = onClose }) {
  const records = useRecords();
  const form = useForm(
    { title: "", amount: "", category: "Food", date: localToday(), paymentMethod: "Cash", note: "", ...record },
    async ({ title, amount, category, date, paymentMethod, note }) => {
      const values = { title, amount, category, date, paymentMethod, note };
      await (record?.id ? records.change(record, values) : records.add(values));
      onSaved();
    }
  );
  const kind = kindOf(form.values.category);

  return (
    <Dialog title={record?.id ? "Change this record" : "Add a record"} onClose={onClose}>
      <form onSubmit={form.submit}>
        <Choices
          label="Money in or money out"
          options={KINDS}
          value={kind}
          onChange={(next) => next !== kind && form.set({ category: next === "income" ? "Gift" : "Other" })}
        />
        <AmountField label="Amount" {...form.field("amount")} />
        <Field label={kind === "income" ? "From" : "What for"} minLength={2} maxLength={100} {...form.field("title")} />
        <Field
          label="Category"
          options={kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES}
          {...form.field("category")}
        />
        <div className="pair">
          <Field label="Date" type="date" {...form.field("date")} />
          <Field label="Paid with" options={PAYMENT_METHODS} {...form.field("paymentMethod")} />
        </div>
        <Field label="Note (optional)" required={false} maxLength={500} {...form.field("note")} />
        <Problem>{form.error}</Problem>
        <button className="main-button" disabled={form.saving}>
          Save
        </button>
        {record?.id && (
          <button
            type="button"
            className="quiet"
            onClick={async () => {
              if (await records.remove(record)) onClose();
            }}
          >
            Delete
          </button>
        )}
      </form>
    </Dialog>
  );
}

export default RecordForm;
