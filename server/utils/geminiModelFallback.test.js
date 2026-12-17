import assert from "node:assert/strict";
import test from "node:test";
import {
  FALLBACK_GEMINI_MODEL,
  generateContentWithFallback,
  PRIMARY_GEMINI_MODEL,
} from "./geminiModelFallback.js";

test("uses the primary model when it is available", async () => {
  const requests = [];
  const models = {
    async generateContent(request) {
      requests.push(request);
      return "response";
    },
  };

  const response = await generateContentWithFallback(models, {
    contents: "test",
  });

  assert.equal(response, "response");
  assert.deepEqual(requests, [
    { contents: "test", model: PRIMARY_GEMINI_MODEL },
  ]);
});

test("retries with the free alternative when the primary is unavailable", async () => {
  const requests = [];
  const models = {
    async generateContent(request) {
      requests.push(request);
      if (request.model === PRIMARY_GEMINI_MODEL) {
        throw Object.assign(new Error("Service unavailable"), { status: 503 });
      }
      return "fallback response";
    },
  };

  const response = await generateContentWithFallback(models, {
    contents: "test",
  });

  assert.equal(response, "fallback response");
  assert.deepEqual(
    requests.map(({ model }) => model),
    [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL],
  );
});

test("does not retry for quota, authentication, or request errors", async () => {
  const requests = [];
  const models = {
    async generateContent(request) {
      requests.push(request);
      throw Object.assign(new Error("Request rejected"), { status: 429 });
    },
  };

  await assert.rejects(
    generateContentWithFallback(models, { contents: "test" }),
    /Request rejected/,
  );
  assert.equal(requests.length, 1);
});
