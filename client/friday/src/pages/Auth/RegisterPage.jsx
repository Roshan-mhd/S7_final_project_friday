import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../context/useAuth";
import authService from "../../services/authService";
import AuthShell from "../../components/auth/AuthShell";
import PasswordVisibilityToggle from "../../components/auth/PasswordVisibilityToggle";

const RegisterPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [switchingMode, setSwitchingMode] = useState(null);

  const handleSwitch = (target) => {
    if (switchingMode) return;
    setSwitchingMode(target);
    window.setTimeout(() => navigate(`/${target}`, { replace: false }), 700);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await authService.register(
        username.trim(),
        email.trim(),
        password,
      );
      if (!response.token || !response.user) {
        throw new Error("The server returned an invalid registration response.");
      }
      login(response.user, response.token);
      toast.success("Your account is ready.");
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      const message =
        requestError.error ||
        requestError.message ||
        "Unable to create your account. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const form = (
    <>
        <h1 className="mt-8 text-3xl font-black tracking-tight text-slate-950 md:mt-12">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Start organizing your learning with Friday.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              minLength={3}
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#f26b40] focus:bg-white focus:ring-4 focus:ring-orange-100"
              placeholder="Choose a username"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#f26b40] focus:bg-white focus:ring-4 focus:ring-orange-100"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 pr-12 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#f26b40] focus:bg-white focus:ring-4 focus:ring-orange-100"
                placeholder="At least 6 characters"
              />
              <PasswordVisibilityToggle
                visible={showPassword}
                onToggle={() => setShowPassword((visible) => !visible)}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Use at least 6 characters.
            </p>
          </div>

          {error && (
            <p
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-slate-950 px-4 py-3.5 font-bold text-white shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-[#e85f35] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600 md:hidden">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-[#e85f35]"
          >
            Sign in
          </Link>
        </p>
    </>
  );

  return (
    <AuthShell
      mode="register"
      switchingMode={switchingMode}
      onSwitch={handleSwitch}
    >
      {form}
    </AuthShell>
  );
};

export default RegisterPage;
