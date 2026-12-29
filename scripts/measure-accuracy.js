/*
 * Reports how the ask box and the categories do on the published test set.
 *   npm run accuracy
 */
process.env.NODE_ENV = "test";

const { askAll, categorise } = require("../accuracy/run");
const db = require("../server/db");

const main = async () => {
  await db.connect({ memory: true });
  const { exact, wrong, refusedRightly, refusedNeedlessly, total } = await askAll();

  console.log(`\n${total} questions`);
  console.log(`  ${exact.length} answered exactly`);
  console.log(`  ${wrong.length} answered wrongly`);
  console.log(`  ${refusedRightly.length} correctly answered with "I don't know"`);
  console.log(`  ${refusedNeedlessly.length} not understood, though an answer exists`);
  wrong.forEach((one) => console.log("  WRONG", JSON.stringify(one)));
  refusedNeedlessly.forEach((one) => console.log(`  MISSED ${one}`));

  if (wrong.length) process.exitCode = 1;

  console.log("\nCategories");
  for (const [name, { right, other, wrong: mistaken, total: all }] of Object.entries(categorise())) {
    console.log(`  ${name}: ${right} of ${all} right, ${other} left as "Other", ${mistaken} wrong`);
  }
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.close());
