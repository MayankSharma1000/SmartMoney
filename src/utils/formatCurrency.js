const currencyLocales = {
  INR: "en-IN",
  USD: "en-US",
  EUR: "en-IE",
  GBP: "en-GB",
  AED: "en-AE",
  SGD: "en-SG",
  CAD: "en-CA",
  AUD: "en-AU",
  JPY: "ja-JP",
};

/** Shows paise or cents only when there are some. */
export function formatCurrency(value = 0, currency = "INR") {
  const code = currencyLocales[currency] ? currency : "INR";
  const amount = Number(value) || 0;

  const digits =
    code === "JPY" || Number.isInteger(amount) ? 0 : 2;

  return new Intl.NumberFormat(currencyLocales[code], {
    style: "currency",
    currency: code,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export default formatCurrency;
