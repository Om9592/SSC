// Shared AI helpers for ShikshaSaathi.
// Wraps the /api/ai endpoint (Netlify function in production, local middleware in dev).
import { auth } from './firebase.js';

export const safeJSONParse = (str) => {
  if (!str) return null;
  try {
    return JSON.parse(str);
  } catch (e) {
    try {
      const cleaned = str.replace(/```json\s*|\s*```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (e2) {
      console.error('Safe JSON Parse Failed:', e2);
      return null;
    }
  }
};

export const generateAIResponse = async (prompt, systemInstruction, inlineData) => {
  if (!auth?.currentUser) {
    throw new Error('Sign in again before using AI features.');
  }

  const token = await auth.currentUser.getIdToken();
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ prompt, systemInstruction, inlineData }),
    signal: AbortSignal.timeout(65000),
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`AI service returned an unreadable response (${response.status}).`);
  }
  if (!response.ok) {
    throw new Error(data.error || `AI service failed (${response.status}).`);
  }
  if (!data.text) {
    throw new Error('AI service returned an empty response. Please try again.');
  }
  return data.text;
};

export const isValidTestQuestion = (question) => {
  const prompt = question?.question_en || question?.question;
  const options = question?.options_en || question?.options;
  return (
    typeof prompt === 'string' &&
    prompt.trim().length > 0 &&
    Array.isArray(options) &&
    options.length === 4 &&
    Number.isInteger(question.correctIndex) &&
    question.correctIndex >= 0 &&
    question.correctIndex < options.length
  );
};

// Generate MCQ questions from a teacher note / study material.
// Returns an array of normalized question objects, or throws.
export const generateQuestionsFromNote = async ({ noteTitle, noteContent, instruction, count = 10 }) => {
  const safeCount = [5, 10, 15, 20].includes(count) ? count : 10;

  let contextPrompt = `Analyze the study material below and create a comprehensive mock test. Cover the full material, not only its beginning.\n\nTitle: ${noteTitle}\n\nStudy material:\n${(noteContent || '').substring(0, 20000)}`;
  if (instruction && instruction.trim()) {
    contextPrompt += `\n\nIMPORTANT USER INSTRUCTION: ${instruction}\nFollow this instruction strictly while generating questions.`;
  }

  const systemPrompt = `You are an Exam Setter for SSC CGL.
Task: Generate a JSON object with a "questions" array.
Create ${safeCount} Multiple Choice Questions based on the User's Topic/Material. Ensure questions are distributed evenly across the entire content provided.
Each question object must have:
- id (1-${safeCount})
- question_en (English text)
- question_hi (Hindi translation)
- options_en (array of 4 English strings)
- options_hi (array of 4 Hindi strings)
- correctIndex (0-3)
- explanation_en (Detailed solution in English)
- explanation_hi (Detailed solution in Hindi).
IMPORTANT: Return Strictly Valid JSON. Escape all backslashes in math formulas (e.g. use \\\\theta instead of \\theta).`;

  const rawText = await generateAIResponse(contextPrompt, systemPrompt);
  const jsonMatch = rawText.match(/\{.*\}/s);
  if (!jsonMatch) {
    throw new Error('AI returned an invalid format. Please try again.');
  }
  const testData = safeJSONParse(jsonMatch[0]);
  if (!Array.isArray(testData?.questions) || testData.questions.length === 0 || !testData.questions.every(isValidTestQuestion)) {
    throw new Error('AI could not create valid questions from this note. Try a longer note or a different instruction.');
  }
  return testData.questions.map((q, i) => ({
    id: i + 1,
    question_en: q.question_en || q.question || '',
    question_hi: q.question_hi || '',
    options_en: q.options_en || q.options || [],
    options_hi: q.options_hi || [],
    correctIndex: q.correctIndex,
    explanation_en: q.explanation_en || q.explanation || '',
    explanation_hi: q.explanation_hi || '',
  }));
};
