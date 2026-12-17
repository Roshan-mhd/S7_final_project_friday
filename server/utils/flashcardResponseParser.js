const normalizeCard = (card) => {
  if (!card || typeof card !== "object") return null;

  const question =
    typeof card.question === "string" ? card.question.trim() : "";
  const answer = typeof card.answer === "string" ? card.answer.trim() : "";
  if (!question || !answer) return null;

  const difficulty =
    typeof card.difficulty === "string"
      ? card.difficulty.trim().toLowerCase()
      : "medium";

  return {
    question,
    answer,
    difficulty: ["easy", "medium", "hard"].includes(difficulty)
      ? difficulty
      : "medium",
  };
};

const parseJsonResponse = (text) => {
  const unwrapped = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed = JSON.parse(unwrapped);
  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed.flashcards)) return parsed.flashcards;
  if (Array.isArray(parsed.cards)) return parsed.cards;
  return [];
};

const cleanMarkdown = (line) =>
  line
    .trim()
    .replace(/^#{1,6}\s*/, "")
    .replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, "")
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .trim();

const parseLabeledResponse = (text) => {
  const blocks = text.split(/^\s*(?:-{3,}|_{3,}|\*{3,})\s*$/m);
  const cards = [];

  for (const block of blocks) {
    const card = { question: "", answer: "", difficulty: "medium" };
    let activeField = "";

    for (const rawLine of block.split(/\r?\n/)) {
      const line = cleanMarkdown(rawLine);
      const match = line.match(
        /^(question|q|answer|a|difficulty|d)\s*\d*\s*:\s*(.*)$/i,
      );

      if (match) {
        const label = match[1].toLowerCase();
        activeField =
          label === "q" || label === "question"
            ? "question"
            : label === "a" || label === "answer"
              ? "answer"
              : "difficulty";
        const value = match[2].trim();
        if (activeField === "difficulty") {
          card.difficulty = value.match(/\b(easy|medium|hard)\b/i)?.[1] ??
            "medium";
        } else {
          card[activeField] = value;
        }
      } else if (line && activeField && activeField !== "difficulty") {
        card[activeField] = `${card[activeField]}${card[activeField] ? "\n" : ""}${line}`;
      }
    }

    const normalized = normalizeCard(card);
    if (normalized) cards.push(normalized);
  }

  return cards;
};

export const parseFlashcardResponse = (text, count) => {
  if (typeof text !== "string" || !text.trim()) return [];

  try {
    const normalized = parseJsonResponse(text)
      .map(normalizeCard)
      .filter(Boolean);
    if (normalized.length > 0) return normalized.slice(0, count);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }

  return parseLabeledResponse(text).slice(0, count);
};
