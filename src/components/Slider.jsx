import { useId } from "react";

/** A labelled slider that shows its value. */
function Slider({ label, show, value, onChange, ...range }) {
  const id = useId();
  return (
    <div className="slider">
      <label htmlFor={id}>
        <span>{label}</span>
        <span>{show}</span>
      </label>
      <input
        id={id}
        type="range"
        value={value}
        aria-valuetext={show}
        onChange={(event) => onChange(Number(event.target.value))}
        {...range}
      />
    </div>
  );
}

export default Slider;
