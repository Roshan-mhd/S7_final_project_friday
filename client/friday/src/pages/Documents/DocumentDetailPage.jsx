import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  LoaderCircle,
  MessageCircle,
  Send,
  Sparkles,
  Star,
  Trash2,
  WandSparkles,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router-dom";
import aiService from "../../services/aiService";
import documentService from "../../services/documentService";
import flashcardService from "../../services/flashcardService";
import quizService from "../../services/quizService";
import {
  PASSING_SCORE_PERCENT,
  summarizeQuizOutcomes,
} from "../../Utils/quizOutcomes";

const MarkdownContent = lazy(
  () => import("../../components/common/MarkdownContent"),
);
const MarkdownResponse = ({ children }) => (
  <Suspense fallback={<span>Formatting response…</span>}>
    <MarkdownContent>{children}</MarkdownContent>
  </Suspense>
);

const tabs = [
  { id: "content", label: "Content", Icon: FileText },
  { id: "chat", label: "Chat", Icon: MessageCircle },
  { id: "ai", label: "AI actions", Icon: Sparkles },
  { id: "flashcards", label: "Flashcards", Icon: BookOpen },
  { id: "quizzes", label: "Quizzes", Icon: ClipboardList },
];

const getErrorMessage = (error, fallback) =>
  error.error || error.message || fallback;

const formatFileSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (date) =>
  new Date(date).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

const QuizOutcomesChart = ({ quizzes }) => {
  const outcomes = summarizeQuizOutcomes(quizzes);
  const segments = [
    { label: "Passed", count: outcomes.passed, color: "#059669" },
    { label: "Failed", count: outcomes.failed, color: "#e11d48" },
    { label: "Unattended", count: outcomes.unattended, color: "#64748b" },
  ];
  const total = quizzes.length;
  let accumulatedPercentage = 0;
  const gradient = segments
    .map(({ count, color }) => {
      const start = accumulatedPercentage;
      accumulatedPercentage += (count / total) * 100;
      return `${color} ${start}% ${accumulatedPercentage}%`;
    })
    .join(", ");

  return (
    <div className="mb-6 flex flex-col items-center gap-5 rounded-2xl bg-slate-50 p-5 sm:flex-row">
      <div
        role="img"
        aria-label={`Quiz outcomes: ${outcomes.passed} passed, ${outcomes.failed} failed, ${outcomes.unattended} unattended. Passing score is ${PASSING_SCORE_PERCENT} percent.`}
        className="relative h-40 w-40 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center text-slate-900"
        >
          <span className="text-3xl font-bold">{total}</span>
          <span className="text-xs font-medium text-slate-500">quizzes</span>
        </div>
      </div>
      <div className="w-full">
        <h3 className="font-semibold text-slate-900">Quiz outcomes</h3>
        <p className="mt-1 text-sm text-slate-500">
          Pass mark: {PASSING_SCORE_PERCENT}% or higher
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          {segments.map(({ label, count, color }) => (
            <li
              key={label}
              className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-sm"
            >
              <span className="inline-flex items-center gap-2 text-slate-700">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                {label}
              </span>
              <span className="font-semibold text-slate-900">{count}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

const DocumentDetailPage = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("content");
  const [documentState, setDocumentState] = useState({
    id: null,
    document: null,
    error: "",
  });
  const [documentPreview, setDocumentPreview] = useState({
    id: null,
    url: "",
    error: "",
  });
  const [flashcardState, setFlashcardState] = useState({
    id: null,
    sets: [],
    error: "",
  });
  const [quizState, setQuizState] = useState({
    id: null,
    quizzes: [],
    error: "",
  });
  const [chatState, setChatState] = useState({
    id: null,
    messages: [],
    error: "",
  });
  const [message, setMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [summary, setSummary] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [explainingConcept, setExplainingConcept] = useState(false);
  const [concept, setConcept] = useState("");
  const [explanation, setExplanation] = useState("");
  const [explanationError, setExplanationError] = useState("");
  const [generatingFlashcards, setGeneratingFlashcards] = useState(false);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [flashcardCount, setFlashcardCount] = useState(10);
  const [questionCount, setQuestionCount] = useState(5);
  const [updatingFavoriteSetId, setUpdatingFavoriteSetId] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    let active = true;

    const loadDocument = async () => {
      try {
        const response = await documentService.getDocumentById(id);
        const document = response.data;
        if (!document?._id) {
          throw new Error("The server returned an invalid document response.");
        }

        if (active) {
          setDocumentState({ id, document, error: "" });
        }

        const results = await Promise.allSettled([
          flashcardService.getFlashcardsForDocument(id),
          quizService.getQuizzesForDocument(id),
          aiService.getChatHistory(id),
        ]);
        if (!active) return;

        const [flashcardsResult, quizzesResult, chatResult] = results;
        setFlashcardState(
          flashcardsResult.status === "fulfilled"
            ? {
                id,
                sets: flashcardsResult.value.data ?? [],
                error: "",
              }
            : {
                id,
                sets: [],
                error: getErrorMessage(
                  flashcardsResult.reason,
                  "Could not load flashcard sets.",
                ),
              },
        );
        setQuizState(
          quizzesResult.status === "fulfilled"
            ? { id, quizzes: quizzesResult.value.data ?? [], error: "" }
            : {
                id,
                quizzes: [],
                error: getErrorMessage(
                  quizzesResult.reason,
                  "Could not load quizzes.",
                ),
              },
        );
        setChatState(
          chatResult.status === "fulfilled"
            ? { id, messages: chatResult.value.data ?? [], error: "" }
            : {
                id,
                messages: [],
                error: getErrorMessage(
                  chatResult.reason,
                  "Could not load chat history.",
                ),
              },
        );
      } catch (error) {
        if (active) {
          setDocumentState({
            id,
            document: null,
            error: getErrorMessage(error, "Could not load this document."),
          });
        }
      }
    };

    loadDocument();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatState.messages]);

  const document =
    documentState.id === id ? documentState.document : null;
  const documentLoading = documentState.id !== id;
  const documentError = documentState.id === id ? documentState.error : "";
  const flashcardsLoading = document && flashcardState.id !== id;
  const quizzesLoading = document && quizState.id !== id;
  const chatLoading = document && chatState.id !== id;
  const flashcardSets =
    flashcardState.id === id ? flashcardState.sets : [];
  const quizzes = quizState.id === id ? quizState.quizzes : [];
  const chatMessages = chatState.id === id ? chatState.messages : [];
  const documentPreviewUrl =
    documentPreview.id === id ? documentPreview.url : "";
  const documentPreviewError =
    documentPreview.id === id ? documentPreview.error : "";

  useEffect(() => {
    if (!document?.filePath) return undefined;

    let active = true;
    let objectUrl = "";

    documentService
      .getDocumentFile(id)
      .then((file) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(file);
        setDocumentPreview({ id, url: objectUrl, error: "" });
      })
      .catch((error) => {
        if (active) {
          setDocumentPreview({
            id,
            url: "",
            error: getErrorMessage(error, "Could not load the PDF preview."),
          });
        }
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [document?.filePath, id]);

  const updateDocumentCount = (field, amount = 1) => {
    setDocumentState((current) =>
      current.id === id && current.document
        ? {
            ...current,
            document: {
              ...current.document,
              [field]: Math.max(0, (current.document[field] ?? 0) + amount),
            },
          }
        : current,
    );
  };

  const handleToggleFavoriteSet = async (set) => {
    if (updatingFavoriteSetId) return;

    setUpdatingFavoriteSetId(set._id);
    try {
      const response = await flashcardService.setFlashcardSetFavorite(
        set._id,
        !set.isFavorite,
      );
      if (typeof response?.data?.isFavorite !== "boolean") {
        throw new Error("The server returned an invalid favorite response.");
      }

      setFlashcardState((current) => ({
        ...current,
        sets: current.sets.map((currentSet) =>
          currentSet._id === set._id
            ? { ...currentSet, isFavorite: response.data.isFavorite }
            : currentSet,
        ),
      }));
      toast.success(
        response.data.isFavorite
          ? "Flashcard set added to favorites."
          : "Flashcard set removed from favorites.",
      );
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update favorite."));
    } finally {
      setUpdatingFavoriteSetId(null);
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete || deleting) return;
    setDeleteError("");
    setDeleting(true);

    try {
      if (itemToDelete.type === "flashcard") {
        await flashcardService.deleteFlashcardSet(itemToDelete.item._id);
        setFlashcardState((current) => ({
          ...current,
          sets: current.sets.filter(
            (set) => set._id !== itemToDelete.item._id,
          ),
        }));
        updateDocumentCount("flashcardCount", -1);
        toast.success("Flashcard set deleted.");
      } else {
        await quizService.deleteQuiz(itemToDelete.item._id);
        setQuizState((current) => ({
          ...current,
          quizzes: current.quizzes.filter(
            (quiz) => quiz._id !== itemToDelete.item._id,
          ),
        }));
        updateDocumentCount("quizCount", -1);
        toast.success("Quiz deleted.");
      }

      setItemToDelete(null);
    } catch (error) {
      const message = getErrorMessage(error, "Unable to delete this item.");
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    setGeneratingFlashcards(true);
    try {
      const response = await aiService.generateFlashcards(id, {
        count: flashcardCount,
      });
      if (!response.data?._id) {
        throw new Error("The server returned an invalid flashcard response.");
      }
      setFlashcardState((current) => ({
        id,
        sets: [
          response.data,
          ...(current.id === id ? current.sets : []),
        ],
        error: "",
      }));
      updateDocumentCount("flashcardCount");
      toast.success("Flashcard set generated.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not generate flashcards."));
    } finally {
      setGeneratingFlashcards(false);
    }
  };

  const handleGenerateQuiz = async () => {
    setGeneratingQuiz(true);
    try {
      const response = await aiService.generateQuiz(id, {
        numQuestions: questionCount,
      });
      if (!response.data?._id) {
        throw new Error("The server returned an invalid quiz response.");
      }
      setQuizState((current) => ({
        id,
        quizzes: [
          response.data,
          ...(current.id === id ? current.quizzes : []),
        ],
        error: "",
      }));
      updateDocumentCount("quizCount");
      toast.success("Quiz generated.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not generate a quiz."));
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleGenerateSummary = async () => {
    setGeneratingSummary(true);
    setSummaryError("");
    try {
      const result = await aiService.generateSummary(id);
      if (!result?.summary) {
        throw new Error("The server returned an empty summary.");
      }
      setSummary(result.summary);
      toast.success("Summary generated.");
    } catch (error) {
      const errorMessage = getErrorMessage(
        error,
        "Could not generate a summary.",
      );
      setSummaryError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleExplainConcept = async (event) => {
    event.preventDefault();
    if (!concept.trim()) return;

    setExplainingConcept(true);
    setExplanationError("");
    try {
      const result = await aiService.explainConcept(id, concept.trim());
      if (!result?.explanation) {
        throw new Error("The server returned an empty explanation.");
      }
      setExplanation(result.explanation);
    } catch (error) {
      const errorMessage = getErrorMessage(
        error,
        "Could not explain that concept.",
      );
      setExplanationError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setExplainingConcept(false);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const question = message.trim();
    if (!question || sendingMessage) return;

    setMessage("");
    setSendingMessage(true);
    try {
      const response = await aiService.chat(id, question);
      const answer = response.data?.answer;
      if (!answer) {
        throw new Error("The assistant returned an empty response.");
      }
      setChatState((current) => ({
        id,
        messages: [
          ...(current.id === id ? current.messages : []),
          { role: "user", content: question, timestamp: new Date() },
          { role: "assistant", content: answer, timestamp: new Date() },
        ],
        error: "",
      }));
    } catch (error) {
      setMessage(question);
      toast.error(getErrorMessage(error, "Could not send your question."));
    } finally {
      setSendingMessage(false);
    }
  };

  if (documentLoading) {
    return (
      <main
        className="flex min-h-[60vh] items-center justify-center text-slate-600"
        role="status"
      >
        <LoaderCircle aria-hidden="true" className="mr-3 animate-spin" />
        Loading document…
      </main>
    );
  }

  if (documentError || !document) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          {documentError || "Document not found."}
        </p>
        <Link
          to="/documents"
          className="mt-5 inline-flex items-center gap-2 font-semibold text-orange-700 hover:text-orange-800"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to documents
        </Link>
      </main>
    );
  }

  const ready = document.status === "ready";
  const statusStyles = {
    ready: "bg-emerald-50 text-emerald-700",
    processing: "bg-amber-50 text-amber-700",
    failed: "bg-red-50 text-red-700",
  };

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-900 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/documents"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-orange-700"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          All documents
        </Link>

        <header className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
                  {document.title}
                </h1>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    statusStyles[document.status] ??
                    "bg-slate-100 text-slate-600"
                  }`}
                >
                  {document.status}
                </span>
              </div>
              <p className="mt-2 break-all text-sm text-slate-500">
                {document.fileName}
              </p>
            </div>
            {document.filePath && documentPreviewUrl && (
              <a
                href={documentPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <FileText aria-hidden="true" size={17} />
                Open PDF
              </a>
            )}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
            <div>
              <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <CalendarDays aria-hidden="true" size={15} />
                Uploaded
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {formatDate(document.uploadDate)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileText aria-hidden="true" size={15} />
                File size
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {formatFileSize(document.fileSize)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <BookOpen aria-hidden="true" size={15} />
                Flashcard sets
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {document.flashcardCount ?? 0}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ClipboardList aria-hidden="true" size={15} />
                Quizzes
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {document.quizCount ?? 0}
              </dd>
            </div>
          </dl>
        </header>

        <div className="mt-7 border-b border-slate-200">
          <nav
            role="tablist"
            aria-label="Document details"
            className="-mb-px flex gap-1 overflow-x-auto"
          >
            {tabs.map(({ id: tabId, label, Icon }) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                id={`document-tab-${tabId}`}
                aria-selected={activeTab === tabId}
                aria-controls="document-tab-panel"
                onClick={() => setActiveTab(tabId)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  activeTab === tabId
                    ? "border-orange-500 text-orange-700"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
                }`}
              >
                <Icon aria-hidden="true" size={17} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <section
          role="tabpanel"
          id="document-tab-panel"
          aria-labelledby={`document-tab-${activeTab}`}
          className="mt-6"
        >
          {activeTab === "content" && (
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              {!ready && (
                <p
                  role="status"
                  className={`border-b px-5 py-3 text-sm ${
                    document.status === "failed"
                      ? "border-red-100 bg-red-50 text-red-700"
                      : "border-amber-100 bg-amber-50 text-amber-800"
                  }`}
                >
                  {document.status === "failed"
                    ? "We couldn’t process this PDF. You can still try opening it below."
                    : "This PDF is still being processed. You can view it while processing finishes."}
                </p>
              )}
              {document.filePath && documentPreviewUrl ? (
                <iframe
                  src={documentPreviewUrl}
                  title={`${document.title} PDF viewer`}
                  className="h-[70vh] min-h-[560px] w-full bg-slate-100"
                />
              ) : document.filePath && documentPreviewError ? (
                <p role="alert" className="p-8 text-center text-sm text-red-700">
                  {documentPreviewError}
                </p>
              ) : document.filePath ? (
                <p role="status" className="p-8 text-center text-sm text-slate-500">
                  Loading secure PDF preview…
                </p>
              ) : (
                <div className="flex min-h-96 items-center justify-center p-8 text-center text-slate-500">
                  No PDF file is available to preview.
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
                <p className="text-xs text-slate-500">
                  If the preview doesn’t appear, open the PDF in a new tab.
                </p>
                {document.filePath && documentPreviewUrl && (
                  <a
                    href={documentPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-orange-700 hover:text-orange-800"
                  >
                    Open PDF
                  </a>
                )}
              </div>
            </div>
          )}

          {activeTab === "chat" && (
            <section className="flex h-[min(70vh,720px)] min-h-[520px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-bold">Ask about this document</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Answers are grounded in the content of this PDF.
                </p>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {chatLoading ? (
                  <p className="text-sm text-slate-500" role="status">
                    Loading conversation…
                  </p>
                ) : chatState.error && chatState.id === id ? (
                  <p role="alert" className="text-sm text-red-700">
                    {chatState.error}
                  </p>
                ) : chatMessages.length === 0 ? (
                  <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                      <MessageCircle aria-hidden="true" size={22} />
                    </span>
                    <p className="mt-4 font-semibold">Start a conversation</p>
                    <p className="mt-1 max-w-sm text-sm text-slate-500">
                      Ask for a summary, clarify a topic, or find a detail in
                      the document.
                    </p>
                  </div>
                ) : (
                  chatMessages.map((chatMessage, index) => {
                    const isUser = chatMessage.role === "user";
                    return (
                      <div
                        key={`${chatMessage.timestamp ?? "message"}-${index}`}
                        className={`flex ${
                          isUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                            isUser
                              ? "bg-slate-900 text-white"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {isUser ? (
                            chatMessage.content
                          ) : (
                            <MarkdownResponse>
                              {chatMessage.content}
                            </MarkdownResponse>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                {sendingMessage && (
                  <p
                    className="text-sm text-slate-500"
                    role="status"
                    aria-live="polite"
                  >
                    Friday is thinking…
                  </p>
                )}
                <div ref={chatEndRef} />
              </div>

              {!ready && (
                <p className="border-t border-amber-100 bg-amber-50 px-5 py-2 text-xs text-amber-800">
                  Chat will be available when document processing is complete.
                </p>
              )}
              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-3 border-t border-slate-100 p-4"
              >
                <input
                  type="text"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  disabled={!ready || sendingMessage}
                  aria-label="Your question"
                  placeholder="Ask a question about this PDF…"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!ready || sendingMessage || !message.trim()}
                  aria-label="Send question"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sendingMessage ? (
                    <LoaderCircle
                      aria-hidden="true"
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Send aria-hidden="true" size={18} />
                  )}
                </button>
              </form>
            </section>
          )}

          {activeTab === "ai" && (
            <div className="space-y-5">
              {!ready && (
                <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  AI actions become available after PDF processing completes.
                </p>
              )}
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles
                        aria-hidden="true"
                        size={19}
                        className="text-orange-600"
                      />
                      <h2 className="text-lg font-bold">Document summary</h2>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      Get the key ideas from this PDF at a glance.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateSummary}
                    disabled={!ready || generatingSummary}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generatingSummary ? (
                      <LoaderCircle
                        aria-hidden="true"
                        size={17}
                        className="animate-spin"
                      />
                    ) : (
                      <WandSparkles aria-hidden="true" size={17} />
                    )}
                    {generatingSummary ? "Generating…" : "Generate summary"}
                  </button>
                </div>
                {summaryError && (
                  <p role="alert" className="mt-4 text-sm text-red-700">
                    {summaryError}
                  </p>
                )}
                {summary && (
                  <div className="mt-5 rounded-2xl bg-slate-50 p-5 text-sm leading-7 text-slate-700">
                    <MarkdownResponse>{summary}</MarkdownResponse>
                  </div>
                )}
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <div className="flex items-center gap-2">
                    <BookOpen
                      aria-hidden="true"
                      size={19}
                      className="text-orange-600"
                    />
                    <h2 className="text-lg font-bold">Create flashcards</h2>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    Turn important concepts into a review set.
                  </p>
                  <label
                    htmlFor="flashcard-count"
                    className="mb-2 mt-5 block text-sm font-semibold text-slate-700"
                  >
                    Cards in the set
                  </label>
                  <select
                    id="flashcard-count"
                    value={flashcardCount}
                    onChange={(event) =>
                      setFlashcardCount(Number(event.target.value))
                    }
                    disabled={!ready || generatingFlashcards}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:opacity-60"
                  >
                    {[5, 10, 15, 20].map((count) => (
                      <option key={count} value={count}>
                        {count} flashcards
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleGenerateFlashcards}
                    disabled={!ready || generatingFlashcards}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 py-3 text-sm font-bold text-orange-700 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generatingFlashcards && (
                      <LoaderCircle
                        aria-hidden="true"
                        size={17}
                        className="animate-spin"
                      />
                    )}
                    {generatingFlashcards
                      ? "Creating set…"
                      : "Generate flashcards"}
                  </button>
                </section>

                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <div className="flex items-center gap-2">
                    <GraduationCap
                      aria-hidden="true"
                      size={20}
                      className="text-orange-600"
                    />
                    <h2 className="text-lg font-bold">Create a quiz</h2>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    Check your understanding with a custom quiz.
                  </p>
                  <label
                    htmlFor="question-count"
                    className="mb-2 mt-5 block text-sm font-semibold text-slate-700"
                  >
                    Questions
                  </label>
                  <select
                    id="question-count"
                    value={questionCount}
                    onChange={(event) =>
                      setQuestionCount(Number(event.target.value))
                    }
                    disabled={!ready || generatingQuiz}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:opacity-60"
                  >
                    {[5, 10, 15, 20].map((count) => (
                      <option key={count} value={count}>
                        {count} questions
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleGenerateQuiz}
                    disabled={!ready || generatingQuiz}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 py-3 text-sm font-bold text-orange-700 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generatingQuiz && (
                      <LoaderCircle
                        aria-hidden="true"
                        size={17}
                        className="animate-spin"
                      />
                    )}
                    {generatingQuiz ? "Creating quiz…" : "Generate quiz"}
                  </button>
                </section>
              </div>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-center gap-2">
                  <Sparkles
                    aria-hidden="true"
                    size={19}
                    className="text-orange-600"
                  />
                  <h2 className="text-lg font-bold">Explain a concept</h2>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Get a focused explanation using this document as context.
                </p>
                <form
                  onSubmit={handleExplainConcept}
                  className="mt-5 flex flex-col gap-3 sm:flex-row"
                >
                  <input
                    type="text"
                    value={concept}
                    onChange={(event) => setConcept(event.target.value)}
                    disabled={!ready || explainingConcept}
                    placeholder="Enter a concept or term"
                    aria-label="Concept to explain"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!ready || explainingConcept || !concept.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {explainingConcept && (
                      <LoaderCircle
                        aria-hidden="true"
                        size={17}
                        className="animate-spin"
                      />
                    )}
                    Explain
                  </button>
                </form>
                {explanationError && (
                  <p role="alert" className="mt-4 text-sm text-red-700">
                    {explanationError}
                  </p>
                )}
                {explanation && (
                  <div className="mt-5 rounded-2xl bg-slate-50 p-5 text-sm leading-7 text-slate-700">
                    <MarkdownResponse>{explanation}</MarkdownResponse>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === "flashcards" && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">Flashcard sets</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {document.flashcardCount ?? flashcardSets.length} sets made
                    from this document.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("ai")}
                  disabled={!ready}
                  className="rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-50 disabled:opacity-50"
                >
                  Create flashcards
                </button>
              </div>
              {flashcardsLoading ? (
                <p role="status" className="py-6 text-sm text-slate-500">
                  Loading flashcard sets…
                </p>
              ) : flashcardState.error && flashcardState.id === id ? (
                <p role="alert" className="py-6 text-sm text-red-700">
                  {flashcardState.error}
                </p>
              ) : flashcardSets.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 px-5 py-10 text-center">
                  <BookOpen
                    aria-hidden="true"
                    className="mx-auto text-slate-400"
                    size={26}
                  />
                  <p className="mt-3 font-semibold">No flashcards yet</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Generate a set from the AI actions tab.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {flashcardSets.map((set, index) => (
                    <li
                      key={set._id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="font-semibold">
                          Flashcard set {flashcardSets.length - index}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <p className="text-sm text-slate-500">
                            {set.cards?.length ?? 0} cards
                            {set.createdAt &&
                              ` · Created ${formatDate(set.createdAt)}`}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              set.cards?.length > 0 &&
                              set.cards.every((card) => card.reviewCount > 0)
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {set.cards?.length > 0 &&
                            set.cards.every((card) => card.reviewCount > 0)
                              ? "Fully reviewed"
                              : "Not fully reviewed"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Link
                          to={`/flashcards/${set._id}`}
                          className="rounded-lg px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"
                        >
                          Study set
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleToggleFavoriteSet(set)}
                          disabled={Boolean(updatingFavoriteSetId)}
                          aria-label={`${set.isFavorite ? "Remove" : "Add"} flashcard set ${flashcardSets.length - index} ${set.isFavorite ? "from" : "to"} favorites`}
                          aria-pressed={Boolean(set.isFavorite)}
                          className={`rounded-lg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:cursor-wait disabled:opacity-50 ${
                            set.isFavorite
                              ? "text-amber-500 hover:bg-amber-50"
                              : "text-slate-400 hover:bg-amber-50 hover:text-amber-500"
                          }`}
                        >
                          <Star
                            aria-hidden="true"
                            size={17}
                            fill={set.isFavorite ? "currentColor" : "none"}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError("");
                            setItemToDelete({
                              type: "flashcard",
                              item: set,
                              title: `Flashcard set ${flashcardSets.length - index}`,
                            });
                          }}
                          aria-label={`Delete flashcard set ${flashcardSets.length - index}`}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        >
                          <Trash2 aria-hidden="true" size={17} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {activeTab === "quizzes" && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">Quizzes</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {document.quizCount ?? quizzes.length} quizzes made from
                    this document.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("ai")}
                  disabled={!ready}
                  className="rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-50 disabled:opacity-50"
                >
                  Create a quiz
                </button>
              </div>
              {!quizzesLoading &&
                !quizState.error &&
                quizzes.length > 0 && <QuizOutcomesChart quizzes={quizzes} />}
              {quizzesLoading ? (
                <p role="status" className="py-6 text-sm text-slate-500">
                  Loading quizzes…
                </p>
              ) : quizState.error && quizState.id === id ? (
                <p role="alert" className="py-6 text-sm text-red-700">
                  {quizState.error}
                </p>
              ) : quizzes.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 px-5 py-10 text-center">
                  <ClipboardList
                    aria-hidden="true"
                    className="mx-auto text-slate-400"
                    size={26}
                  />
                  <p className="mt-3 font-semibold">No quizzes yet</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Create a quiz from the AI actions tab.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {quizzes.map((quiz) => {
                    const completed = Boolean(quiz.completedAt);
                    return (
                      <li
                        key={quiz._id}
                        className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="font-semibold">{quiz.title}</p>
                          <p className="mt-1 text-sm text-slate-500">
                            {quiz.totalQuestions} questions
                            {completed
                              ? ` · Score ${quiz.score}%`
                              : " · Not completed"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Link
                            to={
                              completed
                                ? `/quizzes/${quiz._id}/result`
                                : `/quizzes/${quiz._id}/take`
                            }
                            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"
                          >
                            {completed ? (
                              <>
                                <CheckCircle2 aria-hidden="true" size={16} />
                                View results
                              </>
                            ) : (
                              "Take quiz"
                            )}
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError("");
                              setItemToDelete({
                                type: "quiz",
                                item: quiz,
                                title: quiz.title,
                              });
                            }}
                            aria-label={`Delete quiz ${quiz.title}`}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                          >
                            <Trash2 aria-hidden="true" size={17} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </section>
      </div>
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-study-item-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="delete-study-item-title" className="text-xl font-bold">
                  Delete this {itemToDelete.type === "quiz" ? "quiz" : "set"}?
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  <span className="font-semibold text-slate-900">
                    {itemToDelete.title}
                  </span>{" "}
                  will be permanently deleted.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setItemToDelete(null)}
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
                onClick={() => setItemToDelete(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteItem}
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
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default DocumentDetailPage;
