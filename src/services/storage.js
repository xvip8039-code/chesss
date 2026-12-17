// localStorage ma'lumotlar qatlami (keyinchalik REST/GraphQL backendga ulashga tayyor tuzilma)

import {
  DEFAULT_BOTS,
  DEFAULT_LESSONS,
  DEFAULT_PUZZLES,
  LEVELS,
} from '../data/initialData';

const STORAGE_KEYS = {
  PROFILE: 'chess_academy_profile_v1',
  BOTS: 'chess_academy_bots_v1',
  LESSONS: 'chess_academy_lessons_v1',
  PUZZLES: 'chess_academy_puzzles_v1',
  VISITS: 'chess_academy_visits_v1',
  ADMIN_SESSION: 'chess_academy_admin_session_v1',
  ADMIN_LOGS: 'chess_academy_admin_logs_v1',
  VISIT_SESSION_FLAG: 'chess_academy_visited_session_v1',
};

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function getDefaultProfile() {
  return {
    username: "Shaxmatchi",
    xp: 0,
    streak: 1,
    lastActiveDate: getTodayStr(),
    completedLessons: [],
    completedPuzzles: [],
    stats: {
      wins: 0,
      draws: 0,
      losses: 0,
      gamesPlayed: 0,
      fastestWinMoves: null,
    },
    achievements: [],
    gameArchive: [], // { id, date, opponent, playerColor, result, movesCount, pgn, reason }
    soundEnabled: true,
  };
}

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage to'lgan yoki bloklangan holat
  }
}

export function computeLevel(xp) {
  let current = LEVELS[0];
  let next = LEVELS[1] || null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
    }
  }
  const progressPercent = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return { current, next, progressPercent };
}

export function evaluateAchievements(profile) {
  const unlocked = new Set(profile.achievements || []);
  const { stats, completedLessons, completedPuzzles, streak } = profile;

  if (stats.wins >= 1) {
    unlocked.add('first_win');
  }
  if (
    (stats.fastestWinMoves !== null && stats.fastestWinMoves <= 20) ||
    completedPuzzles.length >= 1
  ) {
    unlocked.add('fast_mate');
  }
  if (stats.gamesPlayed >= 5 || streak >= 3) {
    unlocked.add('resilient');
  }
  if (completedLessons.length >= 5 && completedPuzzles.length >= 3) {
    unlocked.add('winter_spirit');
  }

  return Array.from(unlocked);
}

export const storageService = {
  loadProfile() {
    const saved = safeRead(STORAGE_KEYS.PROFILE, null);
    const base = getDefaultProfile();
    if (!saved) {
      safeWrite(STORAGE_KEYS.PROFILE, base);
      return base;
    }

    const merged = {
      ...base,
      ...saved,
      stats: { ...base.stats, ...(saved.stats || {}) },
      completedLessons: Array.isArray(saved.completedLessons) ? saved.completedLessons : [],
      completedPuzzles: Array.isArray(saved.completedPuzzles) ? saved.completedPuzzles : [],
      achievements: Array.isArray(saved.achievements) ? saved.achievements : [],
      gameArchive: Array.isArray(saved.gameArchive) ? saved.gameArchive : [],
    };

    // Kunlik streakni tekshirish
    const today = getTodayStr();
    const yesterday = getYesterdayStr();
    if (merged.lastActiveDate !== today) {
      if (merged.lastActiveDate === yesterday) {
        merged.streak = (merged.streak || 0) + 1;
      } else if (!merged.lastActiveDate) {
        merged.streak = 1;
      } else {
        merged.streak = 1;
      }
      merged.lastActiveDate = today;
      merged.achievements = evaluateAchievements(merged);
      safeWrite(STORAGE_KEYS.PROFILE, merged);
    }

    return merged;
  },

  saveProfile(profile) {
    const updated = {
      ...profile,
      achievements: evaluateAchievements(profile),
    };
    safeWrite(STORAGE_KEYS.PROFILE, updated);
    return updated;
  },

  loadBots() {
    const saved = safeRead(STORAGE_KEYS.BOTS, null);
    if (!saved || !Array.isArray(saved) || saved.length === 0) {
      safeWrite(STORAGE_KEYS.BOTS, DEFAULT_BOTS);
      return DEFAULT_BOTS;
    }
    return saved;
  },

  saveBots(bots) {
    safeWrite(STORAGE_KEYS.BOTS, bots);
  },

  loadLessons() {
    const saved = safeRead(STORAGE_KEYS.LESSONS, null);
    if (!saved || !Array.isArray(saved) || saved.length === 0) {
      safeWrite(STORAGE_KEYS.LESSONS, DEFAULT_LESSONS);
      return DEFAULT_LESSONS;
    }
    return saved;
  },

  saveLessons(lessons) {
    safeWrite(STORAGE_KEYS.LESSONS, lessons);
  },

  loadPuzzles() {
    const saved = safeRead(STORAGE_KEYS.PUZZLES, null);
    if (!saved || !Array.isArray(saved) || saved.length === 0) {
      safeWrite(STORAGE_KEYS.PUZZLES, DEFAULT_PUZZLES);
      return DEFAULT_PUZZLES;
    }
    return saved;
  },

  savePuzzles(puzzles) {
    safeWrite(STORAGE_KEYS.PUZZLES, puzzles);
  },

  recordVisit() {
    const current = safeRead(STORAGE_KEYS.VISITS, { total: 0, lastVisit: null });
    const alreadyCounted = sessionStorage.getItem(STORAGE_KEYS.VISIT_SESSION_FLAG);
    if (!alreadyCounted) {
      const next = {
        total: (current.total || 0) + 1,
        lastVisit: new Date().toISOString(),
      };
      safeWrite(STORAGE_KEYS.VISITS, next);
      sessionStorage.setItem(STORAGE_KEYS.VISIT_SESSION_FLAG, '1');
      return next;
    }
    return current;
  },

  getVisits() {
    return safeRead(STORAGE_KEYS.VISITS, { total: 1, lastVisit: new Date().toISOString() });
  },

  getAdminSession() {
    return safeRead(STORAGE_KEYS.ADMIN_SESSION, { loggedIn: false, loginAt: null });
  },

  setAdminSession(loggedIn) {
    const session = loggedIn
      ? { loggedIn: true, username: 'salom', loginAt: new Date().toISOString() }
      : { loggedIn: false, loginAt: null };
    safeWrite(STORAGE_KEYS.ADMIN_SESSION, session);
    return session;
  },

  getAdminLogs() {
    return safeRead(STORAGE_KEYS.ADMIN_LOGS, []);
  },

  addAdminLog(action, detail) {
    const logs = safeRead(STORAGE_KEYS.ADMIN_LOGS, []);
    const entry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action,
      detail,
    };
    const next = [entry, ...logs].slice(0, 100);
    safeWrite(STORAGE_KEYS.ADMIN_LOGS, next);
    return next;
  },

  exportAllData() {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: this.loadProfile(),
    };
  },

  importProfileData(jsonObj) {
    if (!jsonObj || typeof jsonObj !== 'object' || !jsonObj.profile) {
      throw new Error("Noto'g'ri JSON formati: 'profile' maydoni topilmadi.");
    }
    const base = getDefaultProfile();
    const incoming = {
      ...base,
      ...jsonObj.profile,
      stats: { ...base.stats, ...(jsonObj.profile.stats || {}) },
    };
    return this.saveProfile(incoming);
  },
};
