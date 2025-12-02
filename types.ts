export type LanguageCode = 'en-US' | 'hi-IN' | 'te-IN' | 'sa-IN';

export interface Lesson {
  id: string;
  category: string;
  targetText: string;
  translatedText: string;
  transliteration?: string;
  language: LanguageCode;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface UserProgress {
  totalPoints: number;
  streakDays: number;
  lastPracticeDate: string; // ISO Date string
  completedLessons: string[]; // IDs
}

export interface SpeechResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

export interface ScoringResult {
  score: number; // 0-100
  feedback: 'perfect' | 'good' | 'try_again';
  matchedWords: string[];
  missedWords: string[];
}

export interface GrammarIssue {
  id: string;
  type: 'error' | 'warning' | 'suggestion';
  message: string;
  correction?: string; // Proposed fix
  range?: [number, number]; // start, end index
}