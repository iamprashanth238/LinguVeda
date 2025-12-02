import { Lesson } from './types';

export const LANGUAGES = [
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'en-US', name: 'English', nativeName: 'English' },
  // Sanskrit support varies by browser, mapped to hi-IN for TTS in many cases if sa-IN unavailable
  { code: 'sa-IN', name: 'Sanskrit', nativeName: 'संस्कृतम्' },
] as const;

export const LESSONS: Lesson[] = [
  // HINDI
  {
    id: 'hi-1',
    category: 'Greetings',
    targetText: 'नमस्ते, आप कैसे हैं?',
    transliteration: 'Namaste, aap kaise hain?',
    translatedText: 'Hello, how are you?',
    language: 'hi-IN',
    difficulty: 'easy'
  },
  {
    id: 'hi-2',
    category: 'Travel',
    targetText: 'मुझे पानी चाहिए',
    transliteration: 'Mujhe paani chahiye',
    translatedText: 'I want water',
    language: 'hi-IN',
    difficulty: 'easy'
  },
  {
    id: 'hi-3',
    category: 'Conversation',
    targetText: 'क्या आप मेरी मदद कर सकते हैं?',
    transliteration: 'Kya aap meri madad kar sakte hain?',
    translatedText: 'Can you help me?',
    language: 'hi-IN',
    difficulty: 'medium'
  },

  // TELUGU
  {
    id: 'te-1',
    category: 'Greetings',
    targetText: 'నమస్కారం, మీరు ఎలా ఉన్నారు?',
    transliteration: 'Namaskaram, meeru ela unnaru?',
    translatedText: 'Hello, how are you?',
    language: 'te-IN',
    difficulty: 'easy'
  },
  {
    id: 'te-2',
    category: 'Basics',
    targetText: 'ధన్యవాదాలు',
    transliteration: 'Dhanyavaadalu',
    translatedText: 'Thank you',
    language: 'te-IN',
    difficulty: 'easy'
  },
  
  // SANSKRIT
  {
    id: 'sa-1',
    category: 'Wisdom',
    targetText: 'सत्यमेव जयते',
    transliteration: 'Satyameva Jayate',
    translatedText: 'Truth alone triumphs',
    language: 'sa-IN',
    difficulty: 'medium'
  },
  {
    id: 'sa-2',
    category: 'Basics',
    targetText: 'अहं गच्छामि',
    transliteration: 'Aham gacchami',
    translatedText: 'I am going',
    language: 'sa-IN',
    difficulty: 'easy'
  },
  
  // ENGLISH (For Indian users learning English)
  {
    id: 'en-1',
    category: 'Intro',
    targetText: 'My name is Rahul',
    translatedText: 'मेरा नाम राहुल है',
    language: 'en-US',
    difficulty: 'easy'
  },
];