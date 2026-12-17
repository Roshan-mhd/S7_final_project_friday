export const PASSING_SCORE_PERCENT = 60;

export const summarizeQuizOutcomes = (quizzes) =>
  quizzes.reduce(
    (outcomes, quiz) => {
      if (!quiz.completedAt) {
        outcomes.unattended += 1;
      } else if (Number(quiz.score) >= PASSING_SCORE_PERCENT) {
        outcomes.passed += 1;
      } else {
        outcomes.failed += 1;
      }

      return outcomes;
    },
    { passed: 0, failed: 0, unattended: 0 },
  );
