import { accountTypeOn, ageOn, MINIMUM_AGE } from "../../shared/age.mjs";
import { localToday } from "./localToday.js";

/**
 * Why someone with this birthday cannot have an account yet, or "" if they can.
 * Checked before anything is sent, so a child's details never leave the device.
 */
export const ageProblem = (dateOfBirth, today = localToday()) => {
  if (!dateOfBirth || dateOfBirth > today) return "Please enter your date of birth";

  if (ageOn(dateOfBirth, today) < MINIMUM_AGE) {
    return `You need to be ${MINIMUM_AGE} or older to use SmartMoney.`;
  }
  if (accountTypeOn(dateOfBirth, today) === "teen") {
    return "Accounts for ages 12 to 17 need a parent's approval, and that step is not ready yet. Nothing you typed was sent or saved.";
  }
  return "";
};
