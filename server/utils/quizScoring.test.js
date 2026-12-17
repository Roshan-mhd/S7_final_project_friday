import assert from "node:assert/strict";
import test from "node:test";
import {
  findCorrectOptionIndex,
  InvalidQuizAnswersError,
  scoreQuizAnswers,
} from "./quizScoring.js";

const questions = [
  { options: ["A", "B"], correctAnswer: "A" },
  { options: ["C", "D"], correctAnswer: "D" },
];

test("scores a complete quiz and keeps the selected answers", () => {
  const result = scoreQuizAnswers(questions, [
    { questionIndex: 0, selectedAnswer: "A" },
    { questionIndex: 1, selectedAnswer: "C" },
  ]);

  assert.equal(result.correctCount, 1);
  assert.equal(result.score, 50);
  assert.deepEqual(
    result.userAnswers.map(({ selectedAnswer, isCorrect }) => ({
      selectedAnswer,
      isCorrect,
    })),
    [
      { selectedAnswer: "A", isCorrect: true },
      { selectedAnswer: "C", isCorrect: false },
    ],
  );
});

test("matches correct answers despite formatting and option labels", () => {
  const options = ["First choice", "Second choice", "Third choice", "Fourth choice"];

  assert.equal(findCorrectOptionIndex(options, " second   choice "), 1);
  assert.equal(findCorrectOptionIndex(options, "02: Second choice"), 1);
  assert.equal(findCorrectOptionIndex(options, "Option B: Second choice"), 1);
  assert.equal(findCorrectOptionIndex(options, "B"), 1);
  assert.equal(findCorrectOptionIndex(options, "Not an option"), -1);

  const result = scoreQuizAnswers(
    [{ options, correctAnswer: "02: Second choice" }],
    [{ questionIndex: 0, selectedAnswer: "Second choice" }],
  );
  assert.equal(result.userAnswers[0].isCorrect, true);
  assert.equal(result.score, 100);

  const invalidKeyResult = scoreQuizAnswers(
    [{ options, correctAnswer: "Not an option" }],
    [{ questionIndex: 0, selectedAnswer: "First choice" }],
  );
  assert.equal(invalidKeyResult.userAnswers[0].isCorrect, false);
});

test("rejects incomplete, duplicate, and invalid answers", () => {
  assert.throws(() => scoreQuizAnswers([], []), InvalidQuizAnswersError);
  assert.throws(
    () => scoreQuizAnswers(questions, [{ questionIndex: 0, selectedAnswer: "A" }]),
    InvalidQuizAnswersError,
  );
  assert.throws(
    () =>
      scoreQuizAnswers(questions, [
        { questionIndex: 0, selectedAnswer: "A" },
        { questionIndex: 0, selectedAnswer: "B" },
      ]),
    InvalidQuizAnswersError,
  );
  assert.throws(
    () =>
      scoreQuizAnswers(questions, [
        { questionIndex: 0, selectedAnswer: "A" },
        { questionIndex: 1, selectedAnswer: "not an option" },
      ]),
    InvalidQuizAnswersError,
  );
});
