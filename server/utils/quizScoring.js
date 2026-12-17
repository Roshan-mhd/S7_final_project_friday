export class InvalidQuizAnswersError extends Error {
  constructor(message) {
    super(message);
    this.name = "InvalidQuizAnswersError";
  }
}

const normalizeAnswer = (answer) => {
  const normalized = answer.normalize("NFKC").trim();
  const unquoted = normalized.replace(/^(['"`])([\s\S]*)\1$/, "$2");
  return unquoted.trim().replace(/\s+/g, " ").toLowerCase();
};

const optionIndexForLabel = (label) =>
  /^[a-d]$/i.test(label)
    ? label.toLowerCase().charCodeAt(0) - 97
    : Number(label) - 1;

export const findCorrectOptionIndex = (options, correctAnswer) => {
  if (!Array.isArray(options) || typeof correctAnswer !== "string") {
    return -1;
  }

  const normalizedAnswer = normalizeAnswer(correctAnswer);
  const exactMatch = options.findIndex(
    (option) =>
      typeof option === "string" &&
      normalizeAnswer(option) === normalizedAnswer,
  );
  if (exactMatch !== -1) return exactMatch;

  const labeledAnswer = normalizedAnswer.match(
    /^(?:option\s*)?(0?[1-4]|[a-d])(?:\s*[:.)-]\s*|\s+)(.+)$/i,
  );
  if (labeledAnswer) {
    const [, label, answerText] = labeledAnswer;
    const index = optionIndexForLabel(label);
    const matchingOption = options.findIndex(
      (option) =>
        typeof option === "string" &&
        normalizeAnswer(option) === answerText.trim(),
    );
    if (matchingOption !== -1) return matchingOption;
    if (!answerText.trim() && index >= 0 && index < options.length) {
      return index;
    }
  }

  const standaloneLabel = normalizedAnswer.match(/^(?:option\s*)?(0?[1-4]|[a-d])$/i);
  if (standaloneLabel) {
    const index = optionIndexForLabel(standaloneLabel[1]);
    if (index >= 0 && index < options.length) return index;
  }

  return -1;
};

export const scoreQuizAnswers = (questions, answers) => {
  if (
    !Array.isArray(questions) ||
    questions.length === 0 ||
    !Array.isArray(answers) ||
    answers.length !== questions.length
  ) {
    throw new InvalidQuizAnswersError(
      "Please answer every question before submitting.",
    );
  }

  const answersByIndex = new Map();
  for (const answer of answers) {
    const { questionIndex, selectedAnswer } = answer ?? {};
    if (
      !Number.isInteger(questionIndex) ||
      questionIndex < 0 ||
      questionIndex >= questions.length ||
      typeof selectedAnswer !== "string" ||
      !questions[questionIndex].options.includes(selectedAnswer) ||
      answersByIndex.has(questionIndex)
    ) {
      throw new InvalidQuizAnswersError(
        "The submitted answers are invalid. Please check your selections and try again.",
      );
    }

    answersByIndex.set(questionIndex, selectedAnswer);
  }

  const userAnswers = questions.map((question, questionIndex) => {
    const selectedAnswer = answersByIndex.get(questionIndex);
    const selectedOptionIndex = question.options.findIndex(
      (option) => option === selectedAnswer,
    );
    const correctOptionIndex = findCorrectOptionIndex(
      question.options,
      question.correctAnswer,
    );
    return {
      questionIndex,
      selectedAnswer,
      isCorrect:
        correctOptionIndex !== -1 &&
        selectedOptionIndex === correctOptionIndex,
      answeredAt: new Date(),
    };
  });
  const correctCount = userAnswers.filter((answer) => answer.isCorrect).length;

  return {
    userAnswers,
    correctCount,
    score: Math.round((correctCount / questions.length) * 100),
  };
};
