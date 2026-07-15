import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import AmbientBackground from '../components/AmbientBackground';
import { useAuth } from '../context/AuthContext';
import { apiErrorMessage } from '../lib/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden flex flex-col">
      <AmbientBackground />
      <div className="relative z-20">
        <Navbar />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center px-6">
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          onSubmit={handleSubmit}
          className="liquid-glass rounded-3xl p-8 md:p-10 w-full max-w-md"
        >
          <h1 className="text-3xl text-white tracking-tight mb-2">Welcome back</h1>
          <p className="text-white/50 text-sm mb-8">Log in to continue your prep.</p>

          {error && (
            <div className="mb-4 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <label className="block text-white/50 text-xs uppercase tracking-widest mb-2">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-glass mb-5"
            placeholder="you@example.com"
          />

          <label className="block text-white/50 text-xs uppercase tracking-widest mb-2">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-glass mb-8"
            placeholder="••••••••"
          />

          <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
            {loading ? 'Logging in…' : 'Log in'}
          </button>

          <p className="mt-6 text-center text-white/40 text-sm">
            Don't have an account?{' '}
            <Link to="/signup" className="text-accent hover:underline">
              Sign up
            </Link>
          </p>
        </motion.form>
      </div>
    </div>
  );
}
