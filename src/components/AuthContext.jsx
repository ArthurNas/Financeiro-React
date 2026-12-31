import { useState, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import { AuthContext } from '../hooks/useAuth';

function extrairUsuarioDoToken(token) {
  if (!token) return null;
  try {
    const decoded = jwtDecode(token);
    const isExpired = decoded.exp * 1000 < Date.now();
    if (isExpired) {
      localStorage.removeItem('token');
      return null;
    }
    return {
      id: decoded.id,
      role: decoded.role,
      nome: decoded.sub,
    };
  } catch {
    localStorage.removeItem('token');
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => extrairUsuarioDoToken(localStorage.getItem('token')));
  const loading = false;

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    sessionStorage.clear();
    setUser(null);
    window.location.href = '/login';
  }, []);

  const updateUserFromToken = useCallback((token) => {
    const usuario = extrairUsuarioDoToken(token);
    setUser(usuario);
    return Boolean(usuario);
  }, []);

  return (
    <AuthContext.Provider value={{ user, authenticated: !!user, loading, logout, updateUserFromToken }}>
      {children}
    </AuthContext.Provider>
  );
};
