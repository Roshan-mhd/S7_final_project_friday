import { useCallback, useEffect, useState } from "react";
import AuthContext from "./AuthContext";
import authService from "../services/authService";

const readStoredUser = () => {
  if (!localStorage.getItem("token")) {
    return null;
  }
  try {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  } catch (error) {
    console.warn("Could not read the saved user session.", error);
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );
  const [authError, setAuthError] = useState("");

  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setIsAuthenticated(false);
    setAuthError("");
  }, []);

  const verifySession = useCallback(() => {
    const cachedUser = readStoredUser();

    return authService
      .getProfile()
      .then((response) => {
        const verifiedUser = response.data;
        if (!verifiedUser) {
          throw new Error("The server returned an invalid user profile.");
        }

        localStorage.setItem("user", JSON.stringify(verifiedUser));
        setUser(verifiedUser);
        setIsAuthenticated(true);
      })
      .catch((error) => {
        if (error.statusCode === 401 || error.response?.status === 401) {
          clearSession();
        } else if (cachedUser) {
          setUser(cachedUser);
          setIsAuthenticated(true);
          setAuthError(
            "Could not verify your session with the server. Some actions may fail until the connection is restored.",
          );
        } else {
          clearSession();
          setAuthError(
            error.message ||
              "Could not verify your session. Please try signing in again.",
          );
        }
      })
      .finally(() => setLoading(false));
  }, [clearSession]);

  const checkAuthStatus = useCallback(() => {
    if (!localStorage.getItem("token")) {
      clearSession();
      setLoading(false);
      setAuthError("");
      return Promise.resolve();
    }

    setLoading(true);
    setAuthError("");
    return verifySession();
  }, [clearSession, verifySession]);

  useEffect(() => {
    if (localStorage.getItem("token")) {
      verifySession();
    }
  }, [verifySession]);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [clearSession]);

  const login = useCallback((userData, token) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
    setIsAuthenticated(true);
    setAuthError("");
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback(
    (updatedUserData) => {
      const newUser = { ...user, ...updatedUserData };
      localStorage.setItem("user", JSON.stringify(newUser));
      setUser(newUser);
    },
    [user],
  );

  const value = {
    user,
    loading,
    isAuthenticated,
    authError,
    login,
    logout,
    updateUser,
    checkAuthStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
