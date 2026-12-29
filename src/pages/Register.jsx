import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import AuthPage from "../components/AuthPage";
import { Field } from "../components/Form";
import PasswordField from "../components/PasswordField";
import RecoveryCode from "../components/RecoveryCode";
import { useSession } from "../context/Session";
import { useForm } from "../hooks/useForm";
import { ageProblem } from "../utils/ageProblem";
import { localToday } from "../utils/localToday";

function Register() {
  const navigate = useNavigate();
  const { user, register } = useSession();
  const [code, setCode] = useState("");

  const form = useForm({ name: "", dateOfBirth: "", email: "", password: "" }, async (values) => {
    const problem = ageProblem(values.dateOfBirth);
    if (problem) throw new Error(problem);
    setCode((await register(values)).recoveryCode);
  });

  if (code) {
    return (
      <AuthPage title="Save your recovery code">
        <RecoveryCode code={code} onDone={() => navigate("/setup", { replace: true })} />
      </AuthPage>
    );
  }
  /* Someone trying a demo can sign up from there. */
  if (user && !user.isDemo && !form.saving) return <Navigate to="/" replace />;

  return (
    <AuthPage title="Create your account" intro="It takes about a minute." error={form.error}>
      <form onSubmit={form.submit}>
        <Field label="Your name" autoComplete="name" minLength={2} maxLength={60} {...form.field("name")} />
        <Field
          label="Date of birth"
          hint="We use this only to show the version for your age."
          type="date"
          autoComplete="bday"
          max={localToday()}
          {...form.field("dateOfBirth")}
        />
        <Field label="Email address" type="email" autoComplete="email" {...form.field("email")} />
        <PasswordField {...form.field("password")} />
        <button className="main-button" disabled={form.saving}>
          Create account
        </button>
      </form>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthPage>
  );
}

export default Register;
