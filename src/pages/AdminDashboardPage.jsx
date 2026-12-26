import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  BookOpen,
  Award,
  Flag,
  Plus,
  Sparkles,
  Terminal,
  Layers,
  Trophy,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, StatCard, Tabs } from '../components/ui/DesignSystem';
import { ProfileAvatar } from '../components/avatar/ProfileAvatar';
import { XP_REWARDS, LEVEL_PASS_THRESHOLD } from '../lib/constants';
import {
  getAllLanguages,
  getUnitsForLanguage,
  getPublishedLevelsForLanguage,
} from '../data/curriculum';
import {
  fetchAdminOverview,
  adminCreateCustomLanguage,
  adminCreateCustomUnit,
  adminCreateCustomLevel,
  adminCreateCustomQuestion,
  adminUpsertBadge,
  adminAttachLessonVideo,
  adminSetCurriculumStatus,
} from '../services/backendService';
import {
  fetchAdminTournamentAnalytics,
  adminUpsertTournament,
  adminAddTournamentQuestion,
  adminUpdateTournamentControls,
} from '../services/tournamentService';

export default function AdminDashboardPage() {
  const { user, pushToast } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  const allLanguages = getAllLanguages();
  const totalPublishedExercises = allLanguages.reduce(
    (sum, l) => sum + (l.exercisesCount || 0),
    0
  );
  const totalPublishedUnits = allLanguages.reduce(
    (sum, l) => sum + (l.unitsCount || 0),
    0
  );
  const totalPublishedLevels = allLanguages.reduce(
    (sum, l) => sum + (l.levelsCount || 0),
    0
  );

  // Add Question Form (dynamic across ANY language & level!)
  const [qLangId, setQLangId] = useState('c');
  const qAvailableLevels = getPublishedLevelsForLanguage(qLangId, { includeDrafts: true });
  const [qLevelId, setQLevelId] = useState(qAvailableLevels[0]?.id || 'c_level_01');
  const [qType, setQType] = useState('mcq');
  const [qDifficulty, setQDifficulty] = useState('medium');
  const [qPrompt, setQPrompt] = useState('');
  const [qSnippet, setQSnippet] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qHint, setQHint] = useState('');
  const [qExplanation, setQExplanation] = useState('');

  // Add Dynamic Unit Form
  const [uLangId, setULangId] = useState('c');
  const [uId, setUId] = useState('');
  const [uOrder, setUOrder] = useState(10);
  const [uStage, setUStage] = useState('advanced');
  const [uStatus, setUStatus] = useState('draft');
  const [uTitle, setUTitle] = useState('');
  const [uDesc, setUDesc] = useState('');

  // Add Dynamic Draft Level Form
  const [lvlLangId, setLvlLangId] = useState('c');
  const lvlUnits = getUnitsForLanguage(lvlLangId, { includeDrafts: true });
  const [lvlUnitId, setLvlUnitId] = useState(lvlUnits[0]?.id || 'c_unit_01');
  const [lvlTitle, setLvlTitle] = useState('');
  const [lvlSubtitle, setLvlSubtitle] = useState('');
  const [lvlStage, setLvlStage] = useState('advanced');
  const [lvlStatus, setLvlStatus] = useState('draft');

  // Add Language Form
  const [langId, setLangId] = useState('');
  const [langName, setLangName] = useState('');
  const [langTagline, setLangTagline] = useState('');
  const [langIcon, setLangIcon] = useState('🦀');

  // Add/Edit Badge Form
  const [badgeId, setBadgeId] = useState('');
  const [badgeName, setBadgeName] = useState('');
  const [badgeDesc, setBadgeDesc] = useState('');
  const [badgeIcon, setBadgeIcon] = useState('🏅');
  const [badgeCondVal, setBadgeCondVal] = useState(110);
  const [badgeBonusXP, setBadgeBonusXP] = useState(260);

  // Admin Video Attachment Form
  const [vidLevelId, setVidLevelId] = useState('c_level_01');
  const [vidYoutubeId, setVidYoutubeId] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidChannel, setVidChannel] = useState('');
  const [vidLang, setVidLang] = useState('English');

  // Admin Tournament State & Forms
  const [tournamentAdmin, setTournamentAdmin] = useState(null);
  const [tTitle, setTTitle] = useState('');
  const [tLangId, setTLangId] = useState('python');
  const [tDuration, setTDuration] = useState(45);
  const [tNegMark, setTNegMark] = useState(0.25);
  const [tPartial, setTPartial] = useState(true);
  const [tqTournamentId, setTqTournamentId] = useState('wk_py_arena_live');
  const [tqType, setTqType] = useState('mcq');
  const [tqMarks, setTqMarks] = useState(15);
  const [tqTopic, setTqTopic] = useState('Algorithms');
  const [tqPrompt, setTqPrompt] = useState('');
  const [tqOpt0, setTqOpt0] = useState('');
  const [tqOpt1, setTqOpt1] = useState('');
  const [tqOpt2, setTqOpt2] = useState('');
  const [tqOpt3, setTqOpt3] = useState('');
  const [tqCorrectIdx, setTqCorrectIdx] = useState(0);
  const [tqExplanation, setTqExplanation] = useState('');

  useEffect(() => {
    const lvls = getPublishedLevelsForLanguage(qLangId, { includeDrafts: true });
    if (lvls.length > 0 && !lvls.some((l) => l.id === qLevelId)) {
      setQLevelId(lvls[0].id);
    }
  }, [qLangId, qLevelId]);

  useEffect(() => {
    const units = getUnitsForLanguage(lvlLangId, { includeDrafts: true });
    if (units.length > 0 && !units.some((u) => u.id === lvlUnitId)) {
      setLvlUnitId(units[0].id);
    }
  }, [lvlLangId, lvlUnitId]);

  const loadAdminData = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [data, tAnalytics] = await Promise.all([
        fetchAdminOverview(user.uid),
        fetchAdminTournamentAnalytics(user.uid),
      ]);
      setOverview(data);
      setTournamentAdmin(tAnalytics);
      if (tAnalytics?.tournaments?.length && !tAnalytics.tournaments.some((t) => t.id === tqTournamentId)) {
        setTqTournamentId(tAnalytics.tournaments[0].id);
      }
    } catch (err) {
      pushToast(err?.message || 'Admin load failed.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, pushToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleCreateUnit = async (e) => {
    e.preventDefault();
    try {
      await adminCreateCustomUnit(user.uid, {
        languageId: uLangId,
        id: uId || undefined,
        order: Number(uOrder),
        stage: uStage,
        status: uStatus,
        title: uTitle,
        description: uDesc,
      });
      pushToast(`Unit "${uTitle}" saved (${uStatus})!`, 'success');
      setUId('');
      setUTitle('');
      setUDesc('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not create unit.', 'warning');
    }
  };

  const handleCreateLevel = async (e) => {
    e.preventDefault();
    try {
      await adminCreateCustomLevel(user.uid, {
        languageId: lvlLangId,
        unitId: lvlUnitId,
        stage: lvlStage,
        status: lvlStatus,
        title: lvlTitle,
        subtitle: lvlSubtitle,
        questions: [],
      });
      pushToast(`Level "${lvlTitle}" saved as ${lvlStatus}!`, 'success');
      setLvlTitle('');
      setLvlSubtitle('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not create level.', 'warning');
    }
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    try {
      await adminCreateCustomQuestion(user.uid, {
        languageId: qLangId,
        levelId: qLevelId,
        type: qType,
        difficulty: qDifficulty,
        prompt: qPrompt,
        codeSnippet: qSnippet,
        options: [qOpt0, qOpt1, qOpt2, qOpt3].filter(Boolean),
        correctIndex: Number(qCorrectIdx),
        hint: qHint,
        explanation: qExplanation,
      });
      pushToast('Verified exercise added to curriculum!', 'success');
      setQPrompt('');
      setQSnippet('');
      setQOpt0('');
      setQOpt1('');
      setQOpt2('');
      setQOpt3('');
      setQHint('');
      setQExplanation('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not create question.', 'warning');
    }
  };

  const handleCreateLanguage = async (e) => {
    e.preventDefault();
    try {
      await adminCreateCustomLanguage(user.uid, {
        id: langId,
        name: langName,
        tagline: langTagline,
        icon: langIcon,
        status: 'coming_soon',
      });
      pushToast(`Language track "${langName}" registered!`, 'success');
      setLangId('');
      setLangName('');
      setLangTagline('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not create language.', 'warning');
    }
  };

  const handleCreateBadge = async (e) => {
    e.preventDefault();
    try {
      await adminUpsertBadge(user.uid, {
        id: badgeId,
        name: badgeName,
        description: badgeDesc,
        icon: badgeIcon,
        conditionType: 'levels_completed',
        conditionValue: Number(badgeCondVal),
        bonusXP: Number(badgeBonusXP),
      });
      pushToast(`Badge "${badgeName}" saved!`, 'success');
      setBadgeId('');
      setBadgeName('');
      setBadgeDesc('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not save badge.', 'warning');
    }
  };

  const handleAttachVideo = async (e) => {
    e.preventDefault();
    try {
      await adminAttachLessonVideo(user.uid, {
        levelId: vidLevelId,
        videoId: vidYoutubeId,
        title: vidTitle,
        channelName: vidChannel,
        instructionLanguage: vidLang,
      });
      pushToast('Verified YouTube lecture attached to lesson!', 'success');
      setVidYoutubeId('');
      setVidTitle('');
      setVidChannel('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not attach video.', 'warning');
    }
  };

  const handleCreateTournament = async (e) => {
    e.preventDefault();
    try {
      await adminUpsertTournament(user.uid, {
        title: tTitle,
        languageId: tLangId,
        durationMinutes: Number(tDuration),
        negativeMarking: Number(tNegMark),
        partialScoringEnabled: Boolean(tPartial),
        lifecycleStatus: 'scheduled',
      });
      pushToast(`Tournament "${tTitle}" scheduled!`, 'success');
      setTTitle('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not create tournament.', 'warning');
    }
  };

  const handleAddTournamentQuestion = async (e) => {
    e.preventDefault();
    try {
      await adminAddTournamentQuestion(user.uid, {
        tournamentId: tqTournamentId,
        question: {
          type: tqType,
          marks: Number(tqMarks),
          topic: tqTopic,
          prompt: tqPrompt,
          options: [tqOpt0, tqOpt1, tqOpt2, tqOpt3].filter(Boolean),
          correctIndex: Number(tqCorrectIdx),
          explanation: tqExplanation,
        },
      });
      pushToast('Question added to tournament exam bank!', 'success');
      setTqPrompt('');
      setTqOpt0('');
      setTqOpt1('');
      setTqOpt2('');
      setTqOpt3('');
      setTqExplanation('');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Could not add tournament question.', 'warning');
    }
  };

  const handleTournamentPatch = async (tournamentId, patch, label) => {
    try {
      await adminUpdateTournamentControls(user.uid, { tournamentId, patch });
      pushToast(label || 'Tournament updated.', 'success');
      await loadAdminData();
    } catch (err) {
      pushToast(err?.message || 'Tournament update failed.', 'warning');
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Pill tone="emerald" className="mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> SERVER-VERIFIED RBAC ADMIN
            </Pill>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              CODEQUEST Administration Console
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Dynamically author unlimited languages, units, draft/published levels, verified exercises, badges, and inspect reports.
            </p>
          </div>

          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'overview', label: 'Overview & Users', icon: Users },
              { id: 'curriculum', label: 'Curriculum & Videos', icon: BookOpen },
              {
                id: 'tournaments',
                label: 'Tournaments',
                icon: Trophy,
                badge: tournamentAdmin?.totalTournaments || undefined,
              },
              { id: 'badges', label: 'Badges & XP', icon: Award },
              {
                id: 'reports',
                label: 'Reports & Security',
                icon: Flag,
                badge: overview?.contentReports?.length || undefined,
              },
            ]}
          />
        </div>

        {/* Dynamic Top Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            icon={Users}
            label="Registered Users"
            value={loading ? '...' : overview?.users?.length || 0}
            subtext="Active & peer accounts"
            tone="purple"
          />
          <StatCard
            icon={Sparkles}
            label="Verified XP Issued"
            value={loading ? '...' : `${overview?.totalVerifiedXP || 0} XP`}
            subtext={`${overview?.totalTransactions || 0} ledger transactions`}
            tone="emerald"
          />
          <StatCard
            icon={Layers}
            label="Published Curriculum"
            value={`${totalPublishedLevels} Levels`}
            subtext={`${totalPublishedUnits} Units • ${totalPublishedExercises} Quests`}
            tone="cyan"
          />
          <StatCard
            icon={Flag}
            label="Open Reports"
            value={overview?.contentReports?.length || 0}
            subtext="Quality review queue"
            tone="amber"
          />
        </div>

        {/* TAB 1: USERS & LEADERBOARD AUDIT */}
        {activeTab === 'overview' && (
          <Card className="space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Users &amp; Learning Progress Monitor
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                    <th className="py-2.5 px-3">Coder</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Completed Levels</th>
                    <th className="py-2.5 px-3">Streak</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3 text-right">Verified XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {(overview?.users || []).map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 px-3 font-bold">
                        <div className="flex items-center gap-2.5">
                          <ProfileAvatar profile={u.uid === user?.uid ? user : u} size="xs" shape="circle" />
                          <span>@{u.username}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-500 font-mono">{u.email}</td>
                      <td className="py-2.5 px-3 font-mono">
                        {u.completedLevelsCount} levels ({String(u.selectedLanguage || 'c').toUpperCase()})
                      </td>
                      <td className="py-2.5 px-3">🔥 {u.currentStreak}d</td>
                      <td className="py-2.5 px-3">
                        {u.isAdmin ? <Pill tone="emerald">Admin</Pill> : <Pill tone="slate">Learner</Pill>}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-quest-purple dark:text-quest-cyanLight">
                        {u.totalXP} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* TAB 2: COURSES, UNITS, LEVELS & QUESTION AUTHORING */}
        {activeTab === 'curriculum' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-12 gap-6">
              {/* Add Verified Question */}
              <Card className="lg:col-span-7 space-y-4">
                <h2 className="font-display font-bold text-lg">Add Verified Exercise to Any Level</h2>
                <form onSubmit={handleCreateQuestion} className="space-y-3 text-sm">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <select
                      value={qLangId}
                      onChange={(e) => setQLangId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {allLanguages.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.icon} {l.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={qLevelId}
                      onChange={(e) => setQLevelId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {qAvailableLevels.map((l) => (
                        <option key={l.id} value={l.id}>
                          L{l.order}: {l.title} ({l.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <select
                      value={qType}
                      onChange={(e) => setQType(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="mcq">Multiple Choice (+5 XP)</option>
                      <option value="predict_output">Predict Output (+10 XP)</option>
                      <option value="find_error">Find Error (+10 XP)</option>
                    </select>
                    <select
                      value={qDifficulty}
                      onChange={(e) => setQDifficulty(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    required
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Question prompt..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <textarea
                    rows={2}
                    value={qSnippet}
                    onChange={(e) => setQSnippet(e.target.value)}
                    placeholder="Optional code snippet..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 font-mono text-xs"
                  />
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={qOpt0}
                      onChange={(e) => setQOpt0(e.target.value)}
                      placeholder="Option A (Index 0)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      required
                      value={qOpt1}
                      onChange={(e) => setQOpt1(e.target.value)}
                      placeholder="Option B (Index 1)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      required
                      value={qOpt2}
                      onChange={(e) => setQOpt2(e.target.value)}
                      placeholder="Option C (Index 2)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      required
                      value={qOpt3}
                      onChange={(e) => setQOpt3(e.target.value)}
                      placeholder="Option D (Index 3)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <select
                      value={qCorrectIdx}
                      onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value={0}>Correct: Option A</option>
                      <option value={1}>Correct: Option B</option>
                      <option value={2}>Correct: Option C</option>
                      <option value={3}>Correct: Option D</option>
                    </select>
                    <input
                      type="text"
                      value={qHint}
                      onChange={(e) => setQHint(e.target.value)}
                      placeholder="Progressive hint..."
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    placeholder="Detailed explanation..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <Button type="submit" icon={Plus}>
                    Publish Exercise
                  </Button>
                </form>
              </Card>

              {/* Register Language + Curriculum Coverage Matrix */}
              <Card className="lg:col-span-5 space-y-4">
                <h2 className="font-display font-bold text-lg">Register Programming Language</h2>
                <form onSubmit={handleCreateLanguage} className="space-y-3 text-sm">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={langId}
                      onChange={(e) => setLangId(e.target.value)}
                      placeholder="ID (e.g. rust)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      required
                      value={langName}
                      onChange={(e) => setLangName(e.target.value)}
                      placeholder="Name (Rust)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      value={langIcon}
                      onChange={(e) => setLangIcon(e.target.value)}
                      placeholder="Emoji"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={langTagline}
                    onChange={(e) => setLangTagline(e.target.value)}
                    placeholder="Track tagline..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <Button type="submit" variant="cyan" size="sm" icon={Plus}>
                    Create Language Track
                  </Button>
                </form>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Dynamic Track Status ({allLanguages.length})
                  </p>
                  {allLanguages.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-slate-50 dark:bg-navy-800">
                      <span className="truncate">
                        {l.icon} <strong>{l.name}</strong> ({l.unitsCount}U / {l.levelsCount}L)
                      </span>
                      <Pill tone={l.isCompleteCurriculumPublished ? 'emerald' : l.levelsCount > 0 ? 'cyan' : 'slate'}>
                        {l.isCompleteCurriculumPublished ? 'Full Track' : l.draftUnitsCount > 0 ? `+${l.draftUnitsCount} Draft U` : 'Draft'}
                      </Pill>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Dynamic Unit & Level Authoring (Supports Unlimited Expansion) */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="space-y-4">
                <h2 className="font-display font-bold text-lg">Create Dynamic Learning Unit</h2>
                <form onSubmit={handleCreateUnit} className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={uLangId}
                      onChange={(e) => setULangId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {allLanguages.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={uId}
                      onChange={(e) => setUId(e.target.value)}
                      placeholder="unit_id (optional)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={uOrder}
                      onChange={(e) => setUOrder(Number(e.target.value))}
                      placeholder="Order"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <select
                      value={uStage}
                      onChange={(e) => setUStage(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                    <select
                      value={uStatus}
                      onChange={(e) => setUStatus(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={uTitle}
                    onChange={(e) => setUTitle(e.target.value)}
                    placeholder="Unit title (e.g. Unit 10: Network Sockets & POSIX IPC)"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    value={uDesc}
                    onChange={(e) => setUDesc(e.target.value)}
                    placeholder="Unit description..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <Button type="submit" size="sm" icon={Plus}>
                    Save Learning Unit
                  </Button>
                </form>
              </Card>

              <Card className="space-y-4">
                <h2 className="font-display font-bold text-lg">Create Draft Level (Quality Gate: 10+ Qs to Publish)</h2>
                <form onSubmit={handleCreateLevel} className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={lvlLangId}
                      onChange={(e) => setLvlLangId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {allLanguages.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={lvlUnitId}
                      onChange={(e) => setLvlUnitId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {lvlUnits.map((u) => (
                        <option key={u.id} value={u.id}>
                          U{u.order}: {u.title} ({u.status || 'published'})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={lvlStage}
                      onChange={(e) => setLvlStage(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                    <select
                      value={lvlStatus}
                      onChange={(e) => setLvlStatus(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="draft">Draft (Authoring)</option>
                      <option value="published">Published (Needs 10+ Qs)</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={lvlTitle}
                    onChange={(e) => setLvlTitle(e.target.value)}
                    placeholder="Level title..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    value={lvlSubtitle}
                    onChange={(e) => setLvlSubtitle(e.target.value)}
                    placeholder="Level subtitle..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <Button type="submit" variant="secondary" size="sm" icon={Plus}>
                    Save Level
                  </Button>
                </form>
              </Card>
            </div>

            {/* YouTube Lecture Manager & Safe Publish/Unpublish Controls (Module 1.10) */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="space-y-4">
                <h2 className="font-display font-bold text-lg flex items-center gap-2">
                  <Youtube className="w-5 h-5 text-rose-500" />
                  Attach or Replace Verified YouTube Lecture
                </h2>
                <form onSubmit={handleAttachVideo} className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={vidLevelId}
                      onChange={(e) => setVidLevelId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {qAvailableLevels.map((l) => (
                        <option key={l.id} value={l.id}>
                          L{l.order}: {l.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      maxLength={11}
                      value={vidYoutubeId}
                      onChange={(e) => setVidYoutubeId(e.target.value)}
                      placeholder="11-char YouTube ID"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700 font-mono"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={vidTitle}
                    onChange={(e) => setVidTitle(e.target.value)}
                    placeholder="Verified lecture title..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={vidChannel}
                      onChange={(e) => setVidChannel(e.target.value)}
                      placeholder="Channel (e.g. freeCodeCamp.org)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <select
                      value={vidLang}
                      onChange={(e) => setVidLang(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="English">English</option>
                      <option value="Hindi / Hinglish">Hindi / Hinglish</option>
                    </select>
                  </div>
                  <Button type="submit" size="sm" icon={Plus}>
                    Save Video Resource
                  </Button>
                </form>
              </Card>

              <Card className="space-y-3">
                <h2 className="font-display font-bold text-lg">
                  Safe Publish / Unpublish Versioning ({qLangId.toUpperCase()})
                </h2>
                <p className="text-xs text-slate-500">
                  Toggling a unit between Published and Draft preserves 100% of existing learner progress records.
                </p>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {getUnitsForLanguage(qLangId, { includeDrafts: true }).map((unit) => {
                    const isPub = (unit.status || 'published') === 'published';
                    return (
                      <div
                        key={unit.id}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate font-semibold">{unit.title}</span>
                        <Button
                          size="xs"
                          variant={isPub ? 'secondary' : 'emerald'}
                          onClick={async () => {
                            await adminSetCurriculumStatus(user.uid, {
                              targetType: 'unit',
                              targetId: unit.id,
                              status: isPub ? 'draft' : 'published',
                            });
                            pushToast(`Unit status switched to ${isPub ? 'draft' : 'published'}.`, 'info');
                            await loadAdminData();
                          }}
                        >
                          {isPub ? 'Set Draft' : 'Publish'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2B: TOURNAMENT OPERATIONS & QUEUE ANALYTICS (Module 2.9) */}
        {activeTab === 'tournaments' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              <StatCard label="Registrations" value={tournamentAdmin?.totalRegistrations || 0} tone="purple" />
              <StatCard label="Active Exams" value={tournamentAdmin?.activeParticipants || 0} tone="cyan" />
              <StatCard label="Submissions" value={tournamentAdmin?.submittedAttempts || 0} tone="emerald" />
              <StatCard label="Pending Judge" value={tournamentAdmin?.pendingEvaluations || 0} tone="amber" />
              <StatCard label="Evaluated" value={tournamentAdmin?.completedEvaluations || 0} tone="emerald" />
              <StatCard label="Worker Errors" value={tournamentAdmin?.systemErrors || 0} tone="purple" />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="space-y-4">
                <h2 className="font-display font-bold text-lg">Schedule Weekly Coding Tournament</h2>
                <form onSubmit={handleCreateTournament} className="space-y-3 text-sm">
                  <input
                    type="text"
                    required
                    value={tTitle}
                    onChange={(e) => setTTitle(e.target.value)}
                    placeholder="Tournament title (e.g. Weekly Python DSA Sprint #16)"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={tLangId}
                      onChange={(e) => setTLangId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {['python', 'c', 'cpp', 'java', 'javascript'].map((id) => (
                        <option key={id} value={id}>
                          {id.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={10}
                      max={180}
                      value={tDuration}
                      onChange={(e) => setTDuration(Number(e.target.value))}
                      placeholder="Minutes"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <select
                      value={tNegMark}
                      onChange={(e) => setTNegMark(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value={0}>0% Neg Mark</option>
                      <option value={0.25}>-25% Neg Mark</option>
                      <option value={0.5}>-50% Neg Mark</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={tPartial}
                      onChange={(e) => setTPartial(e.target.checked)}
                    />
                    <span>Enable Partial Scoring on Multi-Select &amp; Coding Test Suites</span>
                  </label>
                  <Button type="submit" size="sm" icon={Plus}>
                    Create &amp; Schedule Tournament
                  </Button>
                </form>
              </Card>

              <Card className="space-y-4">
                <h2 className="font-display font-bold text-lg">Add Question to Tournament Exam</h2>
                <form onSubmit={handleAddTournamentQuestion} className="space-y-3 text-sm">
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={tqTournamentId}
                      onChange={(e) => setTqTournamentId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      {(tournamentAdmin?.tournaments || []).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                    <select
                      value={tqType}
                      onChange={(e) => setTqType(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value="mcq">MCQ</option>
                      <option value="predict_output">Output Prediction</option>
                    </select>
                    <input
                      type="number"
                      min={5}
                      max={100}
                      value={tqMarks}
                      onChange={(e) => setTqMarks(Number(e.target.value))}
                      placeholder="Marks"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={tqPrompt}
                    onChange={(e) => setTqPrompt(e.target.value)}
                    placeholder="Tournament question prompt..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={tqOpt0}
                      onChange={(e) => setTqOpt0(e.target.value)}
                      placeholder="Option A"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      required
                      value={tqOpt1}
                      onChange={(e) => setTqOpt1(e.target.value)}
                      placeholder="Option B"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      required
                      value={tqOpt2}
                      onChange={(e) => setTqOpt2(e.target.value)}
                      placeholder="Option C"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      required
                      value={tqOpt3}
                      onChange={(e) => setTqOpt3(e.target.value)}
                      placeholder="Option D"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={tqCorrectIdx}
                      onChange={(e) => setTqCorrectIdx(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    >
                      <option value={0}>Correct: A</option>
                      <option value={1}>Correct: B</option>
                      <option value={2}>Correct: C</option>
                      <option value={3}>Correct: D</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={tqExplanation}
                      onChange={(e) => setTqExplanation(e.target.value)}
                      placeholder="Official solution explanation..."
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <Button type="submit" size="sm" variant="secondary" icon={Plus}>
                    Add Exam Question
                  </Button>
                </form>
              </Card>
            </div>

            {/* Live Lifecycle & Result/Leaderboard Visibility Controls */}
            <Card className="space-y-3">
              <h2 className="font-display font-bold text-lg">
                Manage Active &amp; Scheduled Tournaments
              </h2>
              <div className="space-y-2.5">
                {(tournamentAdmin?.tournaments || []).map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-sm text-slate-900 dark:text-white">
                        {t.title} ({t.languageId.toUpperCase()})
                      </p>
                      <p className="text-slate-500">
                        Phase: <strong>{t.computedPhase}</strong> • {t.participantCount} Registered •{' '}
                        {t.questionCount} Questions ({t.maxScore} pts)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="xs"
                        variant="emerald"
                        onClick={() =>
                          handleTournamentPatch(t.id, { lifecycleStatus: 'live' }, 'Tournament set LIVE.')
                        }
                      >
                        Go Live
                      </Button>
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          handleTournamentPatch(t.id, { lifecycleStatus: 'postponed' }, 'Tournament postponed +24h.')
                        }
                      >
                        Postpone
                      </Button>
                      <Button
                        size="xs"
                        variant="danger"
                        onClick={() =>
                          handleTournamentPatch(t.id, { lifecycleStatus: 'cancelled' }, 'Tournament cancelled.')
                        }
                      >
                        Cancel
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          handleTournamentPatch(
                            t.id,
                            { resultsPublished: !t.resultsPublished },
                            `Answer key release ${!t.resultsPublished ? 'published' : 'sealed'}.`
                          )
                        }
                      >
                        {t.resultsPublished ? 'Seal Answers' : 'Publish Answers'}
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() =>
                          handleTournamentPatch(
                            t.id,
                            { leaderboardVisible: !t.leaderboardVisible },
                            `Leaderboard ${!t.leaderboardVisible ? 'shown' : 'hidden'}.`
                          )
                        }
                      >
                        {t.leaderboardVisible ? 'Hide Board' : 'Show Board'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* TAB 3: BADGES & AUTHORITATIVE XP TABLE */}
        {activeTab === 'badges' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6 space-y-4">
              <h2 className="font-display font-bold text-lg">Create or Update Achievement Badge</h2>
              <form onSubmit={handleCreateBadge} className="space-y-3 text-sm">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={badgeId}
                    onChange={(e) => setBadgeId(e.target.value)}
                    placeholder="badge_id"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    required
                    value={badgeName}
                    onChange={(e) => setBadgeName(e.target.value)}
                    placeholder="Badge Name"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    value={badgeIcon}
                    onChange={(e) => setBadgeIcon(e.target.value)}
                    placeholder="Icon"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={badgeDesc}
                  onChange={(e) => setBadgeDesc(e.target.value)}
                  placeholder="Unlocking condition description..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-500">Required Completed Levels</label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={badgeCondVal}
                      onChange={(e) => setBadgeCondVal(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">Bonus XP Reward</label>
                    <input
                      type="number"
                      min={5}
                      max={1000}
                      value={badgeBonusXP}
                      onChange={(e) => setBadgeBonusXP(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                </div>
                <Button type="submit" icon={Plus}>
                  Save Badge
                </Button>
              </form>
            </Card>

            <Card className="lg:col-span-6 space-y-4">
              <h2 className="font-display font-bold text-lg">Authoritative XP &amp; Progression Rules</h2>
              <div className="space-y-2 text-xs">
                {Object.entries(XP_REWARDS).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800">
                    <span className="font-mono capitalize">{key.replace(/_/g, ' ')}</span>
                    <Pill tone="emerald">+{val} XP (Idempotent)</Pill>
                  </div>
                ))}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-quest-purple/10 border border-quest-purple/25">
                  <span className="font-bold">Sequential Pass Accuracy Gate</span>
                  <Pill tone="purple">{LEVEL_PASS_THRESHOLD}% Minimum</Pill>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25">
                  <span className="font-bold">Auto Milestone Badges</span>
                  <Pill tone="cyan">Every 10 Levels (Unlimited: 10, 20...100, 110+)</Pill>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* TAB 4: CONTENT REPORTS & CUSTOM CLAIMS BOOTSTRAP GUIDE */}
        {activeTab === 'reports' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6 space-y-4">
              <h2 className="font-display font-bold text-lg">Reported Content Queue</h2>
              {(overview?.contentReports || []).length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No learner question reports pending review.</p>
              ) : (
                <div className="space-y-2.5">
                  {overview.contentReports.map((rep) => (
                    <div key={rep.id} className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span>Question: {rep.questionId} ({rep.levelId})</span>
                        <Pill tone="amber">{rep.status}</Pill>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{rep.reason}</p>
                      <p className="text-[11px] text-slate-400">Reported by @{rep.username}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="lg:col-span-6 space-y-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-emerald-500" />
                <h2 className="font-display font-bold text-lg">Initial Administrator Setup Procedure</h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Production administrator access uses server-minted <strong>Firebase Auth Custom Claims</strong> (<code className="font-mono">request.auth.token.admin == true</code>) enforced in both <code className="font-mono">firestore.rules</code> and <code className="font-mono">functions/index.js</code>. Editable frontend state or Firestore profile fields can never grant admin rights.
              </p>
              <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 font-mono text-xs overflow-x-auto">
{`# Mint admin Custom Claim via Firebase Admin SDK:
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json \\
  node functions/scripts/grantAdmin.js admin@yourdomain.com`}
              </pre>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
