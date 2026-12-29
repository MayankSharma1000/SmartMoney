import { useNavigate } from "react-router-dom";

import { CURRENCIES, EMPLOYMENT_TYPES } from "../../shared/options.mjs";
import { api } from "../api";
import AuthPage from "../components/AuthPage";
import { AmountField, Field } from "../components/Form";
import { useSession } from "../context/Session";
import { useForm } from "../hooks/useForm";
import { localToday } from "../utils/localToday";

/** The few questions the first screen needs answered. */
function Setup() {
  const navigate = useNavigate();
  const { user, update } = useSession();
  const teen = user.accountType === "teen";

  const form = useForm(
    { amount: "", currency: "INR", employmentType: teen ? "Student" : "Salaried" },
    async ({ amount, currency, employmentType }) => {
      const answers = { currency, employmentType, monthlyIncome: teen ? 0 : amount };
      const { user: updated } = await api.patch("/auth/onboarding", answers);

      if (teen && Number(amount) > 0) {
        await api.post("/transactions", {
          title: "Money I had", category: "Money I had", amount, date: localToday()
        });
      }
      update(updated);
      navigate("/", { replace: true });
    }
  );

  return (
    <AuthPage
      title={`Welcome, ${user.name}`}
      intro={teen ? "One question to get your piggy bank going." : "Three answers and your first screen is ready."}
      error={form.error}
    >
      <form onSubmit={form.submit}>
        <AmountField
          label={teen ? "How much money do you have now?" : "How much comes in each month?"}
          hint={teen ? "Count your cash and what is in your account." : "After tax. A rough number is fine, and you can change it later."}
          {...form.field("amount")}
        />
        <Field label="Currency" options={CURRENCIES} {...form.field("currency")} />
        {!teen && <Field label="Your work" options={EMPLOYMENT_TYPES} {...form.field("employmentType")} />}
        <button className="main-button" disabled={form.saving}>
          Show my money
        </button>
      </form>
    </AuthPage>
  );
}

export default Setup;
