import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { computeLevel, storageService } from '../services/storage';
import { XP_REWARDS } from '../data/initialData';
import { soundEngine } from '../services/sound';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [profile, setProfile] = useState(() => storageService.loadProfile());
  const [bots, setBots] = useState(() => storageService.loadBots());
  const [lessons, setLessons] = useState(() => storageService.loadLessons());
  const [puzzles, setPuzzles] = useState(() => storageService.loadPuzzles());
  const [visits, setVisits] = useState(() => storageService.recordVisit());
  const [adminSession, setAdminSession] = useState(() => storageService.getAdminSession());
  const [adminLogs, setAdminLogs] = useState(() => storageService.getAdminLogs());

  useEffect(() => {
    soundEngine.setEnabled(profile.soundEnabled);
  }, [profile.soundEnabled]);

  const levelInfo = computeLevel(profile.xp);

  const toggleSound = useCallback(() => {
    setProfile((prev) => {
      const next = storageService.saveProfile({ ...prev, soundEnabled: !prev.soundEnabled });
      return next;
    });
  }, []);

  const completeLesson = useCallback((lessonId) => {
    let awardedXp = 0;
    setProfile((prev) => {
      const already = prev.completedLessons.includes(lessonId);
      if (already) return prev;
      awardedXp = XP_REWARDS.LESSON;
      return storageService.saveProfile({
        ...prev,
        xp: prev.xp + XP_REWARDS.LESSON,
        completedLessons: [...prev.completedLessons, lessonId],
      });
    });
    return awardedXp;
  }, []);

  const completePuzzle = useCallback((puzzleId) => {
    let awardedXp = 0;
    setProfile((prev) => {
      const already = prev.completedPuzzles.includes(puzzleId);
      if (already) return prev;
      awardedXp = XP_REWARDS.PUZZLE;
      return storageService.saveProfile({
        ...prev,
        xp: prev.xp + XP_REWARDS.PUZZLE,
        completedPuzzles: [...prev.completedPuzzles, puzzleId],
      });
    });
    return awardedXp;
  }, []);

  const recordGameResult = useCallback(({ outcome, opponent, playerColor, movesCount, pgn, reason }) => {
    // outcome: 'win' | 'draw' | 'loss'
    const xpGain =
      outcome === 'win'
        ? XP_REWARDS.BOT_WIN
        : outcome === 'draw'
        ? XP_REWARDS.BOT_DRAW
        : 0;

    setProfile((prev) => {
      const prevStats = prev.stats;
      const nextStats = {
        wins: prevStats.wins + (outcome === 'win' ? 1 : 0),
        draws: prevStats.draws + (outcome === 'draw' ? 1 : 0),
        losses: prevStats.losses + (outcome === 'loss' ? 1 : 0),
        gamesPlayed: prevStats.gamesPlayed + 1,
        fastestWinMoves:
          outcome === 'win'
            ? prevStats.fastestWinMoves === null
              ? movesCount
              : Math.min(prevStats.fastestWinMoves, movesCount)
            : prevStats.fastestWinMoves,
      };

      const gameEntry = {
        id: `game-${Date.now()}`,
        date: new Date().toISOString(),
        opponent,
        playerColor,
        result: outcome,
        movesCount,
        pgn,
        reason,
      };

      return storageService.saveProfile({
        ...prev,
        xp: prev.xp + xpGain,
        stats: nextStats,
        gameArchive: [gameEntry, ...prev.gameArchive].slice(0, 30),
      });
    });

    return xpGain;
  }, []);

  const updateUsername = useCallback((username) => {
    const clean = username.trim();
    if (!clean) return;
    setProfile((prev) => storageService.saveProfile({ ...prev, username: clean }));
  }, []);

  const importProfile = useCallback((jsonObj) => {
    const updated = storageService.importProfileData(jsonObj);
    setProfile(updated);
    return updated;
  }, []);

  // Admin harakatlari
  const loginAdmin = useCallback((login, password) => {
    if (login === 'salom' && password === '0000') {
      const session = storageService.setAdminSession(true);
      setAdminSession(session);
      const logs = storageService.addAdminLog('Kirish', "Admin panelga muvaffaqiyatli kirildi.");
      setAdminLogs(logs);
      return true;
    }
    return false;
  }, []);

  const logoutAdmin = useCallback(() => {
    const session = storageService.setAdminSession(false);
    setAdminSession(session);
    const logs = storageService.addAdminLog('Chiqish', "Admin paneldan chiqildi.");
    setAdminLogs(logs);
  }, []);

  const saveBotsList = useCallback((nextBots, logMsg) => {
    storageService.saveBots(nextBots);
    setBots(nextBots);
    if (logMsg) {
      setAdminLogs(storageService.addAdminLog('Botlar', logMsg));
    }
  }, []);

  const saveLessonsList = useCallback((nextLessons, logMsg) => {
    storageService.saveLessons(nextLessons);
    setLessons(nextLessons);
    if (logMsg) {
      setAdminLogs(storageService.addAdminLog('Darslar', logMsg));
    }
  }, []);

  const savePuzzlesList = useCallback((nextPuzzles, logMsg) => {
    storageService.savePuzzles(nextPuzzles);
    setPuzzles(nextPuzzles);
    if (logMsg) {
      setAdminLogs(storageService.addAdminLog('Masalalar', logMsg));
    }
  }, []);

  const refreshVisits = useCallback(() => {
    setVisits(storageService.getVisits());
  }, []);

  return (
    <AppContext.Provider
      value={{
        profile,
        levelInfo,
        bots,
        lessons,
        puzzles,
        visits,
        adminSession,
        adminLogs,
        toggleSound,
        completeLesson,
        completePuzzle,
        recordGameResult,
        updateUsername,
        importProfile,
        loginAdmin,
        logoutAdmin,
        saveBotsList,
        saveLessonsList,
        savePuzzlesList,
        refreshVisits,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
