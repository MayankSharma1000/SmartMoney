import {
  FaBullseye,
  FaCalendarAlt,
  FaEdit,
  FaTrash
} from "react-icons/fa";
import Button from "../ui/Button/Button";
import { useMoney } from "../../hooks/useMoney";
import { formatDate } from "../../utils/formatDate";

function SavingsGoalCard({
  goal,
  handleDelete,
  handleEdit
}) {
  const money = useMoney();
  const current = Number(goal.currentAmount || 0);
  const target = Number(goal.targetAmount || 0);

  const percentage =
    target > 0
      ? Math.min((current / target) * 100, 100)
      : 0;

  return (
    <div className="goal-card hover-lift fade-up">

      <div className="goal-top">

        <div className="goal-info">

          <div className="goal-icon">

            <FaBullseye />

          </div>

          <div>

            <h3>{goal.title}</h3>

            <span className="goal-category">
              {goal.category}
            </span>

          </div>

        </div>

        <div className="goal-actions">
          <Button
            onClick={() => handleEdit(goal)}
          >
            <FaEdit />
          </Button>

          <Button
            className="delete-goal-btn"
            onClick={() => handleDelete(goal._id)}
          >
            <FaTrash />
          </Button>

        </div>

      </div>

      <div className="goal-progress-wrapper">

        <div className="goal-progress-labels">

          <span>
            Saved
          </span>

          <strong>
            {percentage.toFixed(0)}%
          </strong>

        </div>

        <div className="progress-track">

          <div
            className="progress-fill"
            style={{
              width: `${percentage}%`
            }}
          />

        </div>

      </div>

      <div className="goal-amount-row">

        <div>

          <small>Current</small>

          <h4>
            {money(current)}
          </h4>

        </div>

        <div>

          <small>Target</small>

          <h4>
            {money(target)}
          </h4>

        </div>

      </div>

      <div className="goal-bottom">

        <div className="goal-date">

          <FaCalendarAlt />

          <span>

            {goal.targetDate
              ? formatDate(goal.targetDate)
              : "No Target"}

          </span>

        </div>

      </div>

    </div>
  );
}

export default SavingsGoalCard;
