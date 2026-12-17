import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Flame,
  Layers3,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import progressService from "../../services/progressService";

const getDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

const getRecentDays = (loginDates) => {
  const loggedInDates = new Set(loginDates);
  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(todayUtc);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const dateKey = date.toISOString().slice(0, 10);

    return {
      dateKey,
      day: date.toLocaleDateString(undefined, {
        weekday: "short",
        timeZone: "UTC",
      }),
      dayOfMonth: date.getUTCDate(),
      completed: loggedInDates.has(dateKey),
    };
  });
};

const getCalendarDays = (month) => {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDayOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const dayOfMonth = index - firstDayOffset + 1;
    if (dayOfMonth < 1 || dayOfMonth > daysInMonth) return null;

    const date = new Date(year, monthIndex, dayOfMonth);
    return { date, dateKey: getDateKey(date), dayOfMonth };
  });
};

const getLastThirtyDays = () => {
  const today = new Date();
  const start = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );
  start.setUTCDate(start.getUTCDate() - 29);

  return Array.from({ length: 30 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);
    return {
      date,
      dateKey: date.toISOString().slice(0, 10),
    };
  });
};

const LearningProgressChart = ({ days }) => {
  const maxCount = Math.max(
    1,
    ...days.map((day) => Math.max(day.documents, day.flashcardSets)),
  );
  const plotLeft = 52;
  const plotRight = 600;
  const plotWidth = plotRight - plotLeft;
  const slotWidth = plotWidth / days.length;
  const barWidth = Math.min(7, slotWidth * 0.32);
  const barGap = Math.min(2, slotWidth * 0.1);
  const xFor = (index, offset) =>
    plotLeft +
    slotWidth * index +
    (slotWidth - 2 * barWidth - barGap) / 2 +
    offset;
  const yFor = (count) => 205 - (count / maxCount) * 160;
  const maxTick = Math.ceil(maxCount);
  const middleTick = Math.floor(maxTick / 2);

  return (
    <section
      aria-labelledby="learning-progress-title"
      className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-3">
        <h2
          id="learning-progress-title"
          className="text-lg font-bold text-slate-900"
        >
          Learning progress
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Documents and flashcard sets created · last 30 days
        </p>
      </div>
      <div className="w-full">
        <svg
          viewBox="0 0 640 260"
          role="img"
          aria-label="Bar chart of daily documents and flashcard sets created over the last 30 days"
          className="block h-56 w-full"
          preserveAspectRatio="none"
        >
          {[...new Set([0, middleTick, maxTick])].map((tick) => {
            const y = 205 - (tick / maxTick) * 160;
            return (
              <g key={tick}>
                <line
                  x1="52"
                  y1={y}
                  x2="600"
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 5"
                />
                <text
                  x="38"
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400"
                  fontSize="10"
                >
                  {tick}
                </text>
              </g>
            );
          })}
          {days.map((day, index) => (
            <g key={day.dateKey}>
              <rect
                x={xFor(index, 0)}
                y={yFor(day.documents)}
                width={barWidth}
                height={(day.documents / maxCount) * 160}
                rx="2"
                fill="#f97316"
              >
                <title>
                  {day.date.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  })}
                  : {day.documents} document{day.documents === 1 ? "" : "s"}
                </title>
              </rect>
              <rect
                x={xFor(index, barWidth + barGap)}
                y={yFor(day.flashcardSets)}
                width={barWidth}
                height={(day.flashcardSets / maxCount) * 160}
                rx="2"
                fill="#6366f1"
              >
                <title>
                  {day.date.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  })}
                  : {day.flashcardSets} flashcard set
                  {day.flashcardSets === 1 ? "" : "s"}
                </title>
              </rect>
            </g>
          ))}
          {[days[0], days[14], days[29]].map((day, index) => (
            <text
              key={day.dateKey}
              x={[52, xFor(14), 600][index]}
              y="238"
              textAnchor={["start", "middle", "end"][index]}
              className="fill-slate-400"
              fontSize="10"
            >
              {day.date.toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              })}
            </text>
          ))}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
          Documents
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
          Flashcard sets
        </span>
      </div>
    </section>
  );
};

const QuizProgressChart = ({ quizzes }) => {
  const xFor = (index) =>
    quizzes.length === 1
      ? 326
      : 52 + (index * 548) / Math.max(quizzes.length - 1, 1);
  const yFor = (score) => 205 - (score / 100) * 160;
  const points = quizzes
    .map((quiz, index) => `${xFor(index)},${yFor(quiz.score)}`)
    .join(" ");

  return (
    <section
      aria-labelledby="quiz-progress-title"
      className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-3">
        <h2
          id="quiz-progress-title"
          className="text-lg font-bold text-slate-900"
        >
          Quiz progress
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Score on each completed quiz · last 30 days
        </p>
      </div>
      <div className="w-full">
        <svg
          viewBox="0 0 640 260"
          role="img"
          aria-label="Score for each completed quiz in chronological order over the last 30 days"
          className="block h-56 w-full"
          preserveAspectRatio="none"
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = 205 - (tick / 100) * 160;
            return (
              <g key={tick}>
                <line
                  x1="52"
                  y1={y}
                  x2="600"
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 5"
                />
                <text
                  x="38"
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400"
                  fontSize="10"
                >
                  {tick}
                </text>
              </g>
            );
          })}
          {quizzes.length > 1 && (
            <polyline
              points={points}
              fill="none"
              stroke="#0f766e"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {quizzes.map((quiz, index) => (
            <circle
              key={quiz._id}
              cx={xFor(index)}
              cy={yFor(quiz.score)}
              r="5"
              fill="#0f766e"
              stroke="white"
              strokeWidth="2"
            >
              <title>
                {quiz.title} ·{" "}
                {new Date(quiz.completedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
                : {quiz.score}%
              </title>
            </circle>
          ))}
          {quizzes.length === 0 && (
            <text
              x="326"
              y="128"
              textAnchor="middle"
              className="fill-slate-400"
              fontSize="13"
            >
              Complete a quiz to see your score progress
            </text>
          )}
          {quizzes.length > 1 && (
            <>
              <text
                x="52"
                y="238"
                textAnchor="start"
                className="fill-slate-400"
                fontSize="10"
              >
                Earlier attempts
              </text>
              <text
                x="600"
                y="238"
                textAnchor="end"
                className="fill-slate-400"
                fontSize="10"
              >
                Recent attempts
              </text>
            </>
          )}
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
        <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />
        Quiz score (%)
      </div>
    </section>
  );
};

const AppTimeChart = ({ days }) => {
  const maxMinutes = Math.max(
    1,
    ...days.map((day) => day.seconds / 60),
  );
  const xFor = (index) => 52 + (index * 548) / Math.max(days.length - 1, 1);
  const yFor = (minutes) => 205 - (minutes / maxMinutes) * 160;
  const points = days
    .map((day, index) => `${xFor(index)},${yFor(day.seconds / 60)}`)
    .join(" ");
  const hasUsage = days.some((day) => day.seconds > 0);

  return (
    <section
      aria-labelledby="app-time-title"
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-3">
        <h2 id="app-time-title" className="text-lg font-bold text-slate-900">
          Time spent in the app
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Active time while Friday is open and visible · last 30 days
        </p>
      </div>
      <div className="w-full">
        <svg
          viewBox="0 0 640 260"
          role="img"
          aria-label="Daily active time spent in the app over the last 30 days, measured in minutes"
          className="block h-56 w-full"
          preserveAspectRatio="none"
        >
          {[0, maxMinutes / 2, maxMinutes].map((tick, index) => {
            const y = 205 - (tick / maxMinutes) * 160;
            const label =
              tick < 1
                ? `${Math.round(tick * 60)}s`
                : `${Math.round(tick)}m`;
            return (
              <g key={`${tick}-${index}`}>
                <line
                  x1="52"
                  y1={y}
                  x2="600"
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 5"
                />
                <text
                  x="38"
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400"
                  fontSize="10"
                >
                  {label}
                </text>
              </g>
            );
          })}
          <polyline
            points={points}
            fill="none"
            stroke="#7c3aed"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {days.map((day, index) =>
            day.seconds > 0 ? (
              <circle
                key={day.dateKey}
                cx={xFor(index)}
                cy={yFor(day.seconds / 60)}
                r="3.5"
                fill="#7c3aed"
              >
                <title>
                  {day.date.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  })}
                  : {Math.floor(day.seconds / 60)}m {day.seconds % 60}s
                </title>
              </circle>
            ) : null,
          )}
          {[days[0], days[14], days[29]].map((day, index) => (
            <text
              key={day.dateKey}
              x={[52, xFor(14), 600][index]}
              y="238"
              textAnchor={["start", "middle", "end"][index]}
              className="fill-slate-400"
              fontSize="10"
            >
              {day.date.toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              })}
            </text>
          ))}
          {!hasUsage && (
            <text
              x="326"
              y="128"
              textAnchor="middle"
              className="fill-slate-400"
              fontSize="13"
            >
              Time tracking starts with your activity from now on
            </text>
          )}
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
        <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
        Active app time
      </div>
    </section>
  );
};

const DashboardPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );

  useEffect(() => {
    let active = true;

    progressService
      .getDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error ||
              requestError.response?.data?.message ||
              "Could not load your study streak. Please try again.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loginDates = dashboard?.loginDates ?? [];
  const loginDateSet = new Set(loginDates);
  const recentDays = getRecentDays(loginDates);
  const calendarDays = getCalendarDays(calendarMonth);
  const todayKey = getDateKey(new Date());
  const monthLabel = calendarMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const overview = dashboard?.overview;
  const stats = [
    { label: "Documents", value: overview?.totalDocuments, Icon: FileText },
    { label: "Flashcards", value: overview?.totalFlashcards, Icon: Layers3 },
    { label: "Quizzes", value: overview?.totalQuizzes, Icon: ClipboardCheck },
  ];
  const progressRange = getLastThirtyDays();
  const documentCounts = new Map(
    (dashboard?.learningProgress?.documents ?? []).map(({ _id, count }) => [
      _id,
      count,
    ]),
  );
  const flashcardSetCounts = new Map(
    (dashboard?.learningProgress?.flashcardSets ?? []).map(
      ({ _id, count }) => [_id, count],
    ),
  );
  const quizProgress = [...(dashboard?.quizProgress ?? [])].sort(
    (first, second) =>
      new Date(first.completedAt) - new Date(second.completedAt),
  );
  const activeTimeByDate = new Map(
    (dashboard?.dailyActiveTime ?? []).map(({ date, seconds }) => [
      date,
      seconds,
    ]),
  );
  const learningDays = progressRange.map(({ date, dateKey }) => ({
    date,
    dateKey,
    documents: documentCounts.get(dateKey) ?? 0,
    flashcardSets: flashcardSetCounts.get(dateKey) ?? 0,
  }));
  const appTimeDays = progressRange.map(({ date, dateKey }) => ({
    date,
    dateKey,
    seconds: activeTimeByDate.get(dateKey) ?? 0,
  }));
  const recentActivity = [
    ...(dashboard?.recentActivity?.documents ?? []).map((document) => ({
      id: `document-${document._id}`,
      title: document.title,
      detail: "Document accessed",
      date: document.lastAccessed,
      href: `/documents/${document._id}`,
      Icon: FileText,
    })),
    ...(dashboard?.recentActivity?.quizzes ?? []).map((quiz) => ({
      id: `quiz-${quiz._id}`,
      title: quiz.title,
      detail: quiz.completedAt
        ? `Quiz completed · ${quiz.score}%`
        : "Quiz created",
      date: quiz.completedAt || quiz.createdAt,
      href: quiz.completedAt
        ? `/quizzes/${quiz._id}/result`
        : `/quizzes/${quiz._id}/take`,
      Icon: ClipboardCheck,
    })),
  ]
    .filter((activity) => activity.date && !Number.isNaN(new Date(activity.date).getTime()))
    .sort((first, second) => new Date(second.date) - new Date(first.date))
    .slice(0, 6);

  useEffect(() => {
    if (!calendarOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setCalendarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [calendarOpen]);

  useEffect(() => {
    const updateActiveTime = (event) => {
      const { date, seconds } = event.detail;
      setDashboard((current) => {
        if (!current) return current;
        const dailyActiveTime = [...(current.dailyActiveTime ?? [])];
        const dayIndex = dailyActiveTime.findIndex((day) => day.date === date);

        if (dayIndex === -1) {
          dailyActiveTime.push({ date, seconds });
        } else {
          dailyActiveTime[dayIndex] = {
            ...dailyActiveTime[dayIndex],
            seconds: dailyActiveTime[dayIndex].seconds + seconds,
          };
        }

        return { ...current, dailyActiveTime };
      });
    };

    window.addEventListener("app:active-time-recorded", updateActiveTime);
    return () =>
      window.removeEventListener("app:active-time-recorded", updateActiveTime);
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">
            Your learning
          </p>
          <h1 className="mt-2 text-3xl font-bold">Study streak</h1>
          <p className="mt-2 text-slate-600">
            Log in each day to keep your study habit going.
          </p>
        </header>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
          >
            {error}
          </p>
        )}

        <section
          aria-label="Study streak"
          className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="rounded-2xl bg-orange-100 p-3 text-orange-600">
                <Flame aria-hidden="true" size={28} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Current streak
                </p>
                {dashboard ? (
                  <p className="mt-1 text-4xl font-bold">
                    {dashboard.overview.studyStreak}{" "}
                    <span className="text-xl font-semibold text-slate-500">
                      {dashboard.overview.studyStreak === 1 ? "day" : "days"}
                    </span>
                  </p>
                ) : loading ? (
                  <p className="mt-2 text-sm text-slate-500" aria-live="polite">
                    Loading your streak…
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">
                    Streak unavailable
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              disabled={!dashboard}
              aria-label="Open login calendar"
              title="View login calendar"
              className="rounded-xl border border-slate-200 p-3 text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarDays aria-hidden="true" size={21} />
            </button>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <CalendarDays aria-hidden="true" size={18} />
              <h2>Login history · last 7 days</h2>
            </div>
            <div className="grid grid-cols-7 gap-2 sm:gap-4">
              {recentDays.map((day) => (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center gap-2"
                  aria-label={`${day.day}, ${day.dateKey}: ${
                    day.completed ? "logged in" : "no login"
                  }`}
                >
                  <span className="text-xs text-slate-500">{day.day}</span>
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${
                      day.completed
                        ? "bg-orange-500 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {day.dayOfMonth}
                  </span>
                  <span className="sr-only">
                    {day.completed ? "Logged in" : "No login"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-label="Your learning totals"
          className="mt-5 grid grid-cols-3 gap-3 sm:gap-5"
        >
          {stats.map(({ label, value, Icon }) => (
            <article
              key={label}
              className="flex min-w-0 items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-5"
            >
              <div className="shrink-0 rounded-xl bg-orange-50 p-2 text-orange-600 sm:p-3">
                <Icon aria-hidden="true" size={20} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-slate-500 sm:text-sm">
                  {label}
                </p>
                <p className="mt-0.5 text-xl font-bold text-slate-900 sm:text-2xl">
                  {value ?? (loading ? "—" : 0)}
                </p>
              </div>
            </article>
          ))}
        </section>

        <section
          aria-label="Progress graphs"
          className="mt-8 grid gap-5 lg:grid-cols-2"
        >
          {dashboard ? (
            <>
              <LearningProgressChart days={learningDays} />
              <QuizProgressChart quizzes={quizProgress} />
            </>
          ) : (
            ["Learning progress", "Quiz progress"].map((title) => (
              <div
                key={title}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-lg font-bold">{title}</h2>
                <p className="mt-5 text-sm text-slate-500" aria-live="polite">
                  {loading ? "Loading progress…" : "Progress data is unavailable."}
                </p>
              </div>
            ))
          )}
        </section>

        <div className="mt-5">
          {dashboard ? (
            <AppTimeChart days={appTimeDays} />
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">Time spent in the app</h2>
              <p className="mt-5 text-sm text-slate-500" aria-live="polite">
                {loading ? "Loading activity time…" : "Activity time is unavailable."}
              </p>
            </div>
          )}
        </div>

        <section
          aria-labelledby="recent-activity-title"
          className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="mb-5">
            <h2
              id="recent-activity-title"
              className="text-xl font-bold text-slate-900"
            >
              Recent activity
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your latest documents and quizzes.
            </p>
          </div>

          {!dashboard && loading ? (
            <p className="py-5 text-sm text-slate-500" aria-live="polite">
              Loading recent activity…
            </p>
          ) : !dashboard ? (
            <p className="py-5 text-sm text-slate-500">
              Recent activity is unavailable.
            </p>
          ) : recentActivity.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              No recent activity yet. Your documents and quizzes will show up
              here.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentActivity.map(
                ({ id, title, detail, date, href, Icon }) => (
                  <li key={id}>
                    <Link
                      to={href}
                      className="group flex items-center gap-3 py-4 first:pt-0 last:pb-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:gap-4"
                    >
                      <span className="shrink-0 rounded-xl bg-orange-50 p-3 text-orange-600 transition group-hover:bg-orange-100">
                        <Icon aria-hidden="true" size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-orange-700">
                          {title}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {detail}
                        </span>
                      </span>
                      <time
                        dateTime={new Date(date).toISOString()}
                        className="shrink-0 text-right text-xs text-slate-500 sm:text-sm"
                      >
                        {new Date(date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year:
                            new Date(date).getFullYear() ===
                            new Date().getFullYear()
                              ? undefined
                              : "numeric",
                        })}
                      </time>
                    </Link>
                  </li>
                ),
              )}
            </ul>
          )}
        </section>
      </div>

      {calendarOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-calendar-title"
            aria-describedby="login-calendar-description"
            className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="login-calendar-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Login calendar
                </h2>
                <p
                  id="login-calendar-description"
                  className="mt-1 text-sm text-slate-500"
                >
                  Your login days are marked in orange.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCalendarOpen(false)}
                aria-label="Close login calendar"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (month) =>
                      new Date(month.getFullYear(), month.getMonth() - 1, 1),
                  )
                }
                aria-label="Previous month"
                className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <ChevronLeft aria-hidden="true" size={20} />
              </button>
              <h3 className="font-semibold text-slate-900">{monthLabel}</h3>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (month) =>
                      new Date(month.getFullYear(), month.getMonth() + 1, 1),
                  )
                }
                aria-label="Next month"
                className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <ChevronRight aria-hidden="true" size={20} />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-y-2 text-center">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                (weekday) => (
                  <span
                    key={weekday}
                    className="py-2 text-xs font-semibold text-slate-500"
                  >
                    {weekday}
                  </span>
                ),
              )}
              {calendarDays.map((day, index) =>
                day ? (
                  <span
                    key={day.dateKey}
                    aria-label={`${day.date.toLocaleDateString(undefined, {
                      dateStyle: "long",
                    })}: ${
                      loginDateSet.has(day.dateKey)
                        ? "logged in"
                        : "no login"
                    }`}
                    title={
                      loginDateSet.has(day.dateKey) ? "Logged in" : undefined
                    }
                    className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm ${
                      loginDateSet.has(day.dateKey)
                        ? "bg-orange-500 font-semibold text-white"
                        : day.dateKey === todayKey
                          ? "ring-1 ring-orange-300 font-semibold text-slate-900"
                          : "text-slate-700"
                    }`}
                  >
                    {day.dayOfMonth}
                  </span>
                ) : (
                  <span key={`empty-${index}`} aria-hidden="true" />
                ),
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default DashboardPage;
