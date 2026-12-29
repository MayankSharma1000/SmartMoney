import { useState } from "react";

import Dialog from "./Dialog";

const MEANINGS = {
  "Safe to spend":
    "What is left this month after your spending, the bills still to come and the money you keep for goals.",
  "Net worth": "Everything you own, less everything you owe. It can be below zero, and it can grow.",
  Budget: "The most you want to spend in a month. You choose it.",
  Goal: "Something you are saving for, how much it costs and how much you have so far.",
  "What you own": "Money in the bank, investments, gold, property and what you have saved for goals.",
  "What you owe": "Money you still have to pay back, such as a loan or a credit card bill."
};

/** A money word that explains itself when tapped. */
function Term({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="term" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <Dialog title={children} onClose={() => setOpen(false)}>
          <p>{MEANINGS[children]}</p>
        </Dialog>
      )}
    </>
  );
}

export default Term;
