import { createContext, useContext, useEffect, useState } from "react";
import apiClient from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("itams_user");
    if (!saved || saved === "undefined") {
      localStorage.removeItem("itams_user");
      return null;
    }
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem("itams_user");
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("itams_access_token");
    if (!token) {
      setLoading(false);
      return;
    }
    apiClient
      .get("/auth/me/")
      .then((res) => {
        setUser(res.data);
        localStorage.setItem("itams_user", JSON.stringify(res.data));
      })
      .catch(() => {
        localStorage.removeItem("itams_access_token");
        localStorage.removeItem("itams_refresh_token");
        localStorage.removeItem("itams_user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (username, password) => {
    const res = await apiClient.post("/auth/login/", { username, password });
    if (!res.data?.access || !res.data?.user) {
      throw new Error("Invalid login response from server.");
    }
    localStorage.setItem("itams_access_token", res.data.access);
    localStorage.setItem("itams_refresh_token", res.data.refresh);
    localStorage.setItem("itams_user", JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    const refresh = localStorage.getItem("itams_refresh_token");
    try {
      if (refresh) {
        await apiClient.post("/auth/logout/", { refresh });
      }
    } catch {
      // Ignore errors if token already expired
    } finally {
      localStorage.removeItem("itams_access_token");
      localStorage.removeItem("itams_refresh_token");
      localStorage.removeItem("itams_user");
      setUser(null);
    }
  };

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider value={{ user, isAdmin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
