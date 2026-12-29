import { useState } from "react";
import { FaArrowRight, FaEnvelope, FaLock } from "react-icons/fa";
import { Link, Navigate, useNavigate } from "react-router-dom";

import AuthField from "../components/Auth/AuthField.jsx";
import AuthLayout from "../components/Auth/AuthLayout.jsx";
import Button from "../components/ui/Button/Button";
import { errorMessage } from "../config/http";
import { useAuth } from "../context/AuthContext.jsx";

function Login() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated && !loading) return <Navigate to="/dashboard" replace />;

  const change = ({ target }) => setForm({ ...form, [target.name]: target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(form);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "We could not log you in. Check your connection and try again."));
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" intro="Log in to see your money." error={error}>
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
          label="Password"
          icon={<FaLock />}
          type="password"
          name="password"
          autoComplete="current-password"
          value={form.password}
          onChange={change}
        />
        <Button type="submit" loading={loading} icon={<FaArrowRight />}>
          Log in
        </Button>
      </form>

      <p className="auth-switch">
        <Link to="/recover">Forgot your password?</Link>
      </p>
      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export default Login;
