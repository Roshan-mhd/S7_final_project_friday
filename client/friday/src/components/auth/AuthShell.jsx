import { Link } from "react-router-dom";

const SparkIcon = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
  >
    <path d="M12 2.75c.55 4.05 2.7 7.25 7.25 9.25-4.55 2-6.7 5.2-7.25 9.25-.55-4.05-2.7-7.25-7.25-9.25C9.3 10 11.45 6.8 12 2.75Z" />
  </svg>
);

const AuthShell = ({ mode, switchingMode, onSwitch, children }) => {
  const isRegister = mode === "register";
  const visualRegister =
    switchingMode === "register" ||
    (switchingMode === null && isRegister);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f5f2] p-3 sm:p-6">
      <section
        className="relative min-h-[680px] w-full max-w-[1180px] overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_24px_80px_rgba(36,29,23,0.12)]"
        aria-label={isRegister ? "Create account" : "Sign in"}
      >
        <div
          className={`absolute inset-y-0 z-10 hidden w-1/2 overflow-hidden md:block ${
            visualRegister ? "left-1/2" : "left-0"
          } transition-[left] duration-700 ease-[cubic-bezier(.77,0,.18,1)]`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(255,255,255,0.34),transparent_23%),linear-gradient(145deg,#ff8a38_0%,#f05c38_48%,#b83d6b_100%)]" />
          <div className="absolute -left-20 bottom-[-110px] h-72 w-72 rounded-full border-[44px] border-white/10" />
          <div className="absolute right-[-70px] top-[-90px] h-64 w-64 rounded-full border-[38px] border-white/10" />

          <div className="relative flex h-full flex-col justify-between p-10 lg:p-14">
            <Link
              to="/"
              className="relative z-10 w-fit text-2xl font-black tracking-tight text-white"
            >
              Friday<span className="text-white/70">.</span>
            </Link>

            <div
              className={`relative z-10 max-w-md transition-all duration-500 ${
                switchingMode ? "translate-y-3 opacity-0" : "translate-y-0 opacity-100"
              }`}
            >
              <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25">
                <SparkIcon />
              </div>
              {isRegister ? (
                <>
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-white/70">
                    One account. More momentum.
                  </p>
                  <h2 className="text-4xl font-black leading-[1.08] tracking-tight text-white lg:text-5xl">
                    Make every
                    <br />
                    study session count.
                  </h2>
                  <p className="mt-5 max-w-sm text-base leading-7 text-white/78">
                    Turn your notes into quizzes and flashcards, then keep your
                    learning streak moving.
                  </p>
                </>
              ) : (
                <>
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-white/70">
                    Welcome back
                  </p>
                  <h2 className="text-4xl font-black leading-[1.08] tracking-tight text-white lg:text-5xl">
                    Your next study
                    <br />
                    breakthrough awaits.
                  </h2>
                  <p className="mt-5 max-w-sm text-base leading-7 text-white/78">
                    Revisit your documents, refresh key concepts, and pick up
                    exactly where you left off.
                  </p>
                </>
              )}

              <div className="mt-8 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {["bg-amber-200", "bg-rose-200", "bg-sky-200"].map((color) => (
                    <span
                      key={color}
                      className={`h-9 w-9 rounded-full border-2 border-white/70 ${color}`}
                    />
                  ))}
                </div>
                <p className="text-sm font-semibold text-white/85">
                  Learn smarter, one session at a time
                </p>
              </div>
            </div>

          <div
            className={`relative z-20 text-center transition-opacity duration-300 ${
              switchingMode ? "opacity-0" : "opacity-100"
            }`}
          >
            <button
              type="button"
              onClick={() => onSwitch(isRegister ? "login" : "register")}
              className="cursor-pointer rounded-full border border-white/45 bg-white/10 px-6 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white hover:text-[#b83d6b]"
            >
              {isRegister ? "Sign in" : "Create account"}
            </button>
          </div>
          </div>
        </div>

        <div
          className={`relative z-30 w-full bg-white transition-transform duration-700 ease-[cubic-bezier(.77,0,.18,1)] md:absolute md:inset-y-0 md:left-1/2 md:w-1/2 ${
            visualRegister
              ? "md:-translate-x-full"
              : "md:translate-x-0"
          }`}
        >
          <div className="flex min-h-[680px] flex-col px-6 py-7 sm:px-10 md:px-14 md:py-10 lg:px-16">
            <Link
              to="/"
              className="w-fit text-xl font-black tracking-tight text-slate-950 md:hidden"
            >
              Friday<span className="text-[#f26b40]">.</span>
            </Link>
            <div className="auth-content-enter">{children}</div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default AuthShell;
