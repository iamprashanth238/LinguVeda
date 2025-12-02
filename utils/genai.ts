import { GoogleGenAI, Type } from "@google/genai";
import { Lesson, LanguageCode } from "../types";
import { LANGUAGES } from "../constants";

// Initialize Gemini with the environment API key
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateAILesson = async (languageCode: LanguageCode, currentDifficulty: string): Promise<Lesson | null> => {
  try {
    const langConfig = LANGUAGES.find(l => l.code === languageCode);
    const langName = langConfig ? langConfig.name : languageCode;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a single short sentence for a language learning lesson in ${langName}. 
      The difficulty level should be ${currentDifficulty}. 
      Include the target text in the native script, an English translation, and a latin transliteration (phonetic spelling) if the script is not latin.
      The category should be a common topic like 'Travel', 'Food', 'Greeting', 'Family', or 'Work'.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            targetText: { type: Type.STRING, description: "The sentence in the target language script" },
            translatedText: { type: Type.STRING, description: "The English translation" },
            transliteration: { type: Type.STRING, description: "Phonetic pronunciation guide" },
            category: { type: Type.STRING, description: "One word category topic" },
            difficulty: { type: Type.STRING, description: "easy, medium, or hard" }
          },
          required: ["targetText", "translatedText", "category", "difficulty"]
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      
      return {
        id: `ai-${Date.now()}`,
        language: languageCode,
        targetText: data.targetText,
        translatedText: data.translatedText,
        transliteration: data.transliteration,
        category: data.category,
        difficulty: data.difficulty as 'easy' | 'medium' | 'hard'
      };
    }
    return null;
  } catch (error) {
    console.error("Failed to generate lesson with Gemini:", error);
    return null;
  }
};

export const generateGrammarQuestion = async (languageCode: LanguageCode, difficulty: string): Promise<{question: string, translation: string} | null> => {
  try {
    const langConfig = LANGUAGES.find(l => l.code === languageCode);
    const langName = langConfig ? langConfig.name : languageCode;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a simple, open-ended question in ${langName} for a language learner to answer. 
      The difficulty should be ${difficulty}.
      The question should be in the native script (e.g., Devanagari for Hindi).
      Also provide the English translation of the question.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING, description: "The question in the target language" },
            translation: { type: Type.STRING, description: "English translation of the question" }
          },
          required: ["question", "translation"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;
  } catch (error) {
    console.error("Failed to generate question with Gemini:", error);
    return null;
  }
};
