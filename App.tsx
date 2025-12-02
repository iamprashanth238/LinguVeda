import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { LESSONS, LANGUAGES } from './constants';
import { LanguageCode, Lesson, ScoringResult, UserProgress, GrammarIssue } from './types';
import { calculateScore } from './utils/scoring';
import { getProgress, saveProgress, updateStreak } from './utils/storage';
import { generateAILesson, generateGrammarQuestion } from './utils/genai';
import { checkGrammar } from './utils/grammar';
import { LanguageSelector } from './components/LanguageSelector';
import { ProgressBar } from './components/ProgressBar';

// Icons
const MicIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
);
const VolumeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
);
const RefreshIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
);
const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
);
const SparklesIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path></svg>
);
const BookIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
);
const EditIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
);
const HelpCircleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
);

// Declare Web Speech API types on window
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

type TabMode = 'learn' | 'grammar';

const App: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<TabMode>('learn');
  const [selectedLang, setSelectedLang] = useState<LanguageCode>('hi-IN');
  
  // Learn Mode State
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [result, setResult] = useState<ScoringResult | null>(null);
  
  // Grammar Mode State
  const [grammarInput, setGrammarInput] = useState('');
  const [grammarIssues, setGrammarIssues] = useState<GrammarIssue[]>([]);
  const [grammarQuestion, setGrammarQuestion] = useState<{text: string, translation: string} | null>(null);
  const [isGeneratingQuestion, setIsGeneratingQuestion] = useState(false);

  // Shared State
  const [userProgress, setUserProgress] = useState<UserProgress>(getProgress());
  const [speechSupported, setSpeechSupported] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [customLessons, setCustomLessons] = useState<Lesson[]>([]);

  // Refs
  const recognitionRef = useRef<any>(null);

  // Combine static and custom lessons
  const allLessons = [...LESSONS, ...customLessons];
  const activeLessons = allLessons.filter(l => l.language === selectedLang);
  const currentLesson = activeLessons[currentLessonIndex] || activeLessons[0];

  // Initialize Speech Capabilities
  useEffect(() => {
    // 1. Check for Speech Recognition
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setSpeechSupported(false);
    } else {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (activeTab === 'learn') {
          setSpokenText(transcript);
          handleScoring(transcript);
        } else {
          setGrammarInput(transcript); 
          // Automatically run grammar check on spoken answer in Grammar Mode
          // Small delay to allow state update to feel natural
          setTimeout(() => {
             const issues = checkGrammar(transcript, selectedLang);
             setGrammarIssues(issues);
          }, 100);
        }
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech error", event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    // 2. Load Voices for TTS
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);
    };
    
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    // 3. Update Streak
    const updated = updateStreak(userProgress);
    setUserProgress(updated);
    saveProgress(updated);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]); // Re-bind speech on tab change to ensure context

  // Sync recognition language when selection changes
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = selectedLang;
      // Clear previous results when switching language
      setResult(null);
      setSpokenText('');
      setGrammarInput('');
      setGrammarIssues([]);
      setGrammarQuestion(null);
      setCurrentLessonIndex(0);
    }
  }, [selectedLang]);

  // Actions
  const handleSpeak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = selectedLang;
    
    const specificVoice = voices.find(v => v.lang === selectedLang);
    if (specificVoice) utterance.voice = specificVoice;
    utterance.rate = 0.8; 
    
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (activeTab === 'learn') {
        setSpokenText('');
        setResult(null);
      } else {
        // Grammar mode clearing
        setGrammarIssues([]);
      }
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.error("Mic start error", err);
      }
    }
  };

  const handleScoring = (transcript: string) => {
    if (!currentLesson) return;

    const scoreResult = calculateScore(currentLesson.targetText, transcript);
    setResult(scoreResult);

    if (scoreResult.feedback !== 'try_again') {
      const newPoints = userProgress.totalPoints + (scoreResult.feedback === 'perfect' ? 10 : 5);
      const newCompleted = userProgress.completedLessons.includes(currentLesson.id) 
        ? userProgress.completedLessons 
        : [...userProgress.completedLessons, currentLesson.id];

      const newProgress = {
        ...userProgress,
        totalPoints: newPoints,
        completedLessons: newCompleted
      };
      
      setUserProgress(newProgress);
      saveProgress(newProgress);
    }
  };

  const handleGrammarCheck = () => {
    const issues = checkGrammar(grammarInput, selectedLang);
    setGrammarIssues(issues);
  };

  const applyCorrection = (correction: string) => {
    setGrammarInput(correction);
    setGrammarIssues([]); // Clear issues after fixing
  };

  const nextLesson = () => {
    setSpokenText('');
    setResult(null);
    setCurrentLessonIndex((prev) => (prev + 1) % activeLessons.length);
  };

  const handleGenerateLesson = async () => {
    setIsGenerating(true);
    setResult(null);
    setSpokenText('');
    
    const level = Math.floor(userProgress.totalPoints / 100) + 1;
    const difficulty = level > 5 ? 'hard' : level > 2 ? 'medium' : 'easy';
    
    const newLesson = await generateAILesson(selectedLang, difficulty);
    
    if (newLesson) {
      setCustomLessons(prev => [...prev, newLesson]);
      const newIndex = activeLessons.length; 
      setCurrentLessonIndex(newIndex);
    } else {
      alert("Could not generate a lesson. Please check your internet connection.");
    }
    
    setIsGenerating(false);
  };

  const handleGetQuestion = async () => {
    setIsGeneratingQuestion(true);
    setGrammarInput('');
    setGrammarIssues([]);
    const diff = 'easy'; // Default for now
    const qData = await generateGrammarQuestion(selectedLang, diff);
    if (qData) {
      setGrammarQuestion({ text: qData.question, translation: qData.translation });
    }
    setIsGeneratingQuestion(false);
  };

  // Helper for fonts based on language
  const getFontClass = (lang: LanguageCode) => {
    if (lang === 'hi-IN' || lang === 'sa-IN') return 'font-devanagari';
    if (lang === 'te-IN') return 'font-telugu';
    return '';
  };

  // Stats Data for Chart
  const statsData = [
    { name: 'Words', val: userProgress.completedLessons.length * 5 },
    { name: 'Streak', val: userProgress.streakDays },
    { name: 'Score', val: Math.min(userProgress.totalPoints, 100) },
  ];

  if (!speechSupported) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Browser Not Supported</h1>
          <p className="text-slate-600">This app relies on the Web Speech API. Please open this app in <b>Google Chrome</b>, <b>Edge</b>, or on an <b>Android device</b>.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">L</div>
            <span className="font-bold text-xl tracking-tight text-slate-800">LinguaVeda</span>
          </div>
          <div className="flex items-center space-x-1 text-orange-500 font-bold">
            <span>🔥 {userProgress.streakDays}</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        
        {/* Progress Section */}
        <ProgressBar 
          points={userProgress.totalPoints} 
          level={Math.floor(userProgress.totalPoints / 100) + 1} 
          nextLevelPoints={(Math.floor(userProgress.totalPoints / 100) + 1) * 100}
        />

        {/* Language Selection */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Select Language</h2>
          </div>
          <LanguageSelector selected={selectedLang} onSelect={setSelectedLang} />
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-slate-200 p-1 rounded-xl mb-6">
          <button
            onClick={() => setActiveTab('learn')}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold flex items-center justify-center transition-all ${
              activeTab === 'learn' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <BookIcon /> <span className="ml-2">Practice Lessons</span>
          </button>
          <button
            onClick={() => setActiveTab('grammar')}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold flex items-center justify-center transition-all ${
              activeTab === 'grammar' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <EditIcon /> <span className="ml-2">Grammar Lab</span>
          </button>
        </div>

        {/* LEARN MODE */}
        {activeTab === 'learn' && (
          <>
            {activeLessons.length > 0 || isGenerating ? (
              <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden relative min-h-[400px]">
                
                {isGenerating ? (
                  <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center text-indigo-600">
                    <svg className="animate-spin h-10 w-10 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="font-medium animate-pulse">Designing a new lesson...</p>
                  </div>
                ) : null}

                {currentLesson && (
                  <>
                    <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
                      <span className="text-xs font-bold px-2 py-1 rounded bg-indigo-100 text-indigo-700 uppercase">
                        {currentLesson.category}
                      </span>
                      <span className={`text-xs font-bold uppercase ${currentLesson.difficulty === 'easy' ? 'text-green-600' : 'text-orange-600'}`}>
                        {currentLesson.difficulty}
                      </span>
                    </div>

                    <div className="p-8 text-center">
                      <div className="mb-8">
                        <p className={`text-4xl md:text-5xl font-bold text-slate-800 mb-4 leading-tight ${getFontClass(selectedLang)}`}>
                          {currentLesson.targetText}
                        </p>
                        {currentLesson.transliteration && (
                          <p className="text-lg text-slate-400 font-medium italic mb-2">
                            {currentLesson.transliteration}
                          </p>
                        )}
                        <p className="text-lg text-slate-500">
                          {currentLesson.translatedText}
                        </p>
                      </div>

                      <div className="flex justify-center items-center space-x-6 mb-8">
                        <button 
                          onClick={() => handleSpeak(currentLesson.targetText)}
                          className="w-14 h-14 rounded-full bg-slate-100 text-indigo-600 flex items-center justify-center hover:bg-indigo-50 transition-colors shadow-sm"
                          aria-label="Listen"
                        >
                          <VolumeIcon />
                        </button>

                        <div className="relative">
                          {isListening && (
                            <span className="absolute -inset-1 rounded-full bg-red-400 opacity-75 animate-ping"></span>
                          )}
                          <button 
                            onClick={toggleListening}
                            className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl shadow-lg transition-transform active:scale-95 ${
                              isListening ? 'bg-red-500' : 'bg-indigo-600 hover:bg-indigo-700'
                            }`}
                          >
                            <MicIcon />
                          </button>
                        </div>
                      </div>

                      <div className="min-h-[120px]">
                        {isListening && (
                          <p className="text-slate-400 animate-pulse">Listening...</p>
                        )}
                        
                        {!isListening && spokenText && (
                          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <p className="text-sm text-slate-400 mb-2">You said:</p>
                            <p className={`text-xl font-medium mb-4 ${getFontClass(selectedLang)}`}>"{spokenText}"</p>
                            
                            {result && (
                              <div className={`p-4 rounded-xl border-2 ${
                                result.feedback === 'perfect' ? 'border-green-100 bg-green-50' : 
                                result.feedback === 'good' ? 'border-yellow-100 bg-yellow-50' : 
                                'border-red-100 bg-red-50'
                              }`}>
                                <div className="flex items-center justify-center space-x-2 mb-2">
                                  {result.feedback === 'perfect' && <CheckIcon />}
                                  <span className={`font-bold ${
                                    result.feedback === 'perfect' ? 'text-green-700' : 
                                    result.feedback === 'good' ? 'text-yellow-700' : 
                                    'text-red-700'
                                  }`}>
                                    {result.feedback === 'perfect' ? 'Perfect Pronunciation!' : 
                                    result.feedback === 'good' ? 'Good Job!' : 
                                    'Try Again'}
                                  </span>
                                  <span className="text-sm font-medium bg-white px-2 py-0.5 rounded shadow-sm">
                                    {result.score}% Match
                                  </span>
                                </div>
                                
                                {result.feedback !== 'try_again' && (
                                  <button 
                                    onClick={nextLesson}
                                    className="mt-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center justify-center mx-auto"
                                  >
                                    Next Lesson <span className="ml-1">→</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                        
                        {!isListening && !spokenText && (
                          <p className="text-slate-400 text-sm">Tap the microphone and read the text aloud.</p>
                        )}
                      </div>
                    </div>
                  </>
                )}
                
                <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-between items-center">
                   <button 
                    onClick={handleGenerateLesson}
                    disabled={isGenerating}
                    className="px-4 py-2 rounded-lg bg-white border border-indigo-200 text-indigo-600 hover:bg-indigo-50 text-sm font-semibold flex items-center transition-colors shadow-sm disabled:opacity-50"
                   >
                     <SparklesIcon /> <span className="ml-2">Generate New</span>
                   </button>

                   <button 
                    onClick={nextLesson}
                    className="text-slate-400 hover:text-slate-600 text-sm font-medium flex items-center transition-colors"
                   >
                     <RefreshIcon /> <span className="ml-2">Skip / Next</span>
                   </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-3xl shadow-sm border border-slate-100">
                <p className="text-slate-500 mb-4">No lessons available for this language yet.</p>
                <button 
                  onClick={handleGenerateLesson}
                  disabled={isGenerating}
                  className="px-6 py-3 rounded-full bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-all shadow-lg flex items-center mx-auto"
                >
                  <SparklesIcon /> <span className="ml-2">{isGenerating ? 'Generating...' : 'Create First Lesson'}</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* GRAMMAR MODE */}
        {activeTab === 'grammar' && (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 min-h-[500px] flex flex-col">
            <div className="flex justify-between items-start mb-6">
               <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">Conversation & Grammar</h3>
                  <p className="text-sm text-slate-500">
                    Get a question, speak your answer, and check your grammar/pronunciation.
                  </p>
               </div>
               <button 
                onClick={handleGetQuestion}
                disabled={isGeneratingQuestion}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl shadow-md hover:bg-indigo-700 transition-colors font-semibold text-sm flex items-center disabled:opacity-50"
               >
                 {isGeneratingQuestion ? 'Loading...' : 'Get Question'}
               </button>
            </div>

            {/* Question Display */}
            {grammarQuestion ? (
              <div className="bg-indigo-50 rounded-xl p-5 mb-6 border border-indigo-100 relative">
                 <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wide mb-2">Question</h4>
                 <div className="flex items-start justify-between">
                    <div>
                      <p className={`text-2xl font-bold text-indigo-900 mb-2 ${getFontClass(selectedLang)}`}>
                        {grammarQuestion.text}
                      </p>
                      <p className="text-indigo-600/80 text-sm">{grammarQuestion.translation}</p>
                    </div>
                    <button 
                      onClick={() => handleSpeak(grammarQuestion.text)}
                      className="p-2 bg-white text-indigo-600 rounded-full shadow-sm hover:shadow-md transition-all"
                      title="Listen to question"
                    >
                      <VolumeIcon />
                    </button>
                 </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl mb-6 py-12">
                 <HelpCircleIcon />
                 <p className="mt-2 text-sm">Click "Get Question" to start a challenge.</p>
              </div>
            )}

            {/* Input Area */}
            <div className="relative mb-4">
              <textarea
                value={grammarInput}
                onChange={(e) => setGrammarInput(e.target.value)}
                placeholder={`Your answer in ${LANGUAGES.find(l => l.code === selectedLang)?.name}...`}
                className={`w-full p-4 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none min-h-[120px] text-lg ${getFontClass(selectedLang)}`}
              />
              <button
                onClick={toggleListening}
                className={`absolute bottom-3 right-3 p-3 rounded-full text-white shadow-md transition-all ${
                  isListening ? 'bg-red-500 animate-pulse' : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
                title="Speak answer"
              >
                <MicIcon />
              </button>
            </div>

            <div className="flex justify-between items-center mb-6">
              <span className="text-xs text-slate-400 font-medium italic">
                {isListening ? "Listening..." : "Speak or type your answer"}
              </span>
              <button
                onClick={handleGrammarCheck}
                disabled={!grammarInput.trim()}
                className="px-6 py-2 bg-slate-800 text-white rounded-lg font-bold hover:bg-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Check Grammar
              </button>
            </div>

            {/* Feedback / Results */}
            {grammarIssues.length > 0 && (
              <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-500">
                {grammarIssues.map((issue) => (
                  <div 
                    key={issue.id} 
                    className={`p-4 rounded-lg border-l-4 ${
                      issue.type === 'error' ? 'bg-red-50 border-red-500 text-red-800' :
                      issue.type === 'warning' ? 'bg-amber-50 border-amber-500 text-amber-800' :
                      'bg-blue-50 border-blue-500 text-blue-800'
                    }`}
                  >
                    <div className="flex flex-col">
                      <div className="flex items-start">
                        <span className="font-bold mr-2 uppercase text-xs mt-1 px-2 py-0.5 rounded bg-white/50">
                          {issue.type}
                        </span>
                        <span>{issue.message}</span>
                      </div>
                      
                      {issue.correction && (
                        <div className="mt-3 bg-white/60 p-3 rounded-md flex items-center justify-between">
                          <div>
                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Suggested Correction:</span>
                            <div className={`font-medium text-lg ${getFontClass(selectedLang)}`}>
                              {issue.correction}
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <button 
                              onClick={() => handleSpeak(issue.correction!)}
                              className="p-2 bg-white border border-slate-200 text-indigo-600 rounded hover:bg-indigo-50 transition-colors"
                              title="Listen to correct pronunciation"
                            >
                              <VolumeIcon />
                            </button>
                            <button 
                              onClick={() => applyCorrection(issue.correction!)}
                              className="px-3 py-1 bg-white border border-slate-200 text-slate-600 text-xs font-bold rounded hover:bg-slate-50 transition-colors"
                            >
                              Apply Fix
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {grammarInput && grammarIssues.length === 0 && !isListening && (
               <div className="p-4 bg-green-50 border border-green-100 rounded-xl flex items-center text-green-700 animate-in fade-in duration-300">
                 <CheckIcon />
                 <span className="ml-2 font-semibold">Looks good! No grammar issues detected.</span>
               </div>
            )}
          </div>
        )}

        {/* Stats Chart Section */}
        <div className="mt-10">
          <h2 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider">Your Progress</h2>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statsData}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="val" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;
