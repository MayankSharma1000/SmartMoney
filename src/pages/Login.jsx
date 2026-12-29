import { Link, Navigate } from "react-router-dom";

import AuthPage from "../components/AuthPage";
import { Field } from "../components/Form";
import { useSession } from "../context/Session";
import { useForm } from "../hooks/useForm";

function Login() {
  const { user, login } = useSession();
  const form = useForm({ email: "", password: "" }, login);

  if (user) return <Navigate to="/" replace />;

  return (
    <AuthPage title="Log in" error={form.error}>
      <form onSubmit={form.submit}>
        <Field label="Email address" type="email" autoComplete="email" {...form.field("email")} />
        <Field label="Password" type="password" autoComplete="current-password" {...form.field("password")} />
        <button className="main-button" disabled={form.saving}>
          Log in
        </button>
      </form>
      <p>
        <Link to="/recover">Forgot your password?</Link>
      </p>
      <p>
        New here? <Link to="/register">Create an account</Link> or <Link to="/">try a demo</Link>
      </p>
    </AuthPage>
  );
}

export default Login;
