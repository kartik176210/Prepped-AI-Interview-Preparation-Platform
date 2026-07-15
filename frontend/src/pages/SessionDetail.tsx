import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Award } from 'lucide-react';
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
  overall_score: number | null;
  overall_feedback: string | null;
  created_at: string;
}

export default function SessionDetail() {
  const { sessionId } = useParams();
  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/api/interview/sessions/${sessionId}`)
      .then(({ data }) => {
        setSession(data.session);
        setQuestions(data.questions);
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white/50 mono text-sm">
        <Loader2 className="animate-spin mr-2" size={18} /> Loading results…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 pb-24">
        {error && (
          <div className="mb-6 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        {session && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="liquid-glass rounded-3xl p-8 md:p-10 mb-8 text-center"
            >
              <span className="uppercase tracking-widest text-white/40 text-xs">
                {session.role} · {session.experience_level}
              </span>
              <div className="flex items-center justify-center gap-3 mt-6 mb-4">
                <Award size={28} className="text-accent" />
                <span className="text-5xl text-white font-serif serif-italic">
                  {session.overall_score ?? '—'}
                  <span className="text-white/30 text-2xl">/10</span>
                </span>
              </div>
              {session.overall_feedback && (
                <p className="text-white/60 text-sm md:text-base leading-relaxed max-w-xl mx-auto">
                  {session.overall_feedback}
                </p>
              )}
            </motion.div>

            <div className="space-y-4">
              {questions.map((q, i) => (
                <motion.div
                  key={q.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="liquid-glass rounded-2xl p-6"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <p className="text-white text-base md:text-lg tracking-tight">{q.question_text}</p>
                    <span className="mono text-accent text-sm shrink-0">
                      {q.score !== null ? `${q.score}/10` : '—'}
                    </span>
                  </div>
                  {q.answer_text && (
                    <p className="text-white/40 text-sm italic mb-2">"{q.answer_text}"</p>
                  )}
                  {q.feedback && <p className="text-white/60 text-sm leading-relaxed">{q.feedback}</p>}
                </motion.div>
              ))}
            </div>

            <div className="flex gap-4 mt-10 justify-center">
              <Link to="/dashboard" className="btn-primary">
                Start another mock interview
              </Link>
              <Link to="/history" className="btn-ghost">
                View all sessions
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
