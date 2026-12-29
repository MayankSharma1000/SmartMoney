/* The database holds whole paise (or cents); the API speaks in rupees (or dollars). */
const toPaise = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100);

const fromPaise = (paise) => (paise === null ? null : paise / 100);

module.exports = { toPaise, fromPaise };
