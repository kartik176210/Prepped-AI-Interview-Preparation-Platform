import { Link, useNavigate } from 'react-router-dom';
import { Terminal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="relative z-20 px-6 py-6">
      <nav className="liquid-glass rounded-full max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Terminal size={22} className="text-accent" />
          <span className="text-white font-semibold text-lg">Prepped</span>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-white/70">
          <Link to="/#how-it-works" className="hover:text-white transition-colors">
            How it works
          </Link>
          {user && (
            <Link to="/history" className="hover:text-white transition-colors">
              History
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden sm:inline text-white/60 text-sm">Hi, {user.name.split(' ')[0]}</span>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="liquid-glass rounded-full px-5 py-2 text-white text-sm font-medium hover:bg-white/5 transition-colors"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-white/80 hover:text-white text-sm font-medium">
                Log in
              </Link>
              <Link
                to="/signup"
                className="liquid-glass rounded-full px-5 py-2 text-white text-sm font-medium hover:bg-white/5 transition-colors"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
