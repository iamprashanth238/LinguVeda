import nlp from 'compromise';
import { LanguageCode, GrammarIssue } from '../types';

export const checkGrammar = (text: string, lang: LanguageCode): GrammarIssue[] => {
  const issues: GrammarIssue[] = [];
  const trimmed = text.trim();

  if (!trimmed) return issues;

  // --- English Checks (Using Compromise) ---
  if (lang === 'en-US') {
    const doc = nlp(trimmed);

    // 1. Capitalization Check
    const firstTerm = doc.terms().first();
    const firstText = firstTerm.text();
    if (firstText && firstText[0] !== firstText[0].toUpperCase()) {
      issues.push({
        id: 'cap-1',
        type: 'warning',
        message: 'Sentences usually start with a capital letter.',
        correction: trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
      });
    }

    // 2. Sentence Ending Check
    const lastChar = trimmed.slice(-1);
    if (!['.', '!', '?'].includes(lastChar)) {
      issues.push({
        id: 'punc-1',
        type: 'warning',
        message: 'Add a period (.), exclamation (!), or question mark (?) at the end.',
        correction: trimmed + '.'
      });
    }

    // 3. Passive Voice Detection (Style suggestion)
    if (doc.match('#Passive').found) {
      issues.push({
        id: 'style-1',
        type: 'suggestion',
        message: 'This sentence uses passive voice. Consider active voice for clarity.',
        // Passive to active conversion is complex to automate reliably without a large model
      });
    }

    // 4. Basic contraction expansion suggestions (Simple rule-based)
    const contractionRegex = /\b(cant|dont|wont|im|youre|theyre)\b/gi;
    if (contractionRegex.test(trimmed)) {
       // Create a corrected version for display
       const corrected = trimmed.replace(contractionRegex, (match) => {
         const lower = match.toLowerCase();
         if (lower === 'cant') return "can't";
         if (lower === 'dont') return "don't";
         if (lower === 'wont') return "won't";
         if (lower === 'im') return "I'm";
         if (lower === 'youre') return "you're";
         if (lower === 'theyre') return "they're";
         return match;
       });

       issues.push({
        id: 'spell-1',
        type: 'error',
        message: "Missing apostrophe in contraction.",
        correction: corrected
      });
    }
  } 
  
  // --- Indian Language Checks (Rule Based) ---
  else {
    // 1. Sentence Ending (Purna Viram | or standard punctuation)
    const lastChar = trimmed.slice(-1);
    const validEndings = ['|', '?', '!', '.', '\u0964']; // \u0964 is Danda
    
    if (lang === 'hi-IN' || lang === 'sa-IN') {
       if (!validEndings.includes(lastChar)) {
         issues.push({
           id: 'hi-punc-1',
           type: 'warning',
           message: 'Sentence should end with a Danda (|) or question mark (?).',
           correction: trimmed + ' ।'
         });
       }
    } else if (lang === 'te-IN') {
       if (!['.', '?', '!'].includes(lastChar)) {
         issues.push({
           id: 'te-punc-1',
           type: 'warning',
           message: 'Sentence usually ends with a full stop (.), question mark (?), or exclamation (!).',
           correction: trimmed + '.'
         });
       }
    }

    // 2. Whitespace checks (Universal)
    if (/\s{2,}/.test(trimmed)) {
      issues.push({
        id: 'space-1',
        type: 'suggestion',
        message: 'Avoid multiple spaces between words.',
        correction: trimmed.replace(/\s{2,}/g, ' ')
      });
    }
    
    // 3. Latin Character detection in Native Script inputs
    const latinCharCount = (trimmed.match(/[a-zA-Z]/g) || []).length;
    if (latinCharCount > trimmed.length * 0.5) {
      issues.push({
        id: 'script-1',
        type: 'warning',
        message: `You seem to be typing in English/Latin script. Try using the ${lang === 'hi-IN' ? 'Devanagari' : lang === 'te-IN' ? 'Telugu' : 'Sanskrit'} script.`,
      });
    }
  }

  return issues;
};