import { useState } from "react";
import { KeyRound, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import PasswordVisibilityToggle from "../../components/auth/PasswordVisibilityToggle";
import useAuth from "../../context/useAuth";
import authService from "../../services/authService";

const getErrorMessage = (error, fallback) =>
  error.error || error.message || fallback;

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100";

const Profilepage = () => {
  const { user, updateUser } = useAuth();
  const [username, setUsername] = useState(user?.username ?? "");
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirmation: "",
  });
  const [visiblePasswords, setVisiblePasswords] = useState({
    current: false,
    next: false,
    confirmation: false,
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const handleUpdateUsername = async (event) => {
    event.preventDefault();
    if (savingUsername) return;

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      setUsernameError("Username must be at least 3 characters long.");
      return;
    }

    setUsernameError("");
    setSavingUsername(true);
    try {
      const response = await authService.updateProfile({
        username: trimmedUsername,
      });
      if (typeof response?.data?.username !== "string") {
        throw new Error("The server returned an invalid profile response.");
      }

      updateUser(response.data);
      setUsername(response.data.username);
      toast.success("Username updated.");
    } catch (error) {
      const message = getErrorMessage(error, "Could not update your username.");
      setUsernameError(message);
      toast.error(message);
    } finally {
      setSavingUsername(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (changingPassword) return;

    if (passwords.next.length < 6) {
      setPasswordError("New password must be at least 6 characters long.");
      return;
    }
    if (passwords.next !== passwords.confirmation) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setPasswordError("");
    setChangingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      setPasswords({ current: "", next: "", confirmation: "" });
      toast.success("Password updated.");
    } catch (error) {
      const message = getErrorMessage(error, "Could not update your password.");
      setPasswordError(message);
      toast.error(message);
    } finally {
      setChangingPassword(false);
    }
  };

  const renderPasswordField = (field, label, autoComplete) => (
    <div>
      <label
        htmlFor={`password-${field}`}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={`password-${field}`}
          name={`password-${field}`}
          type={visiblePasswords[field] ? "text" : "password"}
          autoComplete={autoComplete}
          required
          value={passwords[field]}
          onChange={(event) => {
            setPasswords((current) => ({
              ...current,
              [field]: event.target.value,
            }));
            setPasswordError("");
          }}
          className={`${inputClassName} pr-12`}
        />
        <PasswordVisibilityToggle
          visible={visiblePasswords[field]}
          onToggle={() =>
            setVisiblePasswords((current) => ({
              ...current,
              [field]: !current[field],
            }))
          }
        />
      </div>
    </div>
  );

  return (
    <main className="min-h-[calc(100vh-72px)] bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">
            Account
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Profile settings
          </h1>
          <p className="mt-2 text-slate-600">
            Update your username or change your password.
          </p>
          {user?.email && (
            <p className="mt-3 text-sm text-slate-500">
              Signed in as {user.email}
            </p>
          )}
        </header>

        <div className="space-y-5">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
                <UserRound aria-hidden="true" size={20} />
              </span>
              <div>
                <h2 className="text-lg font-bold">Username</h2>
                <p className="text-sm text-slate-500">
                  Your username is visible on your account.
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateUsername} className="space-y-4">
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
                  onChange={(event) => {
                    setUsername(event.target.value);
                    setUsernameError("");
                  }}
                  className={inputClassName}
                />
              </div>
              {usernameError && (
                <p role="alert" className="text-sm text-red-700">
                  {usernameError}
                </p>
              )}
              <button
                type="submit"
                disabled={
                  savingUsername ||
                  username.trim() === (user?.username ?? "")
                }
                className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingUsername ? "Saving…" : "Save username"}
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
                <KeyRound aria-hidden="true" size={20} />
              </span>
              <div>
                <h2 className="text-lg font-bold">Change password</h2>
                <p className="text-sm text-slate-500">
                  Enter your current password and choose a new one.
                </p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              {renderPasswordField(
                "current",
                "Current password",
                "current-password",
              )}
              {renderPasswordField("next", "New password", "new-password")}
              {renderPasswordField(
                "confirmation",
                "Confirm new password",
                "new-password",
              )}
              {passwordError && (
                <p role="alert" className="text-sm text-red-700">
                  {passwordError}
                </p>
              )}
              <p className="text-xs text-slate-500">
                New passwords must be at least 6 characters long.
              </p>
              <button
                type="submit"
                disabled={changingPassword}
                className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {changingPassword ? "Updating…" : "Update password"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Profilepage;
