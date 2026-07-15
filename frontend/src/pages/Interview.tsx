import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Send, ArrowRight, CheckCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import { api, apiErrorMessage } from '../lib/api';

interface Question {
  id: string;
  question_number: number;
  question_text: string;
  answer_text: string | null;
  score: number | null;
  feedback: string | null;
}

interface Session {
  id: string;
  role: string;
  experience_level: string;
  status: string;
}

export default function Interview() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/api/interview/sessions/${sessionId}`)
      .then(({ data }) => {
        setSession(data.session);
        setQuestions(data.questions);
        const firstUnanswered = data.questions.findIndex((q: Question) => q.score === null);
        setActiveIndex(firstUnanswered === -1 ? data.questions.length - 1 : firstUnanswered);
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const current = questions[activeIndex];
  const allAnswered = questions.length > 0 && questions.every((q) => q.score !== null);

  async function handleSubmitAnswer() {
    if (!current) return;
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/api/interview/answer', {
        questionId: current.id,
        answer,
      });
      setQuestions((prev) => prev.map((q) => (q.id === current.id ? data.question : q)));
      setAnswer('');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFinish() {
    setFinishing(true);
    setError('');
    try {
      await api.post(`/api/interview/${sessionId}/complete`);
      navigate(`/session/${sessionId}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setFinishing(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white/50 mono text-sm">
        <Loader2 className="animate-spin mr-2" size={18} /> Loading session…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <Navbar />

      <div className="max-w-3xl mx-auto px-6 pb-24">
        {session && (
          <div className="mb-8">
            <span className="uppercase tracking-widest text-white/40 text-xs">
              {session.role} · {session.experience_level}
            </span>
            <div className="flex gap-2 mt-4">
              {questions.map((q, i) => (
                <div
                  key={q.id}
                  className={`h-1.5 flex-1 rounded-full ${
                    q.score !== null ? 'bg-accent' : i === activeIndex ? 'bg-white/40' : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {current && (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="liquid-glass rounded-3xl p-6 md:p-10"
            >
              <span className="mono text-white/30 text-sm">
                Question {current.question_number} of {questions.length}
              </span>
              <h2 className="text-2xl md:text-3xl text-white tracking-tight mt-3 mb-8 leading-snug">
                {current.question_text}
              </h2>

              {current.score === null ? (
                <>
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    rows={6}
                    placeholder="Type your answer as you would say it out loud…"
                    className="input-glass mb-4 resize-none"
                  />
                  <button
                    onClick={handleSubmitAnswer}
                    disabled={submitting || !answer.trim()}
                    className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={16} />}
                    {submitting ? 'Scoring your answer…' : 'Submit answer'}
                  </button>
                </>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <div className="liquid-glass rounded-2xl p-5 mb-4">
                    <p className="text-white/50 text-sm mb-2 italic">"{current.answer_text}"</p>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                    <CheckCircle size={18} className="text-accent" />
                    <span className="text-white font-semibold text-lg">{current.score}/10</span>
                  </div>
                  <p className="text-white/60 text-sm leading-relaxed mb-8">{current.feedback}</p>

                  {activeIndex < questions.length - 1 ? (
                    <button
                      onClick={() => setActiveIndex(activeIndex + 1)}
                      className="btn-primary inline-flex items-center gap-2"
                    >
                      Next question <ArrowRight size={16} />
                    </button>
                  ) : allAnswered ? (
                    <button
                      onClick={handleFinish}
                      disabled={finishing}
                      className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
                    >
                      {finishing && <Loader2 size={18} className="animate-spin" />}
                      {finishing ? 'Wrapping up…' : 'Finish interview'}
                    </button>
                  ) : null}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
