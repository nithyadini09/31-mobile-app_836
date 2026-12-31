import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  registerUser,
  loginUser,
  logoutUser,
  restoreSession,
  updateUserProfile,
} from '../services/authService';
import {
  saveHousehold,
  getHouseholdByUser,
} from '../services/householdService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [household, setHousehold] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        const restoredUser = await restoreSession();
        if (restoredUser && mounted) {
          setUser(restoredUser);
          const hh = await getHouseholdByUser(restoredUser.id);
          if (mounted) setHousehold(hh);
        }
      } catch {
        // Session restoration failed; fall back to unauthenticated state
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  async function register(payload) {
    const newUser = await registerUser(payload);
    setUser(newUser);
    setHousehold(null);
    return newUser;
  }

  async function login(payload) {
    const loggedInUser = await loginUser(payload);
    setUser(loggedInUser);
    const hh = await getHouseholdByUser(loggedInUser.id);
    setHousehold(hh);
    return loggedInUser;
  }

  async function logout() {
    await logoutUser();
    setUser(null);
    setHousehold(null);
  }

  async function updateProfile(updates) {
    if (!user) throw new Error('No active user.');
    const updated = await updateUserProfile(user.id, updates);
    setUser(updated);
    return updated;
  }

  async function saveHouseholdProfile(householdData) {
    if (!user) throw new Error('No active user.');
    const saved = await saveHousehold(user.id, householdData);
    setHousehold(saved);
    return saved;
  }

  const value = {
    user,
    household,
    isLoading,
    isAuthenticated: Boolean(user),
    hasHousehold: Boolean(household),
    register,
    login,
    logout,
    updateProfile,
    saveHouseholdProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
