import { useState } from "react";
import { FaBirthdayCake } from "react-icons/fa";

import { errorMessage } from "../../config/http";
import { useAuth } from "../../context/AuthContext.jsx";
import { addDateOfBirth } from "../../services/authService";
import { ageProblem } from "../../utils/ageProblem";
import { localToday } from "../../utils/localToday";
import Button from "../ui/Button/Button";
import AuthField from "./AuthField.jsx";
import AuthLayout from "./AuthLayout.jsx";

/** Asks accounts made before sign-up included a date of birth. */
function BirthdayStep() {
  const { updateUser, logout } = useAuth();
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();

    const problem = ageProblem(dateOfBirth);
    setError(problem);
    if (problem) return;

    setSaving(true);
    try {
      updateUser((await addDateOfBirth(dateOfBirth)).user);
    } catch (err) {
      setError(errorMessage(err, "We could not save that. Please try again."));
      setSaving(false);
    }
  };

  return (
    <AuthLayout
      title="When were you born?"
      intro="We use this only to show the version for your age. It cannot be changed later."
      error={error}
    >
      <form onSubmit={save}>
        <AuthField
          label="Date of birth"
          icon={<FaBirthdayCake />}
          type="date"
          autoComplete="bday"
          max={localToday()}
          value={dateOfBirth}
          onChange={(event) => setDateOfBirth(event.target.value)}
        />
        <Button type="submit" loading={saving}>
          Continue
        </Button>
      </form>
      <p className="auth-switch">
        <button type="button" className="auth-link" onClick={() => logout().catch(() => setError("We could not log you out. Please try again."))}>
          Log out
        </button>
      </p>
    </AuthLayout>
  );
}

export default BirthdayStep;
