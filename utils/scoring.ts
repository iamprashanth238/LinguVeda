import { ScoringResult } from '../types';

// Levenshtein distance algorithm to find the minimum number of edits
const levenshteinDistance = (a: string, b: string): number => {
  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          Math.min(
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1 // deletion
          )
        );
      }
    }
  }

  return matrix[b.length][a.length];
};

export const calculateScore = (target: string, spoken: string): ScoringResult => {
  // Normalize texts: remove punctuation, lowercase, trim
  const normalize = (s: string) => s.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").replace(/\s{2,}/g, " ").trim();
  
  const normTarget = normalize(target);
  const normSpoken = normalize(spoken);

  if (!normSpoken) {
    return { score: 0, feedback: 'try_again', matchedWords: [], missedWords: normTarget.split(' ') };
  }

  const distance = levenshteinDistance(normTarget, normSpoken);
  const maxLength = Math.max(normTarget.length, normSpoken.length);
  
  // Calculate similarity percentage
  const accuracy = maxLength === 0 ? 100 : ((maxLength - distance) / maxLength) * 100;
  
  let feedback: ScoringResult['feedback'] = 'try_again';
  if (accuracy >= 90) feedback = 'perfect';
  else if (accuracy >= 70) feedback = 'good';

  // Word matching analysis (simple set based for feedback display)
  const targetWords = normTarget.split(' ');
  const spokenWords = new Set(normSpoken.split(' '));
  
  const matchedWords = targetWords.filter(w => spokenWords.has(w));
  const missedWords = targetWords.filter(w => !spokenWords.has(w));

  return {
    score: Math.round(accuracy),
    feedback,
    matchedWords,
    missedWords
  };
};