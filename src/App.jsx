import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { Skeleton, ToastContainer } from './components/ui/DesignSystem';
import { ProtectedRoute, AdminRoute, BadgeCelebrationModal } from './components/layout/AppShell';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';

// Lazy-loaded feature routes for fast initial bundle delivery (Section 18)
const LearningPathPage = lazy(() => import('./pages/LearningPathPage'));
const LessonPage = lazy(() => import('./pages/LessonPage'));
const QuizArenaPage = lazy(() => import('./pages/QuizArenaPage'));
const TournamentsPage = lazy(() => import('./pages/TournamentsPage'));
const TournamentExamPage = lazy(() => import('./pages/TournamentExamPage'));
const TournamentResultsPage = lazy(() => import('./pages/TournamentResultsPage'));
const GamingPage = lazy(() => import('./pages/GamingPage'));
const CodingPlaygroundPage = lazy(() => import('./pages/CodingPlaygroundPage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 p-6">
      <div className="max-w-lg w-full space-y-4">
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  );
}

export default function App() {
  const { user, toasts, dismissToast } = useAuth();

  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage user={user} />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learn"
            element={
              <ProtectedRoute>
                <LearningPathPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lesson/:languageId/:levelId"
            element={
              <ProtectedRoute>
                <LessonPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/quiz/:languageId"
            element={
              <ProtectedRoute>
                <QuizArenaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tournaments"
            element={
              <ProtectedRoute>
                <TournamentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tournaments/:tournamentId/exam"
            element={
              <ProtectedRoute>
                <TournamentExamPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tournaments/:tournamentId/results"
            element={
              <ProtectedRoute>
                <TournamentResultsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/gaming"
            element={
              <ProtectedRoute>
                <GamingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/playground"
            element={
              <ProtectedRoute>
                <CodingPlaygroundPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/achievements"
            element={
              <ProtectedRoute>
                <AchievementsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leaderboard"
            element={
              <ProtectedRoute>
                <LeaderboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboardPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <BadgeCelebrationModal />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
