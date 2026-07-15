const supabase = require('../db');
const groq = require('../services/groqService');
const crypto = require('crypto');

const questionCache = new Map();
const QUESTION_CACHE_TTL_MS = 10 * 60 * 1000;

function questionCacheKey(userId, role, experienceLevel, resumeText) {
  const resumeHash = crypto.createHash('sha256').update(resumeText).digest('hex');
  return `${userId}:${role.trim().toLowerCase()}:${experienceLevel.trim().toLowerCase()}:${resumeHash}`;
}

function cachedQuestions(key) {
  const entry = questionCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt >= QUESTION_CACHE_TTL_MS) {
    questionCache.delete(key);
    return null;
  }
  return entry.questions;
}

function groqErrorMessage(err, fallback) {
  const message = err?.message || '';
  if (message.includes('429') || message.toLowerCase().includes('quota exceeded')) {
    return 'Groq API rate limit is unavailable. Check your Groq API key, plan, and rate limits, then try again.';
  }
  if (message.includes('401') || message.includes('403') || message.toLowerCase().includes('api key')) {
    return 'Groq API authentication failed. Check GROQ_API_KEY in backend/.env.';
  }
  return fallback;
}

// POST /api/interview/start
async function startSession(req, res) {
  try {
    const { role, experienceLevel, resumeId } = req.body;
    if (!role || !experienceLevel) {
      return res.status(400).json({ error: 'Role and experience level are required.' });
    }

    let resumeText = '';
    if (resumeId) {
      const { data: resume } = await supabase
        .from('resumes')
        .select('extracted_text')
        .eq('id', resumeId)
        .eq('user_id', req.user.id)
        .maybeSingle();
      resumeText = resume?.extracted_text || '';
    }

    const cacheKey = questionCacheKey(req.user.id, role, experienceLevel, resumeText);
    let questions = cachedQuestions(cacheKey);
    if (questions) {
      console.info('[Interview] Reusing cached questions.');
    } else {
      questions = await groq.generateQuestions({ role, experienceLevel, resumeText, numQuestions: 3 });
      questionCache.set(cacheKey, { createdAt: Date.now(), questions });
    }

    const { data: session, error: sessionErr } = await supabase
      .from('interview_sessions')
      .insert({
        user_id: req.user.id,
        resume_id: resumeId || null,
        role,
        experience_level: experienceLevel,
        status: 'in_progress',
      })
      .select('*')
      .single();

    if (sessionErr) throw sessionErr;

    const rows = questions.map((q, i) => ({
      session_id: session.id,
      question_number: i + 1,
      question_text: q,
    }));

    const { data: insertedQuestions, error: qErr } = await supabase
      .from('interview_questions')
      .insert(rows)
      .select('id, question_number, question_text');

    if (qErr) throw qErr;

    res.status(201).json({ session, questions: insertedQuestions });
  } catch (err) {
    console.error('startSession error:', err);
    res.status(500).json({ error: groqErrorMessage(err, 'Could not start interview. Please try again.') });
  }
}

// POST /api/interview/answer
async function submitAnswer(req, res) {
  try {
    const { questionId, answer } = req.body;
    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required.' });
    }

    const { data: question, error: qErr } = await supabase
      .from('interview_questions')
      .select('*, interview_sessions!inner(user_id, role, experience_level)')
      .eq('id', questionId)
      .single();

    if (qErr || !question) {
      return res.status(404).json({ error: 'Question not found.' });
    }
    if (question.interview_sessions.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to answer this question.' });
    }

    const { data: updated, error: updateErr } = await supabase
      .from('interview_questions')
      .update({
        answer_text: answer,
        // The unchanged frontend uses a non-null score to advance to the next question.
        // These placeholder values are replaced by one batch Groq call on completion.
        score: 0,
        feedback: 'Answer saved. It will be evaluated when you finish the interview.',
      })
      .eq('id', questionId)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    res.json({ question: updated });
  } catch (err) {
    console.error('submitAnswer error:', err);
    res.status(500).json({ error: groqErrorMessage(err, 'Could not save answer. Please try again.') });
  }
}

// POST /api/interview/:sessionId/complete
async function completeSession(req, res) {
  try {
    const { sessionId } = req.params;

    const { data: session, error: sErr } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', req.user.id)
      .single();

    if (sErr || !session) {
      return res.status(404).json({ error: 'Session not found.' });
    }

    const { data: questions, error: qErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('session_id', sessionId)
      .order('question_number', { ascending: true });

    if (qErr) throw qErr;

    const answered = questions.filter((q) => q.answer_text && q.answer_text.trim());
    if (answered.length === 0) {
      return res.status(400).json({ error: 'Answer at least one question before completing.' });
    }

    const scores = await groq.scoreAnswers({
      role: session.role,
      experienceLevel: session.experience_level,
      questions,
    });
    const scoresByIndex = new Map(scores.map((item) => [item.index, item]));
    const scoreUpdates = await Promise.all(
      questions.map((question, index) => {
        const result = scoresByIndex.get(index);
        if (typeof result?.score !== 'number' || typeof result?.feedback !== 'string') {
          throw new Error('Unexpected response shape from Groq while scoring answers.');
        }
        return supabase
          .from('interview_questions')
          .update({ score: result.score, feedback: result.feedback })
          .eq('id', question.id);
      })
    );
    const failedUpdate = scoreUpdates.find(({ error }) => error);
    if (failedUpdate) throw failedUpdate.error;

    const { overallScore, summary } = await groq.generateOverallFeedback({
      role: session.role,
      experienceLevel: session.experience_level,
      questionScores: questions.map((q, index) => {
        const result = scoresByIndex.get(index);
        return { score: result.score, feedback: result.feedback };
      }),
    });

    const { data: updatedSession, error: updateErr } = await supabase
      .from('interview_sessions')
      .update({
        status: 'completed',
        overall_score: overallScore,
        overall_feedback: summary,
        completed_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    const { data: scoredQuestions, error: scoredQuestionsErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('session_id', sessionId)
      .order('question_number', { ascending: true });
    if (scoredQuestionsErr) throw scoredQuestionsErr;

    res.json({ session: updatedSession, questions: scoredQuestions });
  } catch (err) {
    console.error('completeSession error:', err);
    res.status(500).json({ error: groqErrorMessage(err, 'Could not complete interview. Please try again.') });
  }
}

// GET /api/interview/sessions
async function listSessions(req, res) {
  try {
    const { data, error } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ sessions: data });
  } catch (err) {
    console.error('listSessions error:', err.message);
    res.status(500).json({ error: 'Could not load interview history.' });
  }
}

// GET /api/interview/sessions/:sessionId
async function getSession(req, res) {
  try {
    const { sessionId } = req.params;

    const { data: session, error: sErr } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', req.user.id)
      .single();

    if (sErr || !session) {
      return res.status(404).json({ error: 'Session not found.' });
    }

    const { data: questions, error: qErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('session_id', sessionId)
      .order('question_number', { ascending: true });

    if (qErr) throw qErr;

    res.json({ session, questions });
  } catch (err) {
    console.error('getSession error:', err.message);
    res.status(500).json({ error: 'Could not load session.' });
  }
}

module.exports = { startSession, submitAnswer, completeSession, listSessions, getSession };
