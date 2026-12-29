import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthPage from "../components/AuthPage";
import { Field } from "../components/Form";
import PasswordField from "../components/PasswordField";
import RecoveryCode from "../components/RecoveryCode";
import { useSession } from "../context/Session";
import { useForm } from "../hooks/useForm";

function Recover() {
  const navigate = useNavigate();
  const { recover } = useSession();
  const [code, setCode] = useState("");
  const form = useForm({ email: "", recoveryCode: "", newPassword: "" }, async (values) =>
    setCode((await recover(values)).recoveryCode)
  );

  if (code) {
    return (
      <AuthPage title="Password changed" intro="Your old recovery code no longer works. Here is your new one.">
        <RecoveryCode code={code} onDone={() => navigate("/", { replace: true })} />
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Set a new password"
      intro="Use the recovery code you were given when you made your account."
      error={form.error}
    >
      <form onSubmit={form.submit}>
        <Field label="Email address" type="email" autoComplete="email" {...form.field("email")} />
        <Field
          label="Recovery code"
          autoComplete="off"
          placeholder="ABCDE-FGHJK-MNPQR-STUVW"
          {...form.field("recoveryCode")}
        />
        <PasswordField label="New password" {...form.field("newPassword")} />
        <button className="main-button" disabled={form.saving}>
          Set new password
        </button>
      </form>
      <p>
        Remembered it? <Link to="/login">Log in</Link>
      </p>
    </AuthPage>
  );
}

export default Recover;
