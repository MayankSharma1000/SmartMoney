/* The scam checker. A "stop" sign alone is enough to walk away. */
export const SIGNS = [
  { id: "secret", text: "They want a PIN, a password or a code from a text", stop: "No bank, shop or office needs these from you." },
  { id: "receive", text: "I must enter a PIN or scan a code to get money", stop: "A PIN or a scan sends money out. You never need one to get paid." },
  { id: "promise", text: "They promise big or sure gains", stop: "No one can promise that. High gains always come with risk." },
  { id: "first", text: "I must pay first to get a prize, job, loan or refund", stop: "Paying first is one of the oldest tricks." },
  { id: "arrest", text: "They say I will be arrested or cut off", stop: "Fear is the trick. No agency in India arrests people by video call." },
  { id: "screen", text: "They want me to install an app or share my screen", stop: "They can then see your codes and move your money." },
  { id: "rush", text: "They say it must be done right now" },
  { id: "quiet", text: "They told me not to tell anyone" },
  { id: "stranger", text: "I do not know them, or they wrote to me first" },
  { id: "link", text: "They sent a link to click" }
];

/** What a set of ticked signs means: "stop", "careful" or "none". */
export const judge = (ticked) => {
  const signs = SIGNS.filter((sign) => ticked.includes(sign.id));
  if (signs.some((sign) => sign.stop) || signs.length >= 3) return "stop";
  return signs.length ? "careful" : "none";
};
