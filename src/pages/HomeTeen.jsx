import { Link } from "react-router-dom";

import Ahead from "../components/Ahead";
import Alerts from "../components/Alerts";
import BigNumber from "../components/BigNumber";
import GoalSlider from "../components/GoalSlider";
import Latest from "../components/Latest";
import Page from "../components/Page";
import PiggyBank from "../components/PiggyBank";
import QuickAdd from "../components/QuickAdd";
import QuickQuestion from "../components/QuickQuestion";
import { useMoney } from "../hooks/useMoney";
import { useWide } from "../hooks/useWide";
import { dayMonth, weekday } from "../utils/days";

function HomeTeen({ title, home }) {
  const money = useMoney();
  const wide = useWide();
  const { have, canSpend, nextMoney, today, goals: [goal] } = home;
  const percent = goal ? (goal.currentAmount / goal.targetAmount) * 100 : 0;

  const until = nextMoney
    ? `until ${weekday(nextMoney.date)}, when you get ${money(nextMoney.amount)}`
    : `until ${dayMonth(home.until, true)}`;

  const top = (
    <>
      <div className="big">
        <div>
          <h2>You can spend</h2>
          <BigNumber>{money(Math.max(0, canSpend))}</BigNumber>
        </div>
        <span>{until}</span>
      </div>
      {canSpend < 0 && (
        <p className="over">
          Your goals and bills need {money(-canSpend)} more than you have. Take a little out of a goal
          in Plan, or wait for your next money.
        </p>
      )}
      <div className="holder">
        <PiggyBank
          percent={percent}
          label={goal ? `Piggy bank, ${Math.floor(percent)}% full for ${goal.title}` : "An empty piggy bank"}
        />
        <div className="holder-words">
          {goal ? (
            <>
              <h2>{goal.title}</h2>
              <strong>{money(goal.currentAmount)}</strong>
              <span>of {money(goal.targetAmount)}</span>
            </>
          ) : (
            <>
              <h2>What are you saving for?</h2>
              <Link to="/plan?new=goal" className="main-button">
                Set a goal
              </Link>
            </>
          )}
          <p>You have {money(have)} in all.</p>
        </div>
      </div>
      <Ahead forecast={home.forecast} />
    </>
  );

  return (
    <Page title={title} name="Home" top={top} addButton={false} layout="home">
      <QuickAdd />
      <Alerts alerts={home.alerts} />
      {goal && <GoalSlider goal={goal} today={today} next={nextMoney?.date} />}
      <QuickQuestion who="teen" today={today} />
      {wide && !home.alerts.length && <Latest />}
    </Page>
  );
}

export default HomeTeen;
