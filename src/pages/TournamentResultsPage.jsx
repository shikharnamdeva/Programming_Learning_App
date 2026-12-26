import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Trophy,
  Target,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  BarChart3,
  RefreshCw,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, ProgressBar, StatCard } from '../components/ui/DesignSystem';
import { AnimatedNumber, MotionSection } from '../components/ui/MotionPrimitives';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import {
  fetchTournamentResults,
  fetchTournamentLeaderboard,
  retryPendingTournamentEvaluation,
} from '../services/tournamentService';

export default function TournamentResultsPage() {
  const { tournamentId } = useParams();
  const { user, pushToast } = useAuth();

  const [report, setReport] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState('');

  const loadResults = useCallback(async () => {
    if (!user?.uid || !tournamentId) return;
    setLoading(true);
    try {
      const [rep, board] = await Promise.all([
        fetchTournamentResults({ uid: user.uid, tournamentId }),
        fetchTournamentLeaderboard({ tournamentId, currentUid: user.uid, page: 1, pageSize: 10 }),
      ]);
      setReport(rep);
      setLeaderboard(board);
    } catch (err) {
      setError(err?.message || 'Unable to load tournament results.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, tournamentId]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleRetryCodingWorker = async () => {
    if (!user?.uid || retrying) return;
    setRetrying(true);
    try {
      await retryPendingTournamentEvaluation({ uid: user.uid, tournamentId });
      await loadResults();
      pushToast('Re-checked coding evaluation queue status.', 'info');
    } catch (err) {
      pushToast(err?.message || 'Retry failed.', 'warning');
    } finally {
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <Card className="p-8 text-center text-sm text-slate-500">
          Calculating verified tournament analytics...
        </Card>
      </AppShell>
    );
  }

  if (error || !report) {
    return (
      <AppShell>
        <Card className="p-8 text-center space-y-4 max-w-lg mx-auto">
          <h1 className="text-lg font-display font-bold">{error || 'Result Not Found'}</h1>
          <Link to="/tournaments">
            <Button>Back to Weekly Coding Arena</Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const { tournament, submission, scoreDistribution, topicBreakdown, answerReview, resultsPublished } =
    report;
  const maxDistCount = Math.max(1, ...scoreDistribution.map((b) => b.count));

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Header */}
        <MotionSection group={0} className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/tournaments"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-quest-purple mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Weekly Coding Arena
            </Link>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              {tournament.title} — Official Result Report
            </h1>
          </div>

          <Pill tone={submission.evaluationStatus === 'completed' ? 'emerald' : 'amber'}>
            {submission.evaluationStatus === 'completed'
              ? '✓ Fully Evaluated'
              : 'Objective Scored • Coding Queued for Judge0 Worker'}
          </Pill>
        </MotionSection>

        {/* Honest Pending Coding Worker Notice (Rule 5 & Module 2.6: Never fabricate final coding scores!) */}
        {submission.pendingCodingEvaluation && (
          <Card className="p-4 border-2 border-amber-500/40 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-800 dark:text-amber-200">
                  Coding Problem Queued for Isolated Judge0 Worker
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  Your objective questions are finalized below. Because <code className="font-mono">JUDGE0_API_URL</code> is not configured in this session, CODEQUEST holds your coding submission in durable queue state rather than fabricating fake test passes.
                </p>
              </div>
            </div>
            <Button
              size="xs"
              variant="secondary"
              icon={RefreshCw}
              disabled={retrying}
              onClick={handleRetryCodingWorker}
            >
              {retrying ? 'Checking...' : 'Retry Evaluation'}
            </Button>
          </Card>
        )}

        {/* Top KPI Cards */}
        <MotionSection group={1} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={Trophy}
            label="Verified Score"
            value={
              <span>
                <AnimatedNumber value={submission.totalScore} /> / {submission.maxScore}
              </span>
            }
            subtext={`Tournament Avg: ${submission.tournamentAverageScore} pts`}
            tone="purple"
          />
          <StatCard
            icon={BarChart3}
            label="Rank & Percentile"
            value={
              submission.rank
                ? `#${submission.rank} / ${submission.totalParticipantsRanked}`
                : 'Hidden by Admin'
            }
            subtext={
              submission.percentile !== null
                ? `${submission.percentile}th Percentile`
                : 'Pending leaderboard release'
            }
            tone="cyan"
          />
          <StatCard
            icon={Target}
            label="Accuracy & Breakdown"
            value={`${submission.accuracy}%`}
            subtext={`${submission.correctCount} Correct • ${submission.incorrectCount} Wrong • ${submission.unansweredCount} Skipped`}
            tone="emerald"
          />
          <StatCard
            icon={Clock}
            label="Time Used"
            value={`${Math.floor(submission.timeUsedSec / 60)}m ${submission.timeUsedSec % 60}s`}
            subtext={`Out of ${tournament.durationMinutes}m allowed`}
            tone="amber"
          />
        </MotionSection>

        {/* Visual Analytics Grid (Module 2.7) */}
        <MotionSection group={2} className="grid lg:grid-cols-2 gap-5">
          {/* 1. Candidate vs Average + Score Distribution Histogram */}
          <Card className="p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Score Distribution &amp; Benchmark Comparison
            </h2>

            <div className="space-y-3">
              <ProgressBar
                value={submission.totalScore}
                max={Math.max(1, submission.maxScore)}
                tone="purple"
                showLabel
                label={`Your Score (${submission.totalScore} / ${submission.maxScore} pts)`}
              />
              <ProgressBar
                value={submission.tournamentAverageScore}
                max={Math.max(1, submission.maxScore)}
                tone="cyan"
                showLabel
                label={`Tournament Average (${submission.tournamentAverageScore} / ${submission.maxScore} pts)`}
              />
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Cohort Score Histogram
              </p>
              <div className="grid grid-cols-5 gap-2 items-end h-28 pt-4">
                {scoreDistribution.map((b) => {
                  const heightPct = Math.max(8, Math.round((b.count / maxDistCount) * 100));
                  return (
                    <div key={b.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                        {b.count}
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full rounded-t-lg bg-gradient-to-t from-quest-purple to-quest-cyan"
                      />
                      <span className="text-[10px] text-slate-500">{b.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* 2. Topic-Wise & Question-Wise Time/Score Breakdown */}
          <Card className="p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Topic-Wise &amp; Question-Wise Performance
            </h2>

            <div className="space-y-3">
              {topicBreakdown.map((tb) => (
                <ProgressBar
                  key={tb.topic}
                  value={tb.earned}
                  max={Math.max(1, tb.maxMarks)}
                  tone="emerald"
                  showLabel
                  label={`${tb.topic}: ${tb.earned}/${tb.maxMarks} pts (${tb.timeSpentSec}s)`}
                />
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Question-Wise Marks &amp; Time Spent
              </p>
              <div className="grid gap-2">
                {answerReview.map((ar, idx) => (
                  <div
                    key={ar.questionId}
                    className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50 dark:bg-navy-800/70"
                  >
                    <span className="font-semibold">
                      Q{idx + 1} ({ar.type.replace('_', ' ')})
                    </span>
                    <span className="font-mono">
                      {ar.marksObtained}/{ar.maxMarks} pts • {ar.timeSpentSec}s
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </MotionSection>

        {/* Review Your Answers (Respects Admin `resultsPublished` Rule) */}
        <MotionSection group={3} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
              Review Your Answers
            </h2>
            {!resultsPublished && (
              <Pill tone="amber">
                <Lock className="w-3.5 h-3.5" /> Official Answer Key Sealed Until Contest Publication
              </Pill>
            )}
          </div>

          <div className="space-y-4">
            {answerReview.map((item, idx) => (
              <Card key={item.questionId} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="purple">Q{idx + 1}</Pill>
                    <Pill tone="cyan">{item.conceptTag}</Pill>
                    <Pill
                      tone={
                        item.status === 'correct'
                          ? 'emerald'
                          : item.status === 'partial'
                          ? 'amber'
                          : item.status === 'pending_judge_worker'
                          ? 'amber'
                          : item.status === 'unanswered'
                          ? 'slate'
                          : 'rose'
                      }
                    >
                      {item.status === 'correct' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                        </>
                      ) : item.status === 'incorrect' ? (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Incorrect
                        </>
                      ) : (
                        String(item.status).replace(/_/g, ' ').toUpperCase()
                      )}
                    </Pill>
                  </div>
                  <span className="text-xs font-mono font-bold">
                    {item.marksObtained} / {item.maxMarks} Marks • {item.timeSpentSec}s
                  </span>
                </div>

                <p className="text-sm font-bold text-slate-900 dark:text-white">{item.prompt}</p>

                {item.type === 'coding' ? (
                  <div className="space-y-2">
                    <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto max-h-48">
                      <code>{item.submittedAnswer || '// Not attempted'}</code>
                    </pre>
                    {item.codingSummary && (
                      <p className="text-xs text-amber-600 dark:text-amber-300 font-semibold">
                        Evaluation Status: {item.codingSummary}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200 dark:border-slate-700">
                      <span className="text-slate-500 block mb-0.5">Your Submitted Answer:</span>
                      <strong>{item.submittedAnswer}</strong>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/25">
                      <span className="text-slate-500 block mb-0.5">Official Answer:</span>
                      <strong>
                        {resultsPublished
                          ? item.correctAnswer
                          : 'Withheld until administrator publishes official keys'}
                      </strong>
                    </div>
                  </div>
                )}

                {resultsPublished && item.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-navy-800/60 p-3 rounded-xl">
                    <strong>Explanation: </strong>
                    {item.explanation}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </MotionSection>

        {/* Top Standings Preview */}
        {leaderboard?.leaderboardVisible && leaderboard.entries.length > 0 && (
          <Card className="p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Tournament Leaderboard (Top Performers)
            </h2>
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {leaderboard.entries.map((entry) => (
                <div
                  key={entry.uid}
                  className={`py-2.5 px-2 flex items-center justify-between text-xs sm:text-sm ${
                    entry.isCurrentUser ? 'bg-quest-purple/10 rounded-xl font-bold' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 font-mono font-bold text-slate-500">#{entry.rank}</span>
                    <ProfileAvatar profile={entry} size="xs" shape="circle" />
                    <span>@{entry.username}</span>
                  </div>
                  <span className="font-mono font-bold text-quest-purple dark:text-quest-cyanLight">
                    {entry.totalScore} / {entry.maxScore} pts
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
