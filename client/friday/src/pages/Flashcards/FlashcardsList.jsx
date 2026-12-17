import { useEffect, useState } from "react";
import { BookOpen, CalendarDays, Layers3, Star } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import flashcardService from "../../services/flashcardService";

const formatDate = (dateValue) => {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const FlashcardsList = () => {
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [updatingFavoriteSetId, setUpdatingFavoriteSetId] = useState(null);

  useEffect(() => {
    let active = true;

    flashcardService
      .getAllFlashcardSets()
      .then((response) => {
        if (!Array.isArray(response?.data)) {
          throw new Error("The server returned an invalid flashcard list.");
        }
        if (active) setSets(response.data);
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.error ||
              error.message ||
              "Could not load your flashcard sets. Please try again.",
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

      setSets((current) =>
        current.map((currentSet) =>
          currentSet._id === set._id
            ? { ...currentSet, isFavorite: response.data.isFavorite }
            : currentSet,
        ),
      );
      toast.success(
        response.data.isFavorite
          ? "Flashcard set added to favorites."
          : "Flashcard set removed from favorites.",
      );
    } catch (error) {
      toast.error(
        error.error || error.message || "Could not update favorite.",
      );
    } finally {
      setUpdatingFavoriteSetId(null);
    }
  };

  return (
    <main className="min-h-[calc(100vh-72px)] bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">
            Your library
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Flashcard sets
          </h1>
          <p className="mt-2 text-slate-600">
            All your flashcard sets, from every document, in one place.
          </p>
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
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  aria-hidden="true"
                />
              ))}
            </div>
            <p className="sr-only" role="status">
              Loading your flashcard sets…
            </p>
          </>
        ) : loadError ? null : sets.length === 0 ? (
          <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <Layers3 aria-hidden="true" size={27} />
            </span>
            <h2 className="mt-5 text-xl font-bold">No flashcard sets yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Create flashcards from one of your documents and they’ll appear
              here.
            </p>
            <Link
              to="/documents"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 font-semibold text-white transition hover:bg-orange-600"
            >
              Browse documents
            </Link>
          </section>
        ) : (
          <section
            aria-label="Your flashcard sets"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {sets.map((set) => {
              const cards = Array.isArray(set.cards) ? set.cards : [];
              const viewedCount = cards.filter(
                (card) => card.reviewCount > 0,
              ).length;
              const progress =
                cards.length > 0
                  ? Math.round((viewedCount / cards.length) * 100)
                  : 0;
              const documentTitle =
                typeof set.documentId === "object"
                  ? set.documentId?.title
                  : null;

              return (
                <article
                  key={set._id}
                  className="group flex h-full min-h-56 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                      <BookOpen aria-hidden="true" size={21} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Flashcard set
                      </p>
                      <h2 className="mt-1 truncate text-lg font-bold transition group-hover:text-orange-700">
                        <Link
                          to={`/flashcards/${set._id}`}
                          aria-label={`Study flashcards from ${documentTitle || "untitled document"}`}
                          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
                        >
                          {documentTitle || "Untitled document"}
                        </Link>
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFavoriteSet(set)}
                      disabled={Boolean(updatingFavoriteSetId)}
                      aria-label={`${set.isFavorite ? "Remove" : "Add"} ${documentTitle || "untitled document"} flashcard set ${set.isFavorite ? "from" : "to"} favorites`}
                      aria-pressed={Boolean(set.isFavorite)}
                      className={`shrink-0 rounded-lg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:cursor-wait disabled:opacity-50 ${
                        set.isFavorite
                          ? "text-amber-500 hover:bg-amber-50"
                          : "text-slate-400 hover:bg-amber-50 hover:text-amber-500"
                      }`}
                    >
                      <Star
                        aria-hidden="true"
                        size={18}
                        fill={set.isFavorite ? "currentColor" : "none"}
                      />
                    </button>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-slate-700">
                      {cards.length} {cards.length === 1 ? "card" : "cards"}
                    </span>
                    <span className="text-slate-500">
                      {viewedCount} viewed · {progress}%
                    </span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label={`Viewed cards in ${documentTitle || "flashcard set"}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                  >
                    <div
                      className="h-full rounded-full bg-orange-500 transition-[width]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays aria-hidden="true" size={14} />
                      Created {formatDate(set.createdAt)}
                    </span>
                    <Link
                      to={`/flashcards/${set._id}`}
                      className="font-semibold text-orange-700 hover:text-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
                    >
                      Study set
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
};

export default FlashcardsList;
