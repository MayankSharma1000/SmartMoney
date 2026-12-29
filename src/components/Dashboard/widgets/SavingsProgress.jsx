import Card from "@/components/ui/Card";

import "@/styles/dashboard/financial-widget.css";
import "./SavingsProgress.css";

import { FaPiggyBank } from "react-icons/fa";
import { useMoney } from "../../../hooks/useMoney";

function SavingsProgress({
  currentAmount = 0,
  targetAmount = 0,
}) {
  const saved = Number(currentAmount) || 0;
  const target = Number(targetAmount) || 0;

  const money = useMoney();

  const hasGoal = target > 0;

  const progress = hasGoal
    ? Math.min(
        Math.max(
          Math.round((saved / target) * 100),
          0
        ),
        100
      )
    : 0;

  const remainingAmount = hasGoal
    ? Math.max(target - saved, 0)
    : 0;

  return (
    <Card
      elevated
      className="financial-widget savings-card"
    >
      <div className="widget-header">
        <div className="savings-icon">
          <FaPiggyBank />
        </div>

        <div className="widget-heading">
          <h3 className="widget-title">
            Savings
          </h3>

          <p className="widget-subtitle">
            Progress toward your savings target
          </p>

          {hasGoal && (
            <span className="widget-pill success">
              {progress >= 100
                ? "Goal reached"
                : "In progress"}
            </span>
          )}
        </div>
      </div>

      <div className="widget-value">
        {money(saved)}
      </div>

      {!hasGoal ? (
        <div className="widget-empty-state">
          <p>No savings goal yet</p>

          <span>
            Create a goal to start tracking progress.
          </span>
        </div>
      ) : (
        <>
          <div className="widget-progress-wrapper">
            <div className="widget-progress">
              <div
                className="savings-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="widget-progress-info">
              <span>{progress}% complete</span>

              <span>
                Goal {money(target)}
              </span>
            </div>
          </div>

          <div className="widget-metrics">
            <div className="widget-metric">
              <span className="widget-metric-label">
                Saved
              </span>

              <strong className="widget-metric-value">
                {money(saved)}
              </strong>
            </div>

            <div className="widget-metric">
              <span className="widget-metric-label">
                Remaining
              </span>

              <strong className="widget-metric-value">
                {money(remainingAmount)}
              </strong>
            </div>
          </div>
        </>
      )}

      <div className="widget-footer">
        {hasGoal
          ? `Target ${money(target)}`
          : "Ready when you create your first goal"}
      </div>
    </Card>
  );
}

export default SavingsProgress;
