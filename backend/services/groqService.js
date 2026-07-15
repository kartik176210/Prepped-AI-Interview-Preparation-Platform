const Groq = require('groq-sdk');
require('dotenv').config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL_NAME = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const MAX_RETRIES = 3;

function parseJson(text) {
  return JSON.parse(text.replace(/```json/gi, '').replace(/```/g, '').trim());
}

function isRateLimitError(err) {
  const message = String(err?.message || '').toLowerCase();
  return err?.status === 429 || message.includes('429') || message.includes('rate limit') || message.includes('quota');
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generate(prompt, operation) {
  let retryCount = 0;
  while (true) {
    console.info(`[Groq] operation=${operation} model=${MODEL_NAME} promptLength=${prompt.length} retryCount=${retryCount}`);
    try {
      const completion = await groq.chat.completions.create({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });
      const content = completion.choices[0]?.message?.content;
      if (!content) throw new Error('Groq returned an empty completion.');
      return content;
    } catch (err) {
      if (!isRateLimitError(err) || retryCount >= MAX_RETRIES) {
        console.error(`[Groq] operation=${operation} model=${MODEL_NAME} promptLength=${prompt.length} retryCount=${retryCount} finalError=`, err);
        throw err;
      }

      const waitMs = 1000 * 2 ** retryCount;
      console.warn(`[Groq] Rate limit reached. Retrying automatically... retryCount=${retryCount + 1} waitMs=${waitMs}`);
      retryCount += 1;
      await delay(waitMs);
    }
  }
}

async function generateQuestions({ role, experienceLevel, resumeText, numQuestions = 3 }) {
  const resume = resumeText ? `Resume: ${resumeText.slice(0, 1500)}` : 'No resume supplied.';
  const prompt = `Create exactly ${numQuestions} interview questions for a ${role} candidate at ${experienceLevel} level. Mix practical and conceptual questions. ${resume}\nReturn only JSON: {"questions":["..."]}`;
  const parsed = parseJson(await generate(prompt, 'generateQuestions'));
  if (!Array.isArray(parsed.questions) || parsed.questions.length !== numQuestions) {
    throw new Error('Unexpected response shape from Groq while generating questions.');
  }
  return parsed.questions;
}

async function scoreAnswers({ role, experienceLevel, questions }) {
  const items = questions.map((q, index) => ({
    index,
    question: q.question_text,
    answer: q.answer_text || '(no answer provided)',
  }));
  const prompt = `Score these ${role} (${experienceLevel}) interview answers from 0-10. Give brief feedback for each. Return only JSON: {"scores":[{"index":0,"score":0,"feedback":"..."}]}.\n${JSON.stringify(items)}`;
  const parsed = parseJson(await generate(prompt, 'scoreAnswers'));
  if (!Array.isArray(parsed.scores) || parsed.scores.length !== questions.length) {
    throw new Error('Unexpected response shape from Groq while scoring answers.');
  }
  return parsed.scores;
}

async function generateOverallFeedback({ role, experienceLevel, questionScores }) {
  const avg = questionScores.reduce((sum, q) => sum + (q.score || 0), 0) / (questionScores.length || 1);
  const prompt = `Summarize this ${role} (${experienceLevel}) interview in 4-6 encouraging sentences. Return only JSON: {"overallScore":${avg.toFixed(1)},"summary":"..."}. Scores and feedback: ${JSON.stringify(questionScores)}`;
  return parseJson(await generate(prompt, 'generateOverallFeedback'));
}

async function transcribeAudio({ buffer, mimeType, language }) {
  const extension = mimeType?.includes('ogg') ? 'ogg' : mimeType?.includes('mp4') ? 'mp4' : 'webm';
  const file = await Groq.toFile(buffer, `interview-answer.${extension}`, { type: mimeType || 'audio/webm' });
  const transcription = await groq.audio.transcriptions.create({
    file,
    model: 'whisper-large-v3-turbo',
    response_format: 'json',
    language: language || undefined,
    temperature: 0,
  });
  return transcription.text;
}

module.exports = { generateQuestions, scoreAnswers, generateOverallFeedback, transcribeAudio };
