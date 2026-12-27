import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { dataService } from '../services/dataService';
import { API_URL } from '../utils/constants';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('codearena_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) sessionStorage.setItem('codearena_user', JSON.stringify(user));
    else sessionStorage.removeItem('codearena_user');
  }, [user]);

  const fetchBackendToken = async (role, rollNo, name) => {
    try {
      const endpoint = role === 'admin' ? `${API_URL}/api/auth/teacher` : `${API_URL}/api/auth/student`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rollNo, name }),
      });
      if (res.ok) {
        const data = await res.json();
        return data.token || '';
      }
    } catch {}
    return '';
  };

  const loginStudent = async (rollNo, name) => {
    setLoading(true);
    try {
      const upper = (rollNo || '').trim().toUpperCase();
      const whitelistEntry = await dataService.getWhitelistEntry(upper);
      if (!whitelistEntry) {
        throw new Error(`Roll number "${upper}" is not in the department whitelist.`);
      }

      const existingUser = await dataService.getUser(upper);
      const displayName = existingUser?.name || (name || '').trim() || whitelistEntry.name || upper;
      const token = await fetchBackendToken('student', upper, displayName);

      if (existingUser) {
        const u = { ...existingUser, rollNo: upper, token };
        setUser(u);
        return u;
      }

      const newUser = {
        rollNo: upper,
        name: displayName,
        role: 'student',
        solvedCount: 0,
        totalTime: 0,
        createdAt: new Date().toISOString(),
      };
      await dataService.saveUser(newUser);
      const authedUser = { ...newUser, token };
      setUser(authedUser);
      return authedUser;
    } finally {
      setLoading(false);
    }
  };

  const loginAdmin = async (password) => {
    setLoading(true);
    try {
      const isValid = await dataService.checkAdminPassword(password);
      if (!isValid) {
        throw new Error('Invalid admin password. Default is admin123');
      }
      const token = await fetchBackendToken('admin', 'ADMIN', 'Teacher');
      const adminUser = { rollNo: 'ADMIN', name: 'Teacher', role: 'admin', token };
      setUser(adminUser);
      return adminUser;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('codearena_user');
  };

  const authHeaders = useCallback(() => {
    return user?.token ? { Authorization: `Bearer ${user.token}` } : {};
  }, [user?.token]);

  return (
    <AuthContext.Provider value={{ user, loading, loginStudent, loginAdmin, logout, authHeaders }}>
      {children}
    </AuthContext.Provider>
  );
}
