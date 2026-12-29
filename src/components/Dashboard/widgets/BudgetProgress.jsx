import Card from "@/components/ui/Card";
import "@/styles/dashboard/financial-widget.css";
import "./BudgetProgress.css";

import {
  FaCalendarDays,
  FaMoneyBillWave,
} from "react-icons/fa6";
import { useMoney } from "../../../hooks/useMoney";

function BudgetProgress({
  monthlyBudget = 0,
  spent = 0,
  remaining = 0,
  overspent = 0,
  percentageUsed = 0,
}) {
  const budget = Number(monthlyBudget) || 0;
  const spentAmount = Number(spent) || 0;
  const remainingAmount = Number(remaining) || 0;

  const percentage = Math.max(Number(percentageUsed) || 0, 0);

  /* The bar stops at full; the number does not. */
  const barWidth = Math.min(percentage, 100);

  const today = new Date();

  const daysInMonth = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0
  ).getDate();

  const remainingDays = Math.max(
    daysInMonth - today.getDate() + 1,
    1
  );

  const dailyBudget = Math.max(
    Math.floor(remainingAmount / remainingDays),
    0
  );

  const money = useMoney();

  const status =
    overspent > 0
      ? "Over budget"
      : percentage >= 90
      ? "Critical"
      : percentage >= 70
        ? "Watch"
        : "Healthy";

  const statusClass =
    percentage >= 90
      ? "danger"
      : percentage >= 70
        ? "warning"
        : "success";

  return (
    <Card
      elevated
      className="financial-widget budget-card"
    >
      <div className="widget-header">
        <div className="budget-icon">
          <FaMoneyBillWave />
        </div>

        <div className="widget-heading">
          <h3 className="widget-title">
            Monthly Budget
          </h3>

          <p className="widget-subtitle">
            Spending limit for this month
          </p>

          <span className={`widget-pill ${statusClass}`}>
            {status}
          </span>
        </div>
      </div>

      <div className="widget-value">
        {money(budget)}
      </div>

      <div className="widget-progress-wrapper">
        <div className="widget-progress">
          <div
            className="budget-progress-fill"
            style={{ width: `${barWidth}%` }}
          />
        </div>

        <div className="widget-progress-info">
          <span>{percentage}% used</span>
          <span>
            {overspent > 0
              ? `${money(overspent)} over`
              : `${money(remainingAmount)} left`}
          </span>
        </div>
      </div>

      <div className="widget-metrics">
        <div className="widget-metric">
          <span className="widget-metric-label">
            Spent
          </span>

          <strong className="widget-metric-value">
            {money(spentAmount)}
          </strong>
        </div>

        <div className="widget-metric">
          <span className="widget-metric-label">
            Left per day
          </span>

          <strong className="widget-metric-value">
            {money(dailyBudget)}
          </strong>
        </div>
      </div>

      <div className="widget-footer">
        <FaCalendarDays />
        <span>
          Resets in {remainingDays} days
        </span>
      </div>
    </Card>
  );
}

export default BudgetProgress;
