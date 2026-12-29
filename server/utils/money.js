/** Rounds to two decimals, so stored amounts never carry stray fractions. */
const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

/** Adds one field across records in whole paise/cents, avoiding decimal drift. */
const sumMoney = (records, field) =>
  records.reduce(
    (total, record) => total + Math.round((Number(record[field]) || 0) * 100),
    0
  ) / 100;

module.exports = { roundMoney, sumMoney };
