import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import useAuth from "./context/useAuth";
import LoginPage from "./pages/Auth/LoginPage";
import RegisterPage from "./pages/Auth/RegisterPage";
import NotFoundPage from "./pages/NotFoundPage";
import DocumentListPage from "./pages/Documents/DocumentListPage";
import DocumentDetailPage from "./pages/Documents/DocumentDetailPage";
import FlashcardsList from "./pages/Flashcards/FlashcardsList";
import FlashcardsPage from "./pages/Flashcards/FlashcardsPage";
import QuizzesTakePage from "./pages/Quizzes/QuizzesTakePage";
import QuizzesResultPage from "./pages/Quizzes/QuizzesResultPage";
import ProfilePage from "./pages/Profile/Profilepage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";

const PublicRoute = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
};

const RootRedirect = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
};

const LoadingScreen = () => (
  <div className="flex min-h-screen items-center justify-center" role="status">
    <p className="text-sm font-medium text-slate-600">Loading your account…</p>
  </div>
);

const App = () => (
  <Router>
    <AuthProvider>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/documents" element={<DocumentListPage />} />
          <Route path="/documents/:id" element={<DocumentDetailPage />} />
          <Route path="/flashcards" element={<FlashcardsList />} />
          <Route path="/flashcards/:id" element={<FlashcardsPage />} />
          <Route path="/quizzes/:id/take" element={<QuizzesTakePage />} />
          <Route path="/quizzes/:id/result" element={<QuizzesResultPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  </Router>
);

export default App;
