import { createContext, useContext, useEffect, useState } from "react";
import {
  ENDPOINTS,
  apiFetch,
  clearLegacyToken,
} from "../config/api";
import {
  firebaseSignOut,
  loginWithEmail,
  loginWithGoogle as googleLogin,
  registerWithEmail,
} from "../lib/firebaseAuth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Al cargar la página, limpia cualquier token legado en localStorage y valida la cookie HttpOnly
  useEffect(() => {
    clearLegacyToken();
    apiFetch(ENDPOINTS.AUTH_ME)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const applySession = ({ user }) => {
    setUser(user);
    return user;
  };

  const login = async (correo, password) =>
    applySession(await loginWithEmail(correo, password));

  const register = async (nombre, correo, password) =>
    applySession(await registerWithEmail(nombre, correo, password));

  const loginWithGoogle = async () => {
    const data = await googleLogin();
    return data ? applySession(data) : null;
  };

  const logout = () => {
    apiFetch(ENDPOINTS.AUTH_LOGOUT, { method: "POST" }).catch(() => {});
    clearLegacyToken();
    setUser(null);
    firebaseSignOut();
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, loginWithGoogle, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);