import { useState } from "react";
import { FaKey } from "react-icons/fa";

import { errorMessage } from "../../config/http";
import { useAuth } from "../../context/AuthContext";
import { createRecoveryCode } from "../../services/authService";
import RecoveryCode from "../Auth/RecoveryCode.jsx";

/** Makes a new recovery code, for someone who lost theirs or never had one. */
function RecoveryCodeSettings() {
  const { user, updateUser } = useAuth();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const create = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      setCode((await createRecoveryCode(password)).recoveryCode);
      setPassword("");
      updateUser({ ...user, hasRecoveryCode: true });
    } catch (err) {
      setError(errorMessage(err, "We could not make a new code. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  if (code) {
    return <RecoveryCode code={code} doneText="Done" onDone={() => setCode("")} />;
  }

  return (
    <form className="settings-form" onSubmit={create}>
      <p>
        {user?.hasRecoveryCode
          ? "Lost your recovery code? Make a new one. The old one will stop working."
          : "You do not have a recovery code yet. Without one, a forgotten password cannot be reset."}
      </p>

      <label>
        <span>
          <FaKey />
          Your password
        </span>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>

      {error && <p role="alert">{error}</p>}

      <button className="settings-secondary-button" type="submit" disabled={saving}>
        {saving ? "Making..." : "Make a new recovery code"}
      </button>
    </form>
  );
}

export default RecoveryCodeSettings;
