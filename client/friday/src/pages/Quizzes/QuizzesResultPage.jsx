import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import quizService from "../../services/quizService";

const QuizzesResultPage = () => {
  const { id } = useParams();
  const [loadState, setLoadState] = useState({
    id: null,
    result: null,
    error: "",
  });

  useEffect(() => {
    let active = true;

    quizService
      .getQuizResults(id)
      .then((response) => {
        const result = response?.data;
        if (!result?.quiz?.id || !Array.isArray(result.results)) {
          throw new Error("The server returned an invalid quiz result.");
        }
        if (active) setLoadState({ id, result, error: "" });
      })
      .catch((error) => {
        if (active) {
          setLoadState({
            id,
            result: null,
            error:
              error.error ||
              error.message ||
              "Could not load this quiz result.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const loading = loadState.id !== id;
  const result = loadState.id === id ? loadState.result : null;
  const quiz = result?.quiz;
  const questions = result?.results ?? [];
  const correctCount = questions.filter((question) => question.isCorrect).length;
  const documentId =
    typeof quiz?.document === "object"
      ? quiz.document?._id
      : quiz?.document;
  const backPath = documentId ? `/documents/${documentId}` : "/documents";

  if (loading) {
    return (
      <main
        className="flex min-h-[60vh] items-center justify-center text-slate-600"
        role="status"
      >
        <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
        Loading quiz results…
      </main>
    );
  }

  if (loadState.error || !result) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          {loadState.error || "Quiz result not found."}
        </p>
        <Link
          to={backPath}
          className="mt-5 inline-flex items-center gap-2 font-semibold text-orange-700 hover:text-orange-800"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to document
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 text-sm font-semibold text-orange-700 hover:text-orange-800"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to document
        </Link>

        <header className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">
            Quiz results
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{quiz.title}</h1>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-4xl font-bold text-teal-700">
                {quiz.score}%
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {correctCount} of {quiz.totalQuestions} correct
              </p>
            </div>
            {quiz.completedAt && (
              <time
                dateTime={new Date(quiz.completedAt).toISOString()}
                className="text-sm text-slate-500"
              >
                Completed{" "}
                {new Date(quiz.completedAt).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </time>
            )}
          </div>
        </header>

        <section aria-label="Answers and explanations" className="mt-5 space-y-4">
          {questions.map((item, index) => {
            const status = item.isCorrect
              ? "Correct"
              : item.selectedAnswer
                ? "Incorrect"
                : "Not answered";

            return (
              <article
                key={item.questionIndex}
                className={`rounded-3xl border bg-white p-5 shadow-sm sm:p-7 ${
                  item.isCorrect ? "border-emerald-200" : "border-rose-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                      {index + 1}
                    </span>
                    <h2 className="pt-1 font-semibold leading-6">
                      {item.question}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
                      item.isCorrect ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {item.isCorrect ? (
                      <CheckCircle2 aria-hidden="true" size={16} />
                    ) : (
                      <XCircle aria-hidden="true" size={16} />
                    )}
                    {status}
                  </span>
                </div>

                <ul className="mt-5 space-y-2">
                  {item.options.map((option, optionIndex) => {
                    const isCorrectOption = option === item.correctedAnswer;
                    const isSelected = option === item.selectedAnswer;
                    const optionClass = isCorrectOption
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : isSelected
                        ? "border-rose-300 bg-rose-50 text-rose-900"
                        : "border-slate-200 text-slate-700";

                    return (
                      <li
                        key={`${optionIndex}-${option}`}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm ${optionClass}`}
                      >
                        <span>{option}</span>
                        <span className="text-xs font-semibold">
                          {isCorrectOption
                            ? isSelected
                              ? "Your answer · Correct"
                              : "Correct answer"
                            : isSelected
                              ? "Your answer"
                              : ""}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {!item.selectedAnswer && (
                  <p className="mt-3 text-sm text-rose-700">
                    You did not answer this question.
                  </p>
                )}
                {item.explanation && (
                  <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Explanation:{" "}
                    </span>
                    {item.explanation}
                  </p>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
};

export default QuizzesResultPage;
