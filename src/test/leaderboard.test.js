import { describe, it, expect, beforeEach } from 'vitest';
import { computeLeaderboardRankings, applyIdempotentXP } from '../services/gameEngine';
import { getISTWeekWindow } from '../lib/timezone';
import { resetSandboxDBForTests } from '../services/backendService';

describe('CODEQUEST 2.0 — Global, Weekly (Asia/Kolkata), and Friends Leaderboards', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('strictly separates lifetime XP from current Asia/Kolkata Monday-to-Sunday weekly XP and breaks ties deterministically', () => {
    // Anchor: Wednesday 2026-12-23 12:00 IST
    const now = Date.UTC(2026, 11, 23, 6, 30, 0);
    const week = getISTWeekWindow(now);
    const db = resetSandboxDBForTests(now);

    // Clear seeded profiles/transactions to test exact deterministic ranking
    db.publicProfiles = {};
    db.users = {};
    db.xpTransactions = {};
    db.friendships = {};

    ['u_alpha', 'u_beta', 'u_gamma'].forEach((uid) => {
      db.users[uid] = { uid, username: uid, totalXP: 0 };
      db.publicProfiles[uid] = { uid, username: uid, totalXP: 0, completedLevelsCount: 2 };
    });

    // u_alpha earned 500 XP LAST week, and 20 XP THIS week (Lifetime = 520, Weekly = 20)
    applyIdempotentXP(db, {
      uid: 'u_alpha',
      sourceType: 'question',
      sourceId: 'old_q',
      amount: 500,
      now: week.startTimestampMs - 86400000, // Sunday before Monday 00:00 IST
    });
    applyIdempotentXP(db, {
      uid: 'u_alpha',
      sourceType: 'question',
      sourceId: 'new_q',
      amount: 20,
      now: week.startTimestampMs + 5000,
    });

    // u_beta earned 100 XP THIS week at t = +2000ms (Lifetime = 100, Weekly = 100)
    applyIdempotentXP(db, {
      uid: 'u_beta',
      sourceType: 'question',
      sourceId: 'b_q1',
      amount: 100,
      now: week.startTimestampMs + 2000,
    });

    // u_gamma ALSO earned 100 XP THIS week, but LATER at t = +9000ms (tie-breaker: u_beta must rank ahead of u_gamma!)
    applyIdempotentXP(db, {
      uid: 'u_gamma',
      sourceType: 'question',
      sourceId: 'g_q1',
      amount: 100,
      now: week.startTimestampMs + 9000,
    });

    // Global Board: u_alpha (520) -> u_beta (100, earlier) -> u_gamma (100, later)
    const globalBoard = computeLeaderboardRankings(db, {
      boardType: 'global',
      currentUid: 'u_gamma',
      now,
    });
    expect(globalBoard.items.map((i) => i.uid)).toEqual(['u_alpha', 'u_beta', 'u_gamma']);
    expect(globalBoard.items[0].xp).toBe(520);

    // Weekly Board: u_beta (100, earlier) -> u_gamma (100, later) -> u_alpha (20)
    const weeklyBoard = computeLeaderboardRankings(db, {
      boardType: 'weekly',
      currentUid: 'u_alpha',
      now,
    });
    expect(weeklyBoard.items.map((i) => i.uid)).toEqual(['u_beta', 'u_gamma', 'u_alpha']);
    expect(weeklyBoard.items[2].xp).toBe(20);

    // Friends Board: u_alpha is friends only with u_gamma (not u_beta)
    db.friendships.u_alpha__u_gamma = {
      id: 'u_alpha__u_gamma',
      requesterUid: 'u_alpha',
      recipientUid: 'u_gamma',
      status: 'accepted',
    };
    const friendsWeekly = computeLeaderboardRankings(db, {
      boardType: 'friends',
      friendsScope: 'weekly',
      currentUid: 'u_alpha',
      now,
    });
    expect(friendsWeekly.items.map((i) => i.uid)).toEqual(['u_gamma', 'u_alpha']);

    // Pagination still returns currentUserEntry even when user is on page 2
    const paged = computeLeaderboardRankings(db, {
      boardType: 'weekly',
      currentUid: 'u_alpha',
      page: 1,
      pageSize: 2,
      now,
    });
    expect(paged.items).toHaveLength(2);
    expect(paged.currentUserEntry.uid).toBe('u_alpha');
    expect(paged.currentUserEntry.rank).toBe(3);
  });
});
