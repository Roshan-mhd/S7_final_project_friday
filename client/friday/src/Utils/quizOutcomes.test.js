import assert from "node:assert/strict";
import test from "node:test";
import {
  PASSING_SCORE_PERCENT,
  summarizeQuizOutcomes,
} from "./quizOutcomes.js";

test("uses 60 percent as the minimum passing score", () => {
  assert.equal(PASSING_SCORE_PERCENT, 60);
  assert.deepEqual(
    summarizeQuizOutcomes([
      { completedAt: "2026-12-17T00:00:00.000Z", score: 60 },
      { completedAt: "2026-12-17T00:00:00.000Z", score: 59 },
      { completedAt: null, score: 0 },
    ]),
    { passed: 1, failed: 1, unattended: 1 },
  );
});

test("summarizes an empty quiz list", () => {
  assert.deepEqual(summarizeQuizOutcomes([]), {
    passed: 0,
    failed: 0,
    unattended: 0,
  });
});
