import { useState } from "react";
import { FaArrowRight, FaEnvelope, FaKey, FaLock } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";

import * as schemas from "../../shared/schemas.mjs";
import AuthField from "../components/Auth/AuthField.jsx";
import AuthLayout from "../components/Auth/AuthLayout.jsx";
import RecoveryCode from "../components/Auth/RecoveryCode.jsx";
import Button from "../components/ui/Button/Button";
import { errorMessage } from "../config/http";
import { useAuth } from "../context/AuthContext.jsx";

function Recover() {
  const navigate = useNavigate();
  const { recover } = useAuth();

  const [form, setForm] = useState({ email: "", recoveryCode: "", newPassword: "" });
  const [newCode, setNewCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = ({ target }) => setForm({ ...form, [target.name]: target.value });

  const submit = async (event) => {
    event.preventDefault();

    const problem = schemas.check(schemas.recover, form).message || "";
    setError(problem);
    if (problem) return;

    setLoading(true);
    try {
      setNewCode((await recover(form)).recoveryCode);
    } catch (err) {
      setError(errorMessage(err, "We could not reset your password. Check your connection and try again."));
    } finally {
      setLoading(false);
    }
  };

  if (newCode) {
    return (
      <AuthLayout
        title="Password changed"
        intro="Your old recovery code no longer works. Here is your new one."
      >
        <RecoveryCode code={newCode} onDone={() => navigate("/dashboard", { replace: true })} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Set a new password"
      intro="Use the recovery code you were given when you made your account."
      error={error}
    >
      <form onSubmit={submit}>
        <AuthField
          label="Email address"
          icon={<FaEnvelope />}
          type="email"
          name="email"
          autoComplete="email"
          value={form.email}
          onChange={change}
        />
        <AuthField
          label="Recovery code"
          icon={<FaKey />}
          type="text"
          name="recoveryCode"
          autoComplete="off"
          placeholder="ABCDE-FGHJK-MNPQR-STUVW"
          value={form.recoveryCode}
          onChange={change}
        />
        <AuthField
          label="New password"
          hint="At least 8 characters, with a capital letter, a small letter and a number."
          icon={<FaLock />}
          type="password"
          name="newPassword"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={change}
        />
        <Button type="submit" loading={loading} icon={<FaArrowRight />}>
          Set new password
        </Button>
      </form>

      <p className="auth-switch">
        Remembered it? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

export default Recover;
