import { useId, useState } from "react";

/** A labelled input. Pass `options` for a list of choices. */
export function Field({ label, hint, options, ...input }) {
  const id = useId();
  const described = hint ? { "aria-describedby": `${id}-hint` } : {};

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {options ? (
        <select id={id} {...described} {...input}>
          {options.map((option) => (
            <option key={option.value ?? option} value={option.value ?? option}>
              {option.label ?? option}
            </option>
          ))}
        </select>
      ) : (
        <input id={id} required {...described} {...input} />
      )}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

/** An amount of money. Commas and signs are taken out as they are typed. */
export function AmountField({ onChange, ...input }) {
  return (
    <Field
      type="text"
      inputMode="decimal"
      autoComplete="off"
      {...input}
      onChange={(event) => {
        event.target.value = event.target.value.replace(/[^\d.]/g, "");
        onChange(event);
      }}
    />
  );
}

/** Two or three choices side by side. */
export function Choices({ label, options, value, onChange }) {
  const name = useId();

  return (
    <fieldset className="choices">
      <legend className="hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Problem({ children }) {
  return children ? (
    <p className="problem" role="alert">
      {children}
    </p>
  ) : null;
}

/** Asks once more before deleting something that cannot be brought back. */
export function DeleteButton({ children, onDelete }) {
  const [asking, setAsking] = useState(false);

  return asking ? (
    <button type="button" className="danger" autoFocus onClick={onDelete}>
      Yes, delete it
    </button>
  ) : (
    <button type="button" className="quiet" onClick={() => setAsking(true)}>
      {children}
    </button>
  );
}
