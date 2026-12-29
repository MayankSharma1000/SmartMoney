import { useState } from "react";

/**
 * The state behind one form. `save` gets the values; an error it throws is
 * shown, and the form stays open with everything still filled in.
 */
export const useForm = (initial, save) => {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (changes) => setValues((current) => ({ ...current, ...changes }));

  return {
    values,
    set,
    error,
    saving,
    /** Props that tie an input to one value. */
    field: (name) => ({
      name,
      value: values[name] ?? "",
      onChange: (event) => set({ [name]: event.target.value })
    }),
    submit: async (event) => {
      event.preventDefault();
      if (saving) return;
      setError("");
      setSaving(true);
      try {
        await save(values);
      } catch (problem) {
        setError(problem.message);
      }
      setSaving(false);
    }
  };
};
