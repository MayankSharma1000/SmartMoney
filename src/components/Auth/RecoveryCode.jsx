import { useState } from "react";
import { FaCheck, FaCopy } from "react-icons/fa";

import Button from "../ui/Button/Button";

/** Shows a new recovery code. It cannot be shown again, so leaving needs a tick. */
function RecoveryCode({ code, doneText = "Continue", onDone }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      /* The code is on screen and can be selected by hand. */
    }
  };

  return (
    <div className="recovery-code">
      <p>
        If you ever forget your password, this code is the only way back in.
        Write it down and keep it somewhere safe. We cannot show it again.
      </p>

      <output>{code}</output>

      <Button variant="ghost" icon={copied ? <FaCheck /> : <FaCopy />} onClick={copy}>
        {copied ? "Copied" : "Copy code"}
      </Button>

      <label className="recovery-code-check">
        <input
          type="checkbox"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
        />
        I have saved my recovery code
      </label>

      <Button disabled={!saved} onClick={onDone}>
        {doneText}
      </Button>
    </div>
  );
}

export default RecoveryCode;
