import assert from "node:assert/strict";
import test from "node:test";

import { LESSONS, QUICK_QUESTIONS } from "../../shared/lessons.js";
import { FACTS, isOld } from "../learn/facts.js";
import { LESSON_WORDS } from "../learn/lessons.js";
import { OPTIONS, ROWS } from "../learn/options.js";
import { QUICK } from "../learn/quick.js";
import { judge, SIGNS } from "../learn/scams.js";
import { grow, inTodaysMoney } from "../utils/growth.js";

const entries = Object.entries(LESSON_WORDS);
const wordsOf = (question) => [question.ask, ...question.options, question.why].join(". ");

test("every lesson that can be finished has words, and the other way round", () => {
  assert.deepEqual(Object.keys(LESSON_WORDS).sort(), Object.values(LESSONS).flat().sort());
});

test("every question has one answer that exists, and a reason", () => {
  for (const question of [...entries.flatMap(([, lesson]) => lesson.questions), ...QUICK.teen, ...QUICK.adult]) {
    assert.ok(question.options[question.answer], question.ask);
    assert.ok(question.why.length > 10, question.ask);
    assert.equal(new Set(question.options).size, question.options.length, question.ask);
  }
});

test("the server knows every quick question", () => {
  for (const who of ["teen", "adult"]) assert.deepEqual(QUICK[who].map(({ id }) => id), QUICK_QUESTIONS[who]);
});

test("teens and adults never get the same quick question", () => {
  const teen = QUICK.teen.map((question) => question.ask);
  assert.equal(QUICK.adult.filter((question) => teen.includes(question.ask)).length, 0);
});

test("every fact named has a source, a link and a checked date, and none is unused", () => {
  const used = new Set([
    ...entries.flatMap(([, lesson]) => lesson.cards.map((card) => card.fact)).filter(Boolean),
    ...OPTIONS.flatMap((option) => option.rules.map(([, fact]) => fact))
  ]);
  for (const name of used) {
    const fact = FACTS[name];
    assert.ok(fact?.source && /^https:\/\//.test(fact.url) && /^\d{4}-\d\d-\d\d$/.test(fact.checked), name);
  }
  assert.deepEqual([...used].sort(), Object.keys(FACTS).sort());
});

test("a card that states a rule in lakh or percent names its source", () => {
  /* These work out an example, so they have nothing to cite. */
  const examples = ["Interest on interest", "A place to start", "What it does to cash", "Real growth"];
  for (const [id, lesson] of entries) {
    for (const card of lesson.cards) {
      if (/lakh|\d%/.test(card.text) && !examples.includes(card.title)) assert.ok(card.fact, `${id}: ${card.title}`);
    }
  }
});

test("facts are flagged after 90 days, or when their time is up", () => {
  assert.equal(isOld({ checked: "2026-12-29" }, "2027-03-29"), false);
  assert.equal(isOld({ checked: "2026-12-29" }, "2027-03-30"), true);
  assert.equal(isOld({ checked: "2026-12-29", until: "2026-12-31" }, "2027-01-01"), true);
});

test("the sums inside the inflation lesson are right", () => {
  assert.equal(Math.round(grow({ start: 100, years: 10, rate: 4 }).value), 148);
  assert.equal(Math.round(inTodaysMoney(100000, 10, 4) / 100) * 100, 67600);
});

test("the comparison has something to say in every box", () => {
  for (const option of OPTIONS) for (const [key] of ROWS) assert.ok(option[key], `${option.name}: ${key}`);
});

test("the scam checker stops at one sure sign or three small ones", () => {
  assert.equal(judge([]), "none");
  assert.equal(judge(["link"]), "careful");
  assert.equal(judge(["link", "rush", "stranger"]), "stop");
  for (const sign of SIGNS.filter((one) => one.stop)) assert.equal(judge([sign.id]), "stop");
});

/* ---------- Reading level ---------- */

const syllables = (word) => {
  const letters = word.toLowerCase().replace(/[^a-z]/g, "").replace(/(?:[^laeiouy]es|[^aeioudt]ed|[^laeiouy]e)$/, (end) => end[0]);
  return Math.max(1, (letters.match(/[aeiouy]{1,2}/g) || []).length);
};

/** The Flesch-Kincaid grade: roughly the school year needed to read it. Grade 6 is age 11 to 12. */
const grade = (text) => {
  const sentences = text.split(/[.!?]+\s/).filter((part) => /[a-z]/i.test(part)).length;
  const words = text.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word));
  return 0.39 * (words.length / sentences) + (11.8 * words.reduce((sum, word) => sum + syllables(word), 0)) / words.length - 15.59;
};

test("a 12-year-old can read every lesson and quiz", () => {
  assert.ok(grade("The cat sat on the mat. ") < 1);
  assert.ok(grade("Institutional diversification considerably ameliorates idiosyncratic volatility exposure. ") > 12);

  for (const [id, lesson] of entries) {
    const text = `${lesson.cards.map((card) => card.text).join(" ")} ${lesson.questions.map(wordsOf).join(" ")} `;
    assert.ok(grade(text) <= 6, `${id} reads at grade ${grade(text).toFixed(1)}`);
    for (const card of lesson.cards) {
      assert.ok(grade(`${card.text} `) <= 8, `${id}, ${card.title}: grade ${grade(`${card.text} `).toFixed(1)}`);
    }
  }
  for (const who of ["teen", "adult"]) {
    assert.ok(grade(`${QUICK[who].map(wordsOf).join(" ")} `) <= 6, who);
  }
});
