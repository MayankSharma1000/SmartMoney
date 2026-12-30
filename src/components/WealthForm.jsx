import { DEBT_TYPES, HOLDING_TYPES } from "../../shared/options.js";
import { api } from "../api";
import { useNotice } from "../context/Notice";
import { refreshSoon } from "../hooks/useData";
import { useForm } from "../hooks/useForm";
import Dialog from "./Dialog";
import { AmountField, DeleteButton, Field, Problem } from "./Form";

/* What you own, and what you owe. */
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
    start: { name: "", type: "Credit card", balance: "", rate: "", payment: "" },
    fields: (form) => (
      <>
        <Field label="Kind" options={DEBT_TYPES} {...form.field("type")} />
        <AmountField label="Left to pay" {...form.field("balance")} />
        <AmountField
          label="Interest, % a year (optional)"
          hint="It is on your statement. If it gives a rate a month, multiply by 12: 3.5% a month is 42."
          required={false}
          {...form.field("rate")}
        />
        <AmountField
          label="Least you must pay each month (optional)"
          hint="Your EMI, or the “minimum due” on a card."
          required={false}
          {...form.field("payment")}
        />
      </>
    ),
    toSend: (values) => values
  }
};

/** Adds something you own or owe, or changes it. */
function WealthForm({ kind, record, onClose }) {
  const { path, title, start, fields, toSend } = KINDS[kind];
  const notify = useNotice();

  const run = async (request, message) => {
    await request();
    await refreshSoon();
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

export default WealthForm;
