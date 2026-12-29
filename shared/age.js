export const MINIMUM_AGE = 12;
export const ADULT_AGE = 18;

/** Whole years between two YYYY-MM-DD days. A 29 February birthday counts from 1 March. */
export const ageOn = (dateOfBirth, today) => {
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4));
  return today.slice(5) < dateOfBirth.slice(5) ? years - 1 : years;
};

/** "teen", "adult", or null when the date of birth is not known. */
export const accountTypeOn = (dateOfBirth, today) => {
  if (!dateOfBirth) return null;
  return ageOn(dateOfBirth, today) >= ADULT_AGE ? "adult" : "teen";
};
