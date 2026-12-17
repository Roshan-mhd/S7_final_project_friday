import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../../context/useAuth";
import AppLayout from "../layout/AppLayout";
import AppTimeTracker from "../common/AppTimeTracker";

const ProtectedRoute = () => {
  const { isAuthenticated, loading, authError, checkAuthStatus } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <p className="text-sm font-medium text-slate-600">Loading your account…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppLayout>
      <AppTimeTracker />
      {authError && (
        <div
          className="mx-auto mt-4 flex max-w-7xl items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          <p>{authError}</p>
          <button
            type="button"
            className="shrink-0 font-semibold underline"
            onClick={checkAuthStatus}
          >
            Retry
          </button>
        </div>
      )}
      <Outlet />
    </AppLayout>
  );
};

export default ProtectedRoute;
