import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearAvatarUrlCache,
} from '../services/avatarStorageService';
import {
  subscribeToAuthChanges,
  registerAccount,
  loginWithEmail,
  loginWithGoogle,
  requestPasswordReset,
  requestEmailVerification,
  logoutAccount,
  updatePermittedUserProfile,
  fetchLearnerSnapshot,
} from '../services/backendService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [celebrationQueue, setCelebrationQueue] = useState([]);

  const pushToast = useCallback((message, type = 'info', durationMs = 4500) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (durationMs > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    }
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const enqueueBadgeCelebrations = useCallback((badges = []) => {
    if (!Array.isArray(badges) || badges.length === 0) return;
    setCelebrationQueue((prev) => [...prev, ...badges]);
  }, []);

  const shiftBadgeCelebration = useCallback(() => {
    setCelebrationQueue((prev) => prev.slice(1));
  }, []);

  const refreshSnapshot = useCallback(async (targetUid) => {
    const activeUid = targetUid || user?.uid;
    if (!activeUid) {
      setSnapshot(null);
      return null;
    }
    const data = await fetchLearnerSnapshot(activeUid);
    setSnapshot(data);
    if (data?.profile) {
      setUser((prev) => (prev ? { ...prev, ...data.profile } : data.profile));
    }
    return data;
  }, [user?.uid]);

  useEffect(() => {
    let lastUid = null;
    const unsubscribe = subscribeToAuthChanges(async (authUser) => {
      const nextUid = authUser?.uid || null;
      // Clear cached Object URLs whenever switching accounts or signing out so previous photos never linger
      if (lastUid && lastUid !== nextUid) {
        clearAvatarUrlCache(lastUid);
      }
      lastUid = nextUid;
      setUser(authUser);
      if (authUser?.uid) {
        try {
          const data = await fetchLearnerSnapshot(authUser.uid);
          setSnapshot(data);
        } catch (err) {
          console.error('[CODEQUEST] Snapshot error:', err);
        }
      } else {
        setSnapshot(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const register = async (form) => {
    const created = await registerAccount(form);
    await refreshSnapshot(created.uid);
    pushToast(`Welcome to CODEQUEST, @${created.username}!`, 'success');
    return created;
  };

  const login = async (form) => {
    const loggedIn = await loginWithEmail(form);
    await refreshSnapshot(loggedIn.uid);
    pushToast(`Welcome back, @${loggedIn.username || 'coder'}!`, 'success');
    return loggedIn;
  };

  const googleLogin = async () => {
    const loggedIn = await loginWithGoogle();
    await refreshSnapshot(loggedIn.uid);
    pushToast('Signed in with Google!', 'success');
    return loggedIn;
  };

  const resetPassword = async (email) => {
    return requestPasswordReset(email);
  };

  const sendVerificationEmail = async (email) => {
    return requestEmailVerification(email || user?.email);
  };

  const logout = async () => {
    const prevUid = user?.uid;
    await logoutAccount();
    clearAvatarUrlCache(prevUid || null);
    setUser(null);
    setSnapshot(null);
    pushToast('Signed out safely.', 'info');
  };

  const updateProfile = async (updates, { silent = false } = {}) => {
    if (!user?.uid) throw new Error('Not signed in.');
    const updated = await updatePermittedUserProfile(user.uid, updates);
    await refreshSnapshot(user.uid);
    if (!silent) {
      pushToast('Profile settings saved!', 'success');
    }
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        snapshot,
        loading,
        register,
        login,
        googleLogin,
        resetPassword,
        sendVerificationEmail,
        logout,
        updateProfile,
        refreshSnapshot,
        toasts,
        pushToast,
        dismissToast,
        activeBadgeCelebration: celebrationQueue[0] || null,
        enqueueBadgeCelebrations,
        shiftBadgeCelebration,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
