import { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { Employee, setAuthTokenGetter } from "@workspace/api-client-react";

interface AuthContextType {
  token: string | null;
  employee: Employee | null;
  isLoading: boolean;
  login: (token: string, employee: Employee) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function ProvideAuth({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("lms_token"));
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    setAuthTokenGetter(() => tokenRef.current);
    return () => setAuthTokenGetter(null);
  }, []);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("Invalid token");
      })
      .then((data) => {
        setEmployee(data);
        setIsLoading(false);
      })
      .catch(() => {
        setToken(null);
        setEmployee(null);
        localStorage.removeItem("lms_token");
        setIsLoading(false);
      });
  }, [token]);

  const login = (newToken: string, newEmployee: Employee) => {
    localStorage.setItem("lms_token", newToken);
    setToken(newToken);
    setEmployee(newEmployee);
  };

  const logout = () => {
    localStorage.removeItem("lms_token");
    setToken(null);
    setEmployee(null);
  };

  return (
    <AuthContext.Provider value={{ token, employee, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export default function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within ProvideAuth");
  return context;
}
