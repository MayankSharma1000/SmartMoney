import { Field } from "./Form";

/** A new password, with the rules the server checks. */
function PasswordField(props) {
  return (
    <Field
      label="Password"
      type="password"
      autoComplete="new-password"
      hint="At least 8 characters, with a capital letter, a small letter and a number."
      minLength={8}
      pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}"
      title="At least 8 characters, with a capital letter, a small letter and a number"
      {...props}
    />
  );
}

export default PasswordField;
