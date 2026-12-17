import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import flashcardService from "../../services/flashcardService";

const FlashcardsPage = () => {
  const { id } = useParams();
  const [loadState, setLoadState] = useState({
    id: null,
    set: null,
    error: "",
  });
  const [cardIndex, setCardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [complete, setComplete] = useState(false);
  const [reviewingCard, setReviewingCard] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    let active = true;

    flashcardService
      .getFlashcardSetById(id)
      .then((response) => {
        if (!response.data?._id) {
          throw new Error("The server returned an invalid flashcard set.");
        }
        if (active) {
          setLoadState({ id, set: response.data, error: "" });
          setCardIndex(0);
          setShowAnswer(false);
          setComplete(false);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadState({
            id,
            set: null,
            error:
              error.error ||
              error.message ||
              "Could not load this flashcard set.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const loading = loadState.id !== id;
  const flashcardSet = loadState.id === id ? loadState.set : null;
  const cards = flashcardSet?.cards ?? [];
  const currentCard = cards[cardIndex];
  const fullyReviewed =
    cards.length > 0 && cards.every((card) => card.reviewCount > 0);
  const documentId =
    typeof flashcardSet?.documentId === "object"
      ? flashcardSet.documentId?._id
      : flashcardSet?.documentId;
  const backPath = documentId ? `/documents/${documentId}` : "/documents";

  const goToCard = (nextIndex) => {
    setCardIndex(nextIndex);
    setShowAnswer(false);
    setReviewError("");
  };

  const markCardReviewed = async () => {
    if (!currentCard?._id || reviewingCard) return;

    setReviewingCard(true);
    setReviewError("");
    try {
      const response = await flashcardService.reviewFlashcard(
        currentCard._id,
        cardIndex,
      );
      if (!response.data?._id) {
        throw new Error("The server returned an invalid review response.");
      }

      setLoadState((current) =>
        current.id === id && current.set
          ? {
              ...current,
              set: {
                ...response.data,
                documentId: current.set.documentId,
              },
            }
          : current,
      );
    } catch (error) {
      setReviewError(
        error.error || error.message || "Could not save this review.",
      );
    } finally {
      setReviewingCard(false);
    }
  };

  const handleCardClick = () => {
    if (reviewingCard) return;
    if (showAnswer) {
      setShowAnswer(false);
      return;
    }

    setShowAnswer(true);
    void markCardReviewed();
  };

  if (loading) {
    return (
      <main
        className="flex min-h-[60vh] items-center justify-center text-slate-600"
        role="status"
      >
        <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
        Loading flashcards…
      </main>
    );
  }

  if (loadState.error || !flashcardSet) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          {loadState.error || "Flashcard set not found."}
        </p>
        <Link
          to="/flashcards"
          className="mt-5 inline-flex items-center gap-2 font-semibold text-orange-700 hover:text-orange-800"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to flashcards
        </Link>
      </main>
    );
  }

  if (cards.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-orange-700"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to document
        </Link>
        <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <h1 className="text-2xl font-bold">This set has no cards yet</h1>
        </div>
      </main>
    );
  }

  const progress = complete ? 100 : ((cardIndex + 1) / cards.length) * 100;

  return (
    <main className="min-h-[calc(100vh-72px)] bg-slate-50 px-5 py-8 text-slate-900 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-orange-700"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          {flashcardSet.documentId?.title || "Back to document"}
        </Link>

        <header className="mt-7 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-600">
            Flashcard study
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            {flashcardSet.documentId?.title || "Your flashcards"}
          </h1>
          <p className="mt-2 text-slate-600">
            {cards.length} {cards.length === 1 ? "card" : "cards"} in this set
          </p>
          <span
            className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              fullyReviewed
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {fullyReviewed ? "Fully reviewed" : "Not fully reviewed"}
          </span>
        </header>

        <div className="mx-auto mt-8 max-w-3xl">
          <div className="mb-3 flex items-center justify-between text-sm font-semibold text-slate-600">
            <span>
              {complete
                ? "Set complete"
                : `Card ${cardIndex + 1} of ${cards.length}`}
            </span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Flashcard set progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <div
              className="h-full rounded-full bg-orange-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          {complete ? (
            <section className="mt-6 flex min-h-[380px] flex-col items-center justify-center rounded-3xl border border-emerald-100 bg-white px-8 py-12 text-center shadow-[0_16px_50px_rgba(15,23,42,0.08)]">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Check aria-hidden="true" size={30} />
              </span>
              <h2 className="mt-6 text-2xl font-bold">Nice work!</h2>
              <p className="mt-2 text-slate-600">
                You’ve reached the end of this flashcard set.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCardIndex(0);
                  setShowAnswer(false);
                  setComplete(false);
                }}
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-orange-600"
              >
                <RotateCcw aria-hidden="true" size={17} />
                Study again
              </button>
            </section>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCardClick}
                disabled={reviewingCard}
                aria-label={
                  showAnswer
                    ? "Show question again"
                    : "Reveal answer"
                }
                aria-expanded={showAnswer}
                aria-busy={reviewingCard}
                className={`mt-6 flex min-h-[380px] w-full flex-col items-center justify-center rounded-3xl border p-8 text-center shadow-[0_16px_50px_rgba(15,23,42,0.08)] transition duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 disabled:cursor-wait sm:p-12 ${
                  showAnswer
                    ? "border-orange-200 bg-gradient-to-br from-orange-50 to-white"
                    : "border-slate-200 bg-white hover:border-orange-200 hover:shadow-[0_20px_60px_rgba(249,115,22,0.12)]"
                }`}
              >
                <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-orange-700">
                  {showAnswer ? (
                    <>
                      <Sparkles aria-hidden="true" size={14} />
                      Answer
                    </>
                  ) : (
                    "Question"
                  )}
                </span>
                <span className="mt-8 max-w-2xl whitespace-pre-wrap text-2xl font-semibold leading-relaxed text-slate-900 sm:text-3xl">
                  {showAnswer ? currentCard.answer : currentCard.question}
                </span>
                <span className="mt-8 text-sm font-medium text-slate-500">
                  {showAnswer
                    ? "Click the card to see the question"
                    : "Click the card to reveal the answer"}
                </span>
              </button>

              {reviewingCard && (
                <p className="mt-3 text-center text-sm text-slate-500" role="status">
                  Saving your review…
                </p>
              )}
              {reviewError && (
                <div
                  role="alert"
                  className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <span>{reviewError}</span>
                  <button
                    type="button"
                    onClick={markCardReviewed}
                    disabled={reviewingCard}
                    className="font-semibold underline underline-offset-2 disabled:opacity-50"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => goToCard(cardIndex - 1)}
                  disabled={cardIndex === 0 || reviewingCard}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden="true" size={18} />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (cardIndex === cards.length - 1) {
                      setComplete(true);
                    } else {
                      goToCard(cardIndex + 1);
                    }
                  }}
                  disabled={!showAnswer || reviewingCard || Boolean(reviewError)}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cardIndex === cards.length - 1 ? "Finish set" : "Next card"}
                  <ChevronRight aria-hidden="true" size={18} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
};

export default FlashcardsPage;
