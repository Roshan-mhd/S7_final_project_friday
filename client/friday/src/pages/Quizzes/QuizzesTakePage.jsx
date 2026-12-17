import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import quizService from "../../services/quizService";

const QuizzesTakePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loadState, setLoadState] = useState({
    id: null,
    quiz: null,
    error: "",
  });
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let active = true;

    quizService
      .getQuizById(id)
      .then((response) => {
        const quiz = response?.data;
        if (
          !quiz?._id ||
          !Array.isArray(quiz.questions) ||
          quiz.questions.length === 0
        ) {
          throw new Error("The server returned an invalid quiz.");
        }
        if (quiz.completedAt) {
          navigate(`/quizzes/${id}/result`, { replace: true });
          return;
        }
        if (active) {
          setLoadState({ id, quiz, error: "" });
          setAnswers({});
          setSubmitError("");
        }
      })
      .catch((error) => {
        if (active) {
          setLoadState({
            id,
            quiz: null,
            error: error.error || error.message || "Could not load this quiz.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id, navigate]);

  const loading = loadState.id !== id;
  const quiz = loadState.id === id ? loadState.quiz : null;
  const questions = quiz?.questions ?? [];
  const answeredCount = Object.keys(answers).length;
  const documentId =
    typeof quiz?.documentId === "object"
      ? quiz.documentId?._id
      : quiz?.documentId;
  const backPath = documentId ? `/documents/${documentId}` : "/documents";

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    if (questions.some((_, index) => !answers[index])) {
      setSubmitError("Please answer every question before submitting.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await quizService.submitQuiz(
        id,
        questions.map((_, questionIndex) => ({
          questionIndex,
          selectedAnswer: answers[questionIndex],
        })),
      );
      if (!response?.data?.quizId) {
        throw new Error("The server returned an invalid quiz result.");
      }
      navigate(`/quizzes/${id}/result`, { replace: true });
    } catch (error) {
      setSubmitError(
        error.error || error.message || "Could not submit this quiz.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main
        className="flex min-h-[60vh] items-center justify-center text-slate-600"
        role="status"
      >
        <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
        Loading quiz…
      </main>
    );
  }

  if (loadState.error || !quiz) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          {loadState.error || "Quiz not found."}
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
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-600">
            Quiz
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{quiz.title}</h1>
          <p className="mt-2 text-sm text-slate-600">
            Choose one answer for every question. Your answers will be scored
            when you submit.
          </p>
          <p
            className="mt-4 text-sm font-medium text-slate-500"
            aria-live="polite"
          >
            {answeredCount} of {questions.length} answered
          </p>
        </header>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {questions.map((question, questionIndex) => (
            <fieldset
              key={question._id || questionIndex}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
            >
              <legend className="sr-only">
                Question {questionIndex + 1}: {question.question}
              </legend>
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-700">
                  {questionIndex + 1}
                </span>
                <h2 className="pt-1 font-semibold leading-6">
                  {question.question}
                </h2>
              </div>
              <div className="mt-5 space-y-2">
                {question.options.map((option, optionIndex) => {
                  const optionId = `question-${questionIndex}-option-${optionIndex}`;
                  const selected = answers[questionIndex] === option;
                  return (
                    <label
                      key={`${optionIndex}-${option}`}
                      htmlFor={optionId}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        selected
                          ? "border-orange-400 bg-orange-50"
                          : "border-slate-200 hover:border-orange-200 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        id={optionId}
                        type="radio"
                        name={`question-${questionIndex}`}
                        value={option}
                        checked={selected}
                        onChange={() => {
                          setAnswers((current) => ({
                            ...current,
                            [questionIndex]: option,
                          }));
                          setSubmitError("");
                        }}
                        required
                        className="mt-1 accent-orange-600"
                      />
                      <span className="text-sm leading-6 text-slate-700">
                        {option}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {submitError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {submitError}
            </p>
          )}

          <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
            <p className="text-sm text-slate-500">
              You can’t change your answers after submitting.
            </p>
            <button
              type="submit"
              disabled={submitting || answeredCount !== questions.length}
              className="inline-flex justify-center rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit and score quiz"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

export default QuizzesTakePage;
