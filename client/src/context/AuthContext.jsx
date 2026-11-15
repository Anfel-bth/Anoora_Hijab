import { createContext, useContext, useEffect, useState } from "react";
import { fetchMe, loginRequest } from "../api/admin";
import { clearToken, getToken, setToken } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  // We only need to wait if a saved token has to be checked
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // On startup: is the saved token still valid?
  useEffect(() => {
    if (!getToken()) return;

    fetchMe()
      .then(setAdmin)
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const data = await loginRequest(email, password);
    setToken(data.token);
    setAdmin(data.admin);
  }

  function logout() {
    clearToken();
    setAdmin(null);
  }

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
