import assert from "node:assert/strict";
import test from "node:test";
import {
  downloadDocumentFile,
  uploadDocumentFile,
} from "./imagekit.js";

const restoreEnv = (t) => {
  const previousPrivateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const previousUrlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

  t.after(() => {
    if (previousPrivateKey === undefined) {
      delete process.env.IMAGEKIT_PRIVATE_KEY;
    } else {
      process.env.IMAGEKIT_PRIVATE_KEY = previousPrivateKey;
    }

    if (previousUrlEndpoint === undefined) {
      delete process.env.IMAGEKIT_URL_ENDPOINT;
    } else {
      process.env.IMAGEKIT_URL_ENDPOINT = previousUrlEndpoint;
    }
  });
};

test("uploads the PDF buffer as a private ImageKit asset", async (t) => {
  restoreEnv(t);
  process.env.IMAGEKIT_PRIVATE_KEY = "test-private-key";
  process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/test-account";

  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(new URL(url).origin, "https://upload.imagekit.io");
    assert.equal(options.body.get("isPrivateFile"), "true");
    assert.equal(options.body.get("folder"), "friday/documents/user-123");
    assert.equal(options.body.get("file").size, 9);

    return new Response(
      JSON.stringify({
        fileId: "test-file-id",
        filePath: "/friday/documents/user-123/document-test.pdf",
      }),
      { headers: { "Content-Type": "application/json" } },
    );
  });

  const uploaded = await uploadDocumentFile(Buffer.from("%PDF-test"), "user-123");
  assert.equal(uploaded.fileId, "test-file-id");
  assert.equal(
    uploaded.filePath,
    "/friday/documents/user-123/document-test.pdf",
  );
});

test("downloads private files using a signed, expiring ImageKit URL", async (t) => {
  restoreEnv(t);
  process.env.IMAGEKIT_PRIVATE_KEY = "test-private-key";
  process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/test-account";

  t.mock.method(globalThis, "fetch", async (url) => {
    const signedUrl = new URL(url);
    assert.equal(signedUrl.origin, "https://ik.imagekit.io");
    assert.equal(signedUrl.pathname, "/test-account/friday/document.pdf");
    assert.ok(signedUrl.searchParams.has("ik-s"));
    assert.ok(signedUrl.searchParams.has("ik-t"));
    return new Response("%PDF-test", { status: 200 });
  });

  const file = await downloadDocumentFile("/friday/document.pdf");
  assert.equal(file.toString(), "%PDF-test");
});

test("reports ImageKit download failures", async (t) => {
  restoreEnv(t);
  process.env.IMAGEKIT_PRIVATE_KEY = "test-private-key";
  process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/test-account";

  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 403 }),
  );

  await assert.rejects(
    downloadDocumentFile("/friday/document.pdf"),
    /ImageKit file request failed with status 403/,
  );
});

test("requires ImageKit credentials before downloading", async (t) => {
  restoreEnv(t);
  delete process.env.IMAGEKIT_PRIVATE_KEY;
  delete process.env.IMAGEKIT_URL_ENDPOINT;

  await assert.rejects(
    downloadDocumentFile("/friday/document.pdf"),
    /IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT must be configured/,
  );
});
