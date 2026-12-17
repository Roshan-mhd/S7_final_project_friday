import assert from "node:assert/strict";
import test from "node:test";
import { calculateStudyStreak } from "./studyStreak.js";

test("counts consecutive login days including today", () => {
  assert.equal(
    calculateStudyStreak(["2026-12-13", "2026-12-14", "2026-12-15"], new Date("2026-12-15T12:00:00Z")),
    3,
  );
});

test("keeps yesterday's streak active for the current day", () => {
  assert.equal(
    calculateStudyStreak(["2026-12-13", "2026-12-14"], new Date("2026-12-15T12:00:00Z")),
    2,
  );
});

test("resets the streak after a missed day", () => {
  assert.equal(
    calculateStudyStreak(["2026-12-12", "2026-12-14"], new Date("2026-12-15T12:00:00Z")),
    1,
  );
});

test("returns zero when the last login was before yesterday", () => {
  assert.equal(
    calculateStudyStreak(["2026-12-13"], new Date("2026-12-15T12:00:00Z")),
    0,
  );
});
