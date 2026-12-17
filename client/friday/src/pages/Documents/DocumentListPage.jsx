import { useEffect, useState } from "react";
import {
  BookOpen,
  Clock3,
  FileText,
  FileUp,
  Layers3,
  LoaderCircle,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import documentService from "../../services/documentService";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const relativeTime = new Intl.RelativeTimeFormat(undefined, {
  numeric: "auto",
});

const formatTimeAgo = (dateValue) => {
  const timestamp = new Date(dateValue).getTime();
  if (Number.isNaN(timestamp)) return "date unavailable";

  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 1000),
  );
  if (elapsedSeconds < 60) return "just now";

  const units = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];

  const [unit, secondsPerUnit] = units.find(
    ([, seconds]) => elapsedSeconds >= seconds,
  );
  return relativeTime.format(
    -Math.floor(elapsedSeconds / secondsPerUnit),
    unit,
  );
};

const DocumentListPage = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    documentService
      .getDocuments()
      .then((data) => {
        if (active) setDocuments(data);
      })
      .catch((requestError) => {
        if (active) {
          setLoadError(
            requestError.error ||
              requestError.message ||
              "Could not load your documents. Please try again.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    setUploadError("");

    if (
      file &&
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setSelectedFile(null);
      setUploadError("Choose a PDF file to upload.");
      return;
    }

    if (file && file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setUploadError("PDF files must be 10 MB or smaller.");
      return;
    }

    setSelectedFile(file);
    if (file && !title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, ""));
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    setUploadError("");

    if (!selectedFile) {
      setUploadError("Choose a PDF file to upload.");
      return;
    }
    if (!title.trim()) {
      setUploadError("Enter a title for this document.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("title", title.trim());
    setUploading(true);

    try {
      const response = await documentService.uploadDocument(formData);
      if (!response.data?._id) {
        throw new Error("The server returned an invalid upload response.");
      }

      setDocuments((currentDocuments) => [
        {
          ...response.data,
          flashcardSetCount: 0,
          quizCount: 0,
        },
        ...currentDocuments,
      ]);
      setShowUpload(false);
      setSelectedFile(null);
      setTitle("");
      toast.success("PDF uploaded. Processing has started.");
    } catch (requestError) {
      const message =
        requestError.error ||
        requestError.message ||
        "Unable to upload this PDF. Please try again.";
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!documentToDelete || deleting) return;
    setDeleteError("");
    setDeleting(true);

    try {
      await documentService.deleteDocument(documentToDelete._id);
      setDocuments((currentDocuments) =>
        currentDocuments.filter(
          (document) => document._id !== documentToDelete._id,
        ),
      );
      toast.success("Document and its generated study material deleted.");
      setDocumentToDelete(null);
    } catch (requestError) {
      const message =
        requestError.error ||
        requestError.message ||
        "Unable to delete this document. Please try again.";
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">
              Your library
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Documents
            </h1>
            <p className="mt-2 text-slate-600">
              Keep your study PDFs and the learning material made from them
              together.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setUploadError("");
              setShowUpload(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
          >
            <FileUp aria-hidden="true" size={19} />
            Upload PDF
          </button>
        </header>

        {loadError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setLoadError("");
                setReloadKey((key) => key + 1);
              }}
              className="font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
                aria-hidden="true"
              />
            ))}
            <p className="sr-only" role="status">
              Loading your documents…
            </p>
          </div>
        ) : documents.length === 0 ? (
          <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <FileText aria-hidden="true" size={27} />
            </span>
            <h2 className="mt-5 text-xl font-bold">Your library is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Upload a PDF to create a home for its flashcard sets and quizzes.
            </p>
            <button
              type="button"
              onClick={() => setShowUpload(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-600"
            >
              <FileUp aria-hidden="true" size={18} />
              Upload your first PDF
            </button>
          </section>
        ) : (
          <section
            aria-label="Your documents"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {documents.map((document) => {
              const statusStyles = {
                ready: "bg-emerald-50 text-emerald-700",
                processing: "bg-amber-50 text-amber-700",
                failed: "bg-red-50 text-red-700",
              };
              const statusClass =
                statusStyles[document.status] ?? "bg-slate-100 text-slate-600";

              return (
                <article
                  key={document._id}
                  className="group relative flex min-h-60 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
                >
                  <Link
                    to={`/documents/${document._id}`}
                    aria-label={`Open ${document.title}`}
                    className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400"
                  />
                  <div className="pointer-events-none relative z-10 flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                        <FileText aria-hidden="true" size={21} />
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass}`}
                      >
                        {document.status || "uploaded"}
                      </span>
                    </div>

                    <h2 className="mt-4 line-clamp-2 text-lg font-bold leading-snug transition group-hover:text-orange-700">
                      {document.title}
                    </h2>
                    <p className="mt-1 truncate text-sm text-slate-500">
                      {document.fileName}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                          <Layers3 aria-hidden="true" size={15} />
                          Flashcard sets
                        </div>
                        <p className="mt-1 text-xl font-bold">
                          {document.flashcardSetCount ?? 0}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                          <BookOpen aria-hidden="true" size={15} />
                          Quizzes
                        </div>
                        <p className="mt-1 text-xl font-bold">
                          {document.quizCount ?? 0}
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock3 aria-hidden="true" size={14} />
                        Uploaded {formatTimeAgo(document.uploadDate)}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError("");
                          setDocumentToDelete(document);
                        }}
                        aria-label={`Delete ${document.title}`}
                        className="pointer-events-auto relative z-20 rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                      >
                        <Trash2 aria-hidden="true" size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-dialog-title"
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="upload-dialog-title" className="text-xl font-bold">
                  Upload a document
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose a PDF and give it a title.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !uploading && setShowUpload(false)}
                aria-label="Close upload dialog"
                disabled={uploading}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            <form className="mt-6 space-y-5" onSubmit={handleUpload}>
              <div>
                <label
                  htmlFor="document-file"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  PDF file
                </label>
                <input
                  id="document-file"
                  name="file"
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={handleFileChange}
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-semibold file:text-slate-700"
                />
                <p className="mt-2 text-xs text-slate-500">
                  PDF only · 10 MB maximum
                </p>
              </div>

              <div>
                <label
                  htmlFor="document-title"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Document title
                </label>
                <input
                  id="document-title"
                  name="title"
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Biology chapter 4"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100"
                />
              </div>

              {uploadError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {uploadError}
                </p>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      size={18}
                      className="animate-spin"
                    />
                    Uploading…
                  </>
                ) : (
                  <>
                    <FileUp aria-hidden="true" size={18} />
                    Upload PDF
                  </>
                )}
              </button>
            </form>
          </section>
        </div>
      )}

      {documentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="delete-dialog-title" className="text-xl font-bold">
                  Delete this document?
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  <span className="font-semibold text-slate-900">
                    {documentToDelete.title}
                  </span>{" "}
                  and all flashcard sets and quizzes made from it will be
                  permanently deleted.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setDocumentToDelete(null)}
                aria-label="Close delete confirmation"
                disabled={deleting}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            {deleteError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDocumentToDelete(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting && (
                  <LoaderCircle
                    aria-hidden="true"
                    size={16}
                    className="animate-spin"
                  />
                )}
                {deleting ? "Deleting…" : "Delete document"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default DocumentListPage;
