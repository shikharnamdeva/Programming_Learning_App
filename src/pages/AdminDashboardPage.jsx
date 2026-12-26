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
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Button, Card, Pill, StatCard, Tabs } from '../components/ui/DesignSystem';
import { XP_REWARDS, LEVEL_PASS_THRESHOLD } from '../lib/constants';
import { getAllLanguages, getLevelsForUnit } from '../data/curriculum';
import {
  fetchAdminOverview,
  adminCreateCustomQuestion,
  adminCreateCustomLanguage,
  adminUpsertBadge,
} from '../services/backendService';

export default function AdminDashboardPage() {
  const { user, pushToast } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  // Add Question Form
  const levels = getLevelsForUnit('c', 'c_unit_01');
  const [qLevelId, setQLevelId] = useState(levels[0]?.id || 'c_level_01');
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
  const [badgeCondVal, setBadgeCondVal] = useState(3);
  const [badgeBonusXP, setBadgeBonusXP] = useState(40);

  const loadAdminData = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const data = await fetchAdminOverview(user.uid);
      setOverview(data);
    } catch (err) {
      pushToast(err?.message || 'Admin load failed.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, pushToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    try {
      await adminCreateCustomQuestion(user.uid, {
        languageId: 'c',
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
      pushToast('Question added to curriculum!', 'success');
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

  const allLanguages = getAllLanguages();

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
              Manage programming languages, levels, verified exercises, badges, learner progress, and content reports.
            </p>
          </div>

          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'overview', label: 'Overview & Users', icon: Users },
              { id: 'curriculum', label: 'Courses & Questions', icon: BookOpen },
              { id: 'badges', label: 'Badges & XP Rules', icon: Award },
              {
                id: 'reports',
                label: 'Reports & Security',
                icon: Flag,
                badge: overview?.contentReports?.length || undefined,
              },
            ]}
          />
        </div>

        {/* Top Metrics */}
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
            icon={BookOpen}
            label="C Exercises Live"
            value={110 + (overview?.customQuestions?.length || 0)}
            subtext="10 Levels + 10 Code Labs"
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
                    <th className="py-2.5 px-3">Levels</th>
                    <th className="py-2.5 px-3">Streak</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3 text-right">Verified XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {(overview?.users || []).map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 px-3 font-bold">
                        {u.avatarEmoji} @{u.username}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-500 font-mono">{u.email}</td>
                      <td className="py-2.5 px-3">{u.completedLevelsCount}/10</td>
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

        {/* TAB 2: COURSES & QUESTION AUTHORING */}
        {activeTab === 'curriculum' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 space-y-4">
              <h2 className="font-display font-bold text-lg">Add Verified Exercise to Level</h2>
              <form onSubmit={handleCreateQuestion} className="space-y-3 text-sm">
                <div className="grid sm:grid-cols-3 gap-3">
                  <select
                    value={qLevelId}
                    onChange={(e) => setQLevelId(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                  >
                    {levels.map((l) => (
                      <option key={l.id} value={l.id}>
                        L{l.order}: {l.title}
                      </option>
                    ))}
                  </select>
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
                  placeholder="Optional C code snippet..."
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
                  placeholder="Detailed explanation (why correct & why distractors fail)..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-slate-700"
                />
                <Button type="submit" icon={Plus}>
                  Publish Exercise
                </Button>
              </form>
            </Card>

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
                <p className="text-xs font-bold uppercase text-slate-500">Registered Tracks ({allLanguages.length})</p>
                {allLanguages.map((l) => (
                  <div key={l.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-navy-800">
                    <span>
                      {l.icon} <strong>{l.name}</strong>
                    </span>
                    <Pill tone={l.status === 'available' ? 'emerald' : 'slate'}>{l.status}</Pill>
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
                      max={200}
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
