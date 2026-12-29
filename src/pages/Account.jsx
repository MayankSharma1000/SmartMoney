import { useState } from "react";

import { CURRENCIES, EMPLOYMENT_TYPES } from "../../shared/options.mjs";
import { api } from "../api";
import { AmountField, Choices, Field, Problem } from "../components/Form";
import Page from "../components/Page";
import PasswordField from "../components/PasswordField";
import RecoveryCode from "../components/RecoveryCode";
import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { refresh } from "../hooks/useData";
import { useForm } from "../hooks/useForm";
import { useWide } from "../hooks/useWide";
import { downloadReport } from "../utils/downloadReport";
import { chooseTheme, chosenTheme } from "../utils/theme";

/* A full reload, so nothing about this person stays in the page's memory. */
const startAgain = () => window.location.assign("/");

/* Closed on a phone to save scrolling; a computer has room to show them. */
function Section({ title, closed, children }) {
  const wide = useWide();
  return (
    <details open={wide && !closed}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}

function Details() {
  const { user, update } = useSession();
  const notify = useNotice();
  const teen = user.accountType === "teen";

  const form = useForm(
    {
      name: user.name,
      email: user.email,
      currency: user.currency,
      monthlyIncome: user.monthlyIncome ?? "",
      employmentType: user.employmentType ?? "Other"
    },
    async ({ email, monthlyIncome, ...values }) => {
      const changes = {
        ...values,
        ...(!user.isDemo && { email }),
        ...(monthlyIncome !== "" && { monthlyIncome })
      };
      update((await api.patch("/auth/profile", changes)).user);
      await refresh();
      notify("Saved.");
    }
  );

  return (
    <form onSubmit={form.submit}>
      <Field label="Name" autoComplete="name" minLength={2} maxLength={60} {...form.field("name")} />
      {!user.isDemo && <Field label="Email address" type="email" autoComplete="email" {...form.field("email")} />}
      {!teen && (
        <>
          <AmountField
            label="Usual monthly income"
            hint="Used for Safe to spend until this month’s salary is recorded."
            required={false}
            {...form.field("monthlyIncome")}
          />
          <Field label="Your work" options={EMPLOYMENT_TYPES} {...form.field("employmentType")} />
        </>
      )}
      <Field
        label="Currency"
        hint="Changes the sign only. Amounts are not converted."
        options={CURRENCIES}
        {...form.field("currency")}
      />
      <Problem>{form.error}</Problem>
      <button className="main-button" disabled={form.saving}>
        Save
      </button>
    </form>
  );
}

function Reports() {
  const { user } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const download = (format) => async () => {
    setBusy(true);
    setError("");
    try {
      await downloadReport(format, user.currency);
    } catch (problem) {
      setError(`The report could not be made. ${problem.message}`);
    }
    setBusy(false);
  };

  return (
    <>
      <p>Every record and a summary of this month, to keep or share.</p>
      <div className="pair">
        <button className="quiet" disabled={busy} onClick={download("pdf")}>
          PDF
        </button>
        <button className="quiet" disabled={busy} onClick={download("excel")}>
          Excel
        </button>
      </div>
      <Problem>{error}</Problem>
    </>
  );
}

function Password() {
  const notify = useNotice();
  const start = { currentPassword: "", newPassword: "" };
  const form = useForm(start, async (values) => {
    await api.patch("/auth/password", values);
    form.set(start);
    notify("Password changed. Other devices are logged out.");
  });

  return (
    <form onSubmit={form.submit}>
      <Field
        label="Current password"
        type="password"
        autoComplete="current-password"
        {...form.field("currentPassword")}
      />
      <PasswordField label="New password" {...form.field("newPassword")} />
      <Problem>{form.error}</Problem>
      <button className="main-button" disabled={form.saving}>
        Change password
      </button>
    </form>
  );
}

function NewRecoveryCode() {
  const { user, update } = useSession();
  const [code, setCode] = useState("");
  const form = useForm({ password: "" }, async (values) => {
    setCode((await api.post("/auth/recovery-code", values)).recoveryCode);
    form.set({ password: "" });
    update({ ...user, hasRecoveryCode: true });
  });

  if (code) return <RecoveryCode code={code} doneText="Done" onDone={() => setCode("")} />;

  return (
    <form onSubmit={form.submit}>
      <p>
        {user.hasRecoveryCode
          ? "Lost your recovery code? Make a new one. The old one will stop working."
          : "You do not have a recovery code yet. Without one, a forgotten password cannot be reset."}
      </p>
      <Field label="Your password" type="password" autoComplete="current-password" {...form.field("password")} />
      <Problem>{form.error}</Problem>
      <button className="main-button" disabled={form.saving}>
        Make a new code
      </button>
    </form>
  );
}

function Feedback() {
  const notify = useNotice();
  const form = useForm({ message: "" }, async (values) => {
    await api.post("/feedback", values);
    form.set({ message: "" });
    notify("Thank you. We got your message.");
  });

  return (
    <form onSubmit={form.submit}>
      <div className="field">
        <label htmlFor="feedback">What is confusing, broken or missing?</label>
        <textarea id="feedback" rows="4" minLength={5} maxLength={1000} required {...form.field("message")} />
      </div>
      <Problem>{form.error}</Problem>
      <button className="main-button" disabled={form.saving}>
        Send
      </button>
    </form>
  );
}

function DeleteAccount() {
  const form = useForm({ confirmation: "", password: "" }, async (values) => {
    await api.delete("/auth/account", values);
    startAgain();
  });

  return (
    <form onSubmit={form.submit}>
      <p>This deletes your account and every record in it. It cannot be undone, so download a report first.</p>
      <Field label="Type DELETE" autoComplete="off" pattern="DELETE" {...form.field("confirmation")} />
      <Field label="Your password" type="password" autoComplete="current-password" {...form.field("password")} />
      <Problem>{form.error}</Problem>
      <button className="danger" disabled={form.saving}>
        Delete my account
      </button>
    </form>
  );
}

function Account() {
  const { user } = useSession();
  const notify = useNotice();
  const [theme, setTheme] = useState(chosenTheme);

  const leave = async () => {
    try {
      await api.post("/auth/logout");
      startAgain();
    } catch (error) {
      notify(error.message);
    }
  };

  return (
    <Page title="Your account" addButton={false} layout="account">
      <section>
        <h2>Colours</h2>
        <Choices
          label="Colours"
          options={[
            { value: "auto", label: "Same as device" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" }
          ]}
          value={theme}
          onChange={(next) => {
            setTheme(next);
            chooseTheme(next);
          }}
        />
      </section>
      <div className="details">
        <Section title="Your details">
          <Details />
        </Section>
        <Section title="Download a report">
          <Reports />
        </Section>
        {!user.isDemo && (
          <>
            <Section title="Password">
              <Password />
            </Section>
            <Section title="Recovery code">
              <NewRecoveryCode />
            </Section>
          </>
        )}
        <Section title="Tell us what to fix">
          <Feedback />
        </Section>
        {!user.isDemo && (
          <Section title="Delete account" closed>
            <DeleteAccount />
          </Section>
        )}
      </div>
      <button className="quiet" onClick={leave}>
        {user.isDemo ? "Leave the demo" : "Log out"}
      </button>
    </Page>
  );
}

export default Account;
