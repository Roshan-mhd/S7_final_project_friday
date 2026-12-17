import assert from "node:assert/strict";
import test from "node:test";
import { parseFlashcardResponse } from "./flashcardResponseParser.js";

test("parses structured flashcards and limits the requested count", () => {
  const response = JSON.stringify([
    {
      question: "What is photosynthesis?",
      answer: "The process plants use to make food.",
      difficulty: "easy",
    },
    {
      question: "What does chlorophyll absorb?",
      answer: "Light energy.",
      difficulty: "medium",
    },
  ]);

  assert.deepEqual(parseFlashcardResponse(response, 1), [
    {
      question: "What is photosynthesis?",
      answer: "The process plants use to make food.",
      difficulty: "easy",
    },
  ]);
});

test("parses legacy and Markdown-labeled flashcards", () => {
  const response = `### Flashcard 1
**Q:** What is photosynthesis?
**A:** Plants use light to make food.
**D:** easy

---

Q: What does chlorophyll absorb?
A: Light energy.
D: medium`;

  assert.deepEqual(parseFlashcardResponse(response, 10), [
    {
      question: "What is photosynthesis?",
      answer: "Plants use light to make food.",
      difficulty: "easy",
    },
    {
      question: "What does chlorophyll absorb?",
      answer: "Light energy.",
      difficulty: "medium",
    },
  ]);
});

test("ignores malformed cards and defaults unknown difficulty", () => {
  const response = `Q: Valid question?
A: Valid answer.
D: advanced
---
Q: Missing answer?`;

  assert.deepEqual(parseFlashcardResponse(response, 10), [
    {
      question: "Valid question?",
      answer: "Valid answer.",
      difficulty: "medium",
    },
  ]);
});
