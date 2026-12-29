import { useEffect, useId, useState } from "react";

import { api } from "../api";
import { useNotice } from "../context/Notice";
import { refresh } from "../hooks/useData";
import { useMoney } from "../hooks/useMoney";
import { formatDate } from "../utils/formatDate";
import { neededBy, sliderFor, timeToGoal } from "../utils/goalPlan";

const SAVE_AFTER = 600;

/** Slide to choose how much to save, and see when the goal is reached. */
function GoalSlider({ goal, today, next }) {
  const money = useMoney();
  const notify = useNotice();
  const id = useId();
  const remaining = goal.targetAmount - goal.currentAmount;
  const range = sliderFor(remaining, goal.plan);
  const [moved, setMoved] = useState(null);

  /* The slider moves in round steps, but a saved plan is shown exactly. */
  const amount = moved ?? goal.plan ?? range.value;
  const { count, unit, ready } = timeToGoal({ remaining, amount, period: goal.planPeriod, today, next });
  const needed = neededBy({ remaining, targetDate: goal.targetDate, period: goal.planPeriod, today });
  const every = goal.planPeriod === "week" ? "each week" : "each month";

  /* Saved once the slider rests, so sliding does not send a request per step. */
  useEffect(() => {
    if (moved === null) return undefined;
    const timer = setTimeout(async () => {
      try {
        await api.put(`/savings/${goal.id}`, { plan: moved });
        await refresh();
      } catch (error) {
        notify(error.message);
      }
      setMoved(null);
    }, SAVE_AFTER);
    return () => clearTimeout(timer);
  }, [moved, goal.id, notify]);

  return (
    <div className="slider">
      <label htmlFor={id}>
        <span>Save {every}</span>
        <span>{money(amount)}</span>
      </label>
      <input
        id={id}
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={amount}
        aria-valuetext={`${money(amount)} ${every}, ready ${ready}`}
        onChange={(event) => setMoved(Number(event.target.value))}
      />
      <p>
        <b>
          {count} more {unit}.
        </b>{" "}
        {goal.planPeriod === "week" ? `Ready on ${ready}.` : `Ready in ${ready}.`}
        {!goal.plan && moved === null && " Move the slider to set your plan."}
      </p>
      {needed && (
        <p>
          To have it by {formatDate(goal.targetDate)}, save {money(needed)} {every}.
        </p>
      )}
    </div>
  );
}

export default GoalSlider;
