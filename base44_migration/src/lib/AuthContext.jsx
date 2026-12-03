// import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
// import { apiRequest } from '@/api/neonClient';
// const AuthContext = createContext(null);
// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(null);
//   const [isLoadingAuth, setIsLoadingAuth] = useState(true);
//   const [authError, setAuthError] = useState(null);
//   const checkUserAuth = useCallback(async () => {
//     const token = localStorage.getItem('stockflow_token');
//     if (!token) { setUser(null); setIsLoadingAuth(false); return null; }
//     try { const result = await apiRequest('/api/auth/me'); setUser(result.user); setAuthError(null); return result.user; }
//     catch (error) { localStorage.removeItem('stockflow_token'); setUser(null); setAuthError({ type: 'auth_required', message: error.message }); return null; }
//     finally { setIsLoadingAuth(false); }
//   }, []);
//   useEffect(() => { checkUserAuth(); }, [checkUserAuth]);
//   const login = async (email, password) => { const result = await apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); localStorage.setItem('stockflow_token', result.token); setUser(result.user); setAuthError(null); return result.user; };
//   const register = async (name, email, password) => { const result = await apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }); localStorage.setItem('stockflow_token', result.token); setUser(result.user); setAuthError(null); return result.user; };
//   const logout = () => { localStorage.removeItem('stockflow_token'); setUser(null); };
//   const navigateToLogin = () => {};
//   return <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoadingAuth, isLoadingPublicSettings: false, authError, authChecked: !isLoadingAuth, checkUserAuth, login, register, logout, navigateToLogin }}>{children}</AuthContext.Provider>;
// }
// export const useAuth = () => { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used within AuthProvider'); return value; };













import React, {
  createContext,
  useContext,
} from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  // Temporary admin user - no login required
  const user = {
    id: 'admin-001',
    name: 'Admin',
    email: 'admin@stockflow.local',
    role: 'admin',
  };

  // No authentication required
  const login = async () => user;
  const register = async () => user;
  const logout = () => {};
  const checkUserAuth = async () => user;
  const navigateToLogin = () => {};

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: true,
        isLoadingAuth: false,
        isLoadingPublicSettings: false,
        authError: null,
        authChecked: true,
        checkUserAuth,
        login,
        register,
        logout,
        navigateToLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error(
      'useAuth must be used within AuthProvider'
    );
  }

  return value;
};
