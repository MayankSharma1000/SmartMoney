import { api } from "../api";
import AuthPage from "../components/AuthPage";
import { Field } from "../components/Form";
import { useNotice } from "../context/Notice";
import { useSession } from "../context/Session";
import { useForm } from "../hooks/useForm";
import { ageProblem } from "../utils/ageProblem";
import { localToday } from "../utils/localToday";

/** Asks accounts made before sign-up included a date of birth. */
function BirthdayStep() {
  const { update } = useSession();
  const notify = useNotice();
  const form = useForm({ dateOfBirth: "" }, async (values) => {
    const problem = ageProblem(values.dateOfBirth);
    if (problem) throw new Error(problem);
    update((await api.patch("/auth/date-of-birth", values)).user);
  });

  const leave = async () => {
    try {
      await api.post("/auth/logout");
      update(null);
    } catch (error) {
      notify(error.message);
    }
  };

  return (
    <AuthPage
      title="When were you born?"
      intro="We use this only to show the version for your age. It cannot be changed later."
      error={form.error}
    >
      <form onSubmit={form.submit}>
        <Field
          label="Date of birth"
          type="date"
          autoComplete="bday"
          max={localToday()}
          {...form.field("dateOfBirth")}
        />
        <button className="main-button" disabled={form.saving}>
          Continue
        </button>
      </form>
      <button className="quiet" onClick={leave}>
        Log out
      </button>
    </AuthPage>
  );
}

export default BirthdayStep;
