import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trophy,
  Clock,
  Calendar,
  Users,
  CheckCircle2,
  Play,
  BarChart3,
  ShieldCheck,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  History,
  FileCheck2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Modal, Pill, Tabs } from '../components/ui/DesignSystem';
import { MotionSection } from '../components/ui/MotionPrimitives';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import { INITIAL_LANGUAGES } from '../data/languages';
import {
  fetchTournamentsHub,
  registerForTournament,
  fetchTournamentLeaderboard,
  fetchMyTournamentHistory,
} from '../services/tournamentService';

const TOURNAMENT_LANGUAGES = [
  { id: 'all', name: 'All Languages', icon: '🌐' },
  ...INITIAL_LANGUAGES.filter((l) => ['python', 'c', 'cpp', 'java', 'javascript'].includes(l.id)),
];

function formatCountdown(targetMs, calibratedNowMs) {
  const diff = Math.max(0, Math.floor((Number(targetMs) - calibratedNowMs) / 1000));
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  const secs = diff % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TournamentsPage() {
  const navigate = useNavigate();
  const { user, pushToast } = useAuth();

  const [activeTab, setActiveTab] = useState('live'); // 'live' | 'upcoming' | 'completed' | 'registered' | 'history'
  const [langFilter, setLangFilter] = useState('all');
  const [tournaments, setTournaments] = useState([]);
  const [history, setHistory] = useState([]);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [tickNow, setTickNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);

  // Registration Modal state
  const [regModalTournament, setRegModalTournament] = useState(null);
  const [rulesConfirmed, setRulesConfirmed] = useState(false);
  const [registering, setRegistering] = useState(false);

  // Leaderboard Modal state
  const [boardModalTournament, setBoardModalTournament] = useState(null);
  const [boardData, setBoardData] = useState(null);
  const [boardPage, setBoardPage] = useState(1);

  const loadHub = useCallback(async () => {
    setLoading(true);
    try {
      const [hub, hist] = await Promise.all([
        fetchTournamentsHub({ uid: user?.uid, languageFilter: langFilter }),
        user?.uid ? fetchMyTournamentHistory(user.uid) : Promise.resolve([]),
      ]);
      setTournaments(hub.tournaments || []);
      setHistory(hist || []);
      if (hub.serverNowMs) {
        setClockOffsetMs(hub.serverNowMs - Date.now());
      }
    } catch (err) {
      pushToast(err?.message || 'Failed to load tournaments.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, langFilter, pushToast]);

  useEffect(() => {
    loadHub();
  }, [loadHub]);

  // Lightweight 1-second tick for countdown display (never mutates layout geometry)
  useEffect(() => {
    const id = setInterval(() => setTickNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const calibratedNowMs = tickNow + clockOffsetMs;

  const grouped = useMemo(() => {
    const live = tournaments.filter((t) => t.computedPhase === 'live');
    const upcoming = tournaments.filter((t) =>
      ['upcoming', 'postponed'].includes(t.computedPhase)
    );
    const completed = tournaments.filter((t) =>
      ['completed', 'cancelled'].includes(t.computedPhase)
    );
    const registered = tournaments.filter((t) => t.isRegistered);
    return { live, upcoming, completed, registered };
  }, [tournaments]);

  const visibleList =
    activeTab === 'live'
      ? grouped.live
      : activeTab === 'upcoming'
      ? grouped.upcoming
      : activeTab === 'completed'
      ? grouped.completed
      : grouped.registered;

  const openRegistrationModal = (t) => {
    setRegModalTournament(t);
    setRulesConfirmed(false);
  };

  const handleConfirmRegistration = async () => {
    if (!regModalTournament || !user?.uid || registering) return;
    setRegistering(true);
    try {
      await registerForTournament({
        uid: user.uid,
        tournamentId: regModalTournament.id,
        rulesAccepted: rulesConfirmed,
      });
      pushToast(`Registered for "${regModalTournament.title}"!`, 'success');
      setRegModalTournament(null);
      await loadHub();
    } catch (err) {
      pushToast(err?.message || 'Registration failed.', 'warning');
    } finally {
      setRegistering(false);
    }
  };

  const openLeaderboardModal = async (t, page = 1) => {
    setBoardModalTournament(t);
    setBoardPage(page);
    try {
      const data = await fetchTournamentLeaderboard({
        tournamentId: t.id,
        currentUid: user?.uid,
        page,
        pageSize: 10,
      });
      setBoardData(data);
    } catch (err) {
      pushToast(err?.message || 'Unable to load tournament leaderboard.', 'warning');
    }
  };

  const langMetaFor = (langId) =>
    INITIAL_LANGUAGES.find((l) => l.id === langId) || { name: langId, icon: '💻' };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Heading: Weekly Coding Arena (Module 2.1) */}
        <MotionSection group={0} className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Pill tone="purple">
                <Trophy className="w-3.5 h-3.5" /> COMPETITIVE TOURNAMENT ECOSYSTEM
              </Pill>
              <Pill tone="cyan">SERVER-TIMED • ISOLATED EVALUATION</Pill>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              Weekly Coding Arena
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Challenge yourself. Compete globally. Improve your coding skills.
            </p>
          </div>

          {/* Language Filters */}
          <div className="flex flex-wrap gap-1.5">
            {TOURNAMENT_LANGUAGES.map((lang) => {
              const active = langFilter === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLangFilter(lang.id)}
                  className={`cq-tap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                    active
                      ? 'border-quest-purple bg-quest-purple/15 text-quest-purple dark:text-white ring-2 ring-quest-purple/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900 text-slate-600 dark:text-slate-400 hover:border-quest-cyan/50'
                  }`}
                >
                  <span>{lang.icon}</span>
                  <span>{lang.shortName || lang.name}</span>
                </button>
              );
            })}
          </div>
        </MotionSection>

        {/* Coordinated Arena Tabs: Live Now / Upcoming / Completed / My Registered / My History */}
        <MotionSection group={1}>
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'live', label: 'Live Now', badge: grouped.live.length },
              { id: 'upcoming', label: 'Upcoming', badge: grouped.upcoming.length },
              { id: 'completed', label: 'Completed', badge: grouped.completed.length },
              { id: 'registered', label: 'My Registered', icon: FileCheck2, badge: grouped.registered.length },
              { id: 'history', label: 'My Tournament History', icon: History, badge: history.length },
            ]}
          />
        </MotionSection>

        {/* MY TOURNAMENT HISTORY VIEW (Module 2.8) */}
        {activeTab === 'history' ? (
          <MotionSection group={2}>
            <Card className="p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-5 h-5 text-quest-purple" />
                My Tournament History &amp; Performance Reports
              </h2>

              {history.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  You have not submitted any tournament examinations yet. Join a Live Now contest to earn your first official rank and analytics report!
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2.5 pr-4">Tournament</th>
                        <th className="py-2.5 pr-4">Language</th>
                        <th className="py-2.5 pr-4">Submitted</th>
                        <th className="py-2.5 pr-4">Score</th>
                        <th className="py-2.5 pr-4">Rank</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Report</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                      {history.map((h) => {
                        const lm = langMetaFor(h.languageId);
                        return (
                          <tr key={h.tournamentId}>
                            <td className="py-3 pr-4 font-bold text-slate-900 dark:text-white">
                              {h.title}
                            </td>
                            <td className="py-3 pr-4">
                              <Pill tone="cyan">
                                {lm.icon} {lm.name}
                              </Pill>
                            </td>
                            <td className="py-3 pr-4 text-slate-500">
                              {new Date(h.submittedAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-3 pr-4 font-mono font-bold text-quest-purple dark:text-quest-cyanLight">
                              {h.totalScore} / {h.maxScore}
                            </td>
                            <td className="py-3 pr-4 font-mono font-bold">
                              {h.rank ? `#${h.rank} / ${h.totalParticipants}` : 'Hidden'}
                            </td>
                            <td className="py-3 pr-4">
                              <Pill tone={h.evaluationStatus === 'completed' ? 'emerald' : 'amber'}>
                                {h.evaluationStatus === 'completed'
                                  ? 'Evaluated'
                                  : 'Coding Queued'}
                              </Pill>
                            </td>
                            <td className="py-3 text-right">
                              <Link to={`/tournaments/${h.tournamentId}/results`}>
                                <Button size="xs" variant="secondary" icon={BarChart3}>
                                  Analytics
                                </Button>
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </MotionSection>
        ) : (
          /* TOURNAMENT CARDS GRID */
          <MotionSection group={2} className="grid md:grid-cols-2 gap-5">
            {loading && tournaments.length === 0 ? (
              <Card className="p-8 text-center text-sm text-slate-500 md:col-span-2">
                Synchronizing tournament schedules with server clock...
              </Card>
            ) : visibleList.length === 0 ? (
              <Card className="p-8 text-center text-sm text-slate-500 md:col-span-2">
                No tournaments match the selected tab and language filter.
              </Card>
            ) : (
              visibleList.map((t) => {
                const lm = langMetaFor(t.languageId);
                const isLive = t.computedPhase === 'live';
                const isUpcoming = t.computedPhase === 'upcoming' || t.computedPhase === 'postponed';
                const countdownLabel = isLive
                  ? `Closes in ${formatCountdown(t.endsAt, calibratedNowMs)}`
                  : isUpcoming
                  ? `Starts in ${formatCountdown(t.startsAt, calibratedNowMs)}`
                  : 'Contest Concluded';

                return (
                  <Card
                    key={t.id}
                    interactive
                    glow={isLive}
                    className="p-5 sm:p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill
                            tone={
                              isLive
                                ? 'emerald'
                                : t.computedPhase === 'cancelled'
                                ? 'rose'
                                : isUpcoming
                                ? 'purple'
                                : 'slate'
                            }
                          >
                            {isLive
                              ? '● LIVE NOW'
                              : String(t.computedPhase).toUpperCase()}
                          </Pill>
                          <Pill tone="cyan">
                            {lm.icon} {lm.name}
                          </Pill>
                        </div>

                        {t.hasSubmitted ? (
                          <Pill tone="emerald">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Submitted
                          </Pill>
                        ) : t.isRegistered ? (
                          <Pill tone="purple">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Registered
                          </Pill>
                        ) : (
                          <Pill tone="slate">Not Registered</Pill>
                        )}
                      </div>

                      <div>
                        <h2 className="text-lg sm:text-xl font-display font-extrabold text-slate-900 dark:text-white">
                          {t.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                          {t.description}
                        </p>
                      </div>

                      {/* Key Metrics Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200/80 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500">Duration</p>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {t.durationMinutes} min
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200/80 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500">Questions</p>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {t.questionCount} Quests
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200/80 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500">Max Score</p>
                          <p className="text-xs sm:text-sm font-bold text-quest-purple dark:text-quest-cyanLight">
                            {t.maxScore} pts
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200/80 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500">Participants</p>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-quest-cyan" />
                            {t.participantCount}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-quest-purple" />
                          {new Date(t.startsAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-800 dark:text-slate-200">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          {countdownLabel}
                        </span>
                      </div>
                    </div>

                    {/* Action Row */}
                    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <Button
                        variant="ghost"
                        size="xs"
                        icon={Trophy}
                        onClick={() => openLeaderboardModal(t, 1)}
                      >
                        Leaderboard
                      </Button>

                      <div className="flex flex-wrap items-center gap-2">
                        {t.hasSubmitted ? (
                          <Link to={`/tournaments/${t.id}/results`}>
                            <Button variant="secondary" size="sm" icon={BarChart3}>
                              View Results &amp; Analytics
                            </Button>
                          </Link>
                        ) : !t.isRegistered && t.computedPhase !== 'completed' && t.computedPhase !== 'cancelled' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            icon={Sparkles}
                            onClick={() => openRegistrationModal(t)}
                          >
                            Register Free
                          </Button>
                        ) : t.isRegistered && isLive ? (
                          <Button
                            variant="emerald"
                            size="sm"
                            icon={Play}
                            onClick={() => navigate(`/tournaments/${t.id}/exam`)}
                          >
                            {t.hasActiveSession ? 'Resume Live Exam' : 'Enter Live Exam'}
                          </Button>
                        ) : t.isRegistered && isUpcoming ? (
                          <Pill tone="purple">Seat Reserved • Awaits Start</Pill>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </MotionSection>
        )}
      </div>

      {/* Registration Confirmation Modal (Module 2.2) */}
      <Modal
        open={Boolean(regModalTournament)}
        onClose={() => setRegModalTournament(null)}
        title="Tournament Registration & Candidate Instructions"
        maxWidth="max-w-lg"
      >
        {regModalTournament && (
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
              <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {regModalTournament.title}
              </h4>
              <p className="text-xs text-slate-500">
                Duration: <strong>{regModalTournament.durationMinutes} min</strong> • Max Score:{' '}
                <strong>{regModalTournament.maxScore} pts</strong> • Negative Marking:{' '}
                <strong>
                  {regModalTournament.negativeMarking > 0
                    ? `-${Math.round(regModalTournament.negativeMarking * 100)}% on wrong MCQs`
                    : 'None'}
                </strong>
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-quest-purple" />
                Official Examination Rules &amp; Eligibility
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc list-inside">
                {(regModalTournament.rules || []).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
                <li>All registered CodeQuest learners are eligible; one verified submission per account.</li>
                <li>No webcam or microphone surveillance is required; code executes inside an isolated backend sandbox.</li>
              </ul>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-purple-500/5 border border-purple-500/25 cursor-pointer">
              <input
                type="checkbox"
                checked={rulesConfirmed}
                onChange={(e) => setRulesConfirmed(e.target.checked)}
                className="mt-0.5 rounded accent-purple-600"
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                I have read and confirm the tournament schedule, negative-marking rules, and fair-play instructions.
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setRegModalTournament(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={!rulesConfirmed || registering}
                onClick={handleConfirmRegistration}
              >
                {registering ? 'Registering...' : 'Confirm Registration'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Paginated Tournament Leaderboard Modal (Module 2.8) */}
      <Modal
        open={Boolean(boardModalTournament)}
        onClose={() => {
          setBoardModalTournament(null);
          setBoardData(null);
        }}
        title={boardModalTournament ? `${boardModalTournament.title} — Standings` : 'Leaderboard'}
        maxWidth="max-w-2xl"
      >
        {!boardData ? (
          <p className="text-xs text-slate-500 py-6 text-center">Loading verified tournament standings...</p>
        ) : !boardData.leaderboardVisible ? (
          <p className="text-xs text-amber-600 dark:text-amber-300 py-6 text-center">
            Standings are temporarily hidden by the tournament administrator until evaluation concludes.
          </p>
        ) : (
          <div className="space-y-4">
            {boardData.currentUserEntry && (
              <div className="p-3 rounded-xl bg-quest-purple/10 border border-quest-purple/30 flex items-center justify-between text-xs font-bold">
                <span>Your Standing: #{boardData.currentUserEntry.rank} (@{boardData.currentUserEntry.username})</span>
                <span className="font-mono">
                  {boardData.currentUserEntry.totalScore}/{boardData.currentUserEntry.maxScore} pts
                </span>
              </div>
            )}

            <div className="divide-y divide-slate-200/80 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {boardData.entries.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No submissions recorded yet.</p>
              ) : (
                boardData.entries.map((entry) => (
                  <div
                    key={entry.uid}
                    className={`py-2.5 px-2 flex items-center justify-between gap-3 text-xs sm:text-sm ${
                      entry.isCurrentUser ? 'bg-quest-purple/10 rounded-xl font-bold' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 font-mono font-extrabold text-slate-500">
                        #{entry.rank}
                      </span>
                      <ProfileAvatar profile={entry} size="xs" shape="circle" />
                      <span className="truncate text-slate-900 dark:text-white">
                        @{entry.username}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                      <span className="text-slate-500">{Math.round(entry.timeUsedSec / 60)}m</span>
                      <span className="font-extrabold text-quest-purple dark:text-quest-cyanLight">
                        {entry.totalScore} pts
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {boardData.totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                <span>
                  Page {boardData.page} of {boardData.totalPages} ({boardData.totalEntries} candidates)
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="secondary"
                    disabled={boardPage <= 1}
                    icon={ChevronLeft}
                    onClick={() => openLeaderboardModal(boardModalTournament, boardPage - 1)}
                  >
                    Prev
                  </Button>
                  <Button
                    size="xs"
                    variant="secondary"
                    disabled={boardPage >= boardData.totalPages}
                    onClick={() => openLeaderboardModal(boardModalTournament, boardPage + 1)}
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
