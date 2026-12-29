import { FACTS, isOld } from "../learn/facts";
import { dayMonth } from "../utils/days";
import { localToday } from "../utils/localToday";

/** Where a rate or rule comes from, when it was checked, and a warning once it is old. */
function Source({ fact }) {
  const { source, url, checked } = FACTS[fact];

  return (
    <small className="source">
      {isOld(FACTS[fact], localToday()) && <b>This may have changed. Check it before you rely on it. </b>}
      <a href={url} target="_blank" rel="noreferrer">
        {source}
        <span className="hidden"> (opens in a new tab)</span>
      </a>
      , checked {dayMonth(checked)} {checked.slice(0, 4)}
    </small>
  );
}

export default Source;
