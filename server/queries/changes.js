/**
 * Builds "column = $n" for the fields present in `changes`.
 * Column names come only from `columns`, never from the request.
 */
const changes = (columns, values, firstParam) => {
  const fields = Object.keys(columns).filter((field) => values[field] !== undefined);

  return {
    sql: fields.map((field, i) => `${columns[field]} = $${firstParam + i}`).join(", "),
    params: fields.map((field) => values[field])
  };
};

module.exports = changes;
