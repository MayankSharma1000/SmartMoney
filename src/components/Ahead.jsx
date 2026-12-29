import { Link } from "react-router-dom";

import { useSignedMoney } from "../hooks/useMoney";
import { dayMonth } from "../utils/days";

/** What should be left at the end of the month, as a range. */
function Ahead({ forecast }) {
  const money = useSignedMoney();
  if (!forecast) return null;

  const { until, low, high } = forecast;
  return (
    <p className="ahead">
      If you spend as usual, you will have{" "}
      <b>{low === high ? money(low) : `${money(low)} to ${money(high)}`}</b> left on {dayMonth(until, true)}.
      <br />
      <Link to="/ask" state={{ question: "How much will I have left at the end of the month?" }}>
        How we worked it out
      </Link>
    </p>
  );
}

export default Ahead;
