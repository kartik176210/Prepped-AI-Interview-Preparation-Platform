import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import AmbientBackground from '../components/AmbientBackground';
import { useAuth } from '../context/AuthContext';
import { apiErrorMessage } from '../lib/api';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(name, email, password);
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

      <div className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          onSubmit={handleSubmit}
          className="liquid-glass rounded-3xl p-8 md:p-10 w-full max-w-md"
        >
          <h1 className="text-3xl text-white tracking-tight mb-2">Create your account</h1>
          <p className="text-white/50 text-sm mb-8">Takes about 30 seconds.</p>

          {error && (
            <div className="mb-4 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <label className="block text-white/50 text-xs uppercase tracking-widest mb-2">Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-glass mb-5"
            placeholder="Kartik Sharma"
          />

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
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-glass mb-8"
            placeholder="At least 6 characters"
          />

          <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
            {loading ? 'Creating account…' : 'Sign up'}
          </button>

          <p className="mt-6 text-center text-white/40 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-accent hover:underline">
              Log in
            </Link>
          </p>
        </motion.form>
      </div>
    </div>
  );
}
