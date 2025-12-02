import { UserProgress } from '../types';

const STORAGE_KEY = 'linguaveda_progress_v1';

const INITIAL_STATE: UserProgress = {
  totalPoints: 0,
  streakDays: 0,
  lastPracticeDate: '',
  completedLessons: []
};

export const getProgress = (): UserProgress => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : INITIAL_STATE;
  } catch (e) {
    console.error("Failed to load progress", e);
    return INITIAL_STATE;
  }
};

export const saveProgress = (progress: UserProgress) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    console.error("Failed to save progress", e);
  }
};

export const updateStreak = (currentProgress: UserProgress): UserProgress => {
  const today = new Date().toISOString().split('T')[0];
  const lastDate = currentProgress.lastPracticeDate.split('T')[0];

  if (today === lastDate) {
    return currentProgress; // Already practiced today
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  let newStreak = currentProgress.streakDays;
  
  if (lastDate === yesterdayStr) {
    newStreak += 1;
  } else if (lastDate !== today) {
    newStreak = 1; // Reset streak if skipped a day, or start new
  }

  return {
    ...currentProgress,
    streakDays: newStreak,
    lastPracticeDate: new Date().toISOString()
  };
};