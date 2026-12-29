import { useState } from "react";
import { FaArrowRight, FaBirthdayCake, FaEnvelope, FaLock, FaUser } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";

import * as schemas from "../../shared/schemas.mjs";
import AuthField from "../components/Auth/AuthField.jsx";
import AuthLayout from "../components/Auth/AuthLayout.jsx";
import RecoveryCode from "../components/Auth/RecoveryCode.jsx";
import Button from "../components/ui/Button/Button";
import { errorMessage } from "../config/http";
import { useAuth } from "../context/AuthContext.jsx";
import { ageProblem } from "../utils/ageProblem";
import { localToday } from "../utils/localToday";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({ name: "", dateOfBirth: "", email: "", password: "" });
  const [recoveryCode, setRecoveryCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = ({ target }) => setForm({ ...form, [target.name]: target.value });

  const submit = async (event) => {
    event.preventDefault();

    const problem =
      ageProblem(form.dateOfBirth) || schemas.check(schemas.register, form).message || "";
    setError(problem);
    if (problem) return;

    setLoading(true);
    try {
      setRecoveryCode((await register(form)).recoveryCode);
    } catch (err) {
      setError(errorMessage(err, "We could not create your account. Check your connection and try again."));
    } finally {
      setLoading(false);
    }
  };

  if (recoveryCode) {
    return (
      <AuthLayout title="Save your recovery code">
        <RecoveryCode code={recoveryCode} onDone={() => navigate("/onboarding", { replace: true })} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your account" intro="It takes about a minute." error={error}>
      <form onSubmit={submit}>
        <AuthField
          label="Your name"
          icon={<FaUser />}
          type="text"
          name="name"
          autoComplete="name"
          value={form.name}
          onChange={change}
        />
        <AuthField
          label="Date of birth"
          hint="We use this only to show the version for your age."
          icon={<FaBirthdayCake />}
          type="date"
          name="dateOfBirth"
          autoComplete="bday"
          max={localToday()}
          value={form.dateOfBirth}
          onChange={change}
        />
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
          label="Password"
          hint="At least 8 characters, with a capital letter, a small letter and a number."
          icon={<FaLock />}
          type="password"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={change}
        />
        <Button type="submit" loading={loading} icon={<FaArrowRight />}>
          Create account
        </Button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

export default Register;
