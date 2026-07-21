import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { api, clearToken, setToken, type User } from "../api/client";

interface AuthState {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

const USER_KEY = "beatgpt.user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const value = useMemo<AuthState>(
    () => ({
      user,
      login: async (username, password) => {
        const res = await api.login(username, password);
        setToken(res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        setUser(res.user);
      },
      register: async (username, password) => {
        const res = await api.register(username, password);
        setToken(res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        setUser(res.user);
      },
      logout: () => {
        clearToken();
        localStorage.removeItem(USER_KEY);
        setUser(null);
      },
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
