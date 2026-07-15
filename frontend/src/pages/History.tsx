import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, ChevronRight, Clock } from 'lucide-react';
import Navbar from '../components/Navbar';
import { api, apiErrorMessage } from '../lib/api';

interface Session {
  id: string;
  role: string;
  experience_level: string;
  status: string;
  overall_score: number | null;
  created_at: string;
}

export default function History() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/interview/sessions')
      .then(({ data }) => setSessions(data.sessions))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-black">
      <Navbar />
      <div className="max-w-3xl mx-auto px-6 pb-24">
        <h1 className="text-4xl md:text-5xl text-white tracking-tight mb-2">Your sessions</h1>
        <p className="text-white/50 mb-10">Every mock interview you've run, with your scores.</p>

        {error && (
          <div className="mb-6 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-white/50 mono text-sm flex items-center gap-2">
            <Loader2 className="animate-spin" size={16} /> Loading…
          </div>
        ) : sessions.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-10 text-center">
            <p className="text-white/50 mb-6">No sessions yet — your first one is one click away.</p>
            <Link to="/dashboard" className="btn-primary">
              Start a mock interview
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((s, i) => (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to={`/session/${s.id}`}
                  className="liquid-glass rounded-2xl p-5 flex items-center justify-between hover:bg-white/5 transition-colors"
                >
                  <div>
                    <p className="text-white tracking-tight">
                      {s.role} <span className="text-white/40">· {s.experience_level}</span>
                    </p>
                    <p className="text-white/40 text-xs mt-1 flex items-center gap-1.5">
                      <Clock size={12} />
                      {new Date(s.created_at).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                      {' · '}
                      {s.status === 'completed' ? 'Completed' : 'In progress'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    {s.overall_score !== null && (
                      <span className="mono text-accent text-sm">{s.overall_score}/10</span>
                    )}
                    <ChevronRight size={18} className="text-white/30" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
