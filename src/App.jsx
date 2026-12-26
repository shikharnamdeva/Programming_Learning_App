import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { ToastContainer } from './components/ui/DesignSystem';
import { ProtectedRoute, BadgeCelebrationModal, AppShell } from './components/layout/AppShell';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';

export default function App() {
  const { user, toasts, dismissToast } = useAuth();

  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage user={user} />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppShell>
                <div className="p-6 glass-card">Loading Learner Dashboard...</div>
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <BadgeCelebrationModal />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
