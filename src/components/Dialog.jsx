import { useEffect, useId, useRef } from "react";

import Icon from "./Icon";

/**
 * The browser's own dialog: it keeps the keyboard inside, and Esc closes it.
 * `typeFirst` starts in the first text box, for forms where nothing is filled in.
 */
function Dialog({ title, typeFirst, onClose, children }) {
  const ref = useRef(null);
  const heading = useId();

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    if (typeFirst) dialog.querySelector("input:not([type=radio])")?.focus();
    return () => {
      dialog.close();
      /* Back to the button that opened it, if it is still there. */
      if (opener?.isConnected) opener.focus();
    };
  }, [typeFirst]);

  const cancel = (event) => {
    event.preventDefault();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      onCancel={cancel}
      onMouseDown={(event) => event.target === ref.current && onClose()}
    >
      <div className="dialog-box">
        <div className="row">
          <h2 id={heading}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export default Dialog;
