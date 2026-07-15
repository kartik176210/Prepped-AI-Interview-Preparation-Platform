import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import AboutSection from '../components/AboutSection';
import ProcessSection from '../components/ProcessSection';
import FeaturesSection from '../components/FeaturesSection';
import { useAuth } from '../context/AuthContext';

const headline = 'Practice with clarity. Walk into every interview prepared.';

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="prepped-showcase">
      <div className="prepped-splash" aria-hidden="true">
        {Array.from({ length: 10 }).map((_, index) => <span key={index} />)}
      </div>

      <section className="prepped-hero">
        <div className="prepped-hero-art" aria-hidden="true">
          <div className="prepped-orb prepped-orb-one" />
          <div className="prepped-orb prepped-orb-two" />
          <div className="prepped-grid" />
          <div className="prepped-terminal-card">
            <span className="prepped-terminal-dot" />
            <span className="prepped-terminal-line line-wide" />
            <span className="prepped-terminal-line" />
            <span className="prepped-terminal-line line-short" />
            <span className="prepped-terminal-prompt">&gt; interview_ready</span>
          </div>
        </div>

        <div className="relative z-20"><Navbar /></div>

        <div className="prepped-hero-copy">
          <h1>
            {headline.split(' ').map((word, index) => (
              <span key={`${word}-${index}`} style={{ animationDelay: `${0.95 + index * 0.055}s` }}>
                {word}
              </span>
            ))}
          </h1>
          <Link to={user ? '/dashboard' : '/signup'} className="prepped-cta">
            <span>{user ? 'Go to your dashboard' : 'Start practicing now'}</span>
            <i><ArrowUpRight size={20} /></i>
          </Link>
        </div>

        <div className="prepped-display" aria-hidden="true">PREPPED</div>
        <p className="prepped-caption">AI-powered interview practice, tailored to your resume and goals.</p>
      </section>

      <AboutSection />
      <ProcessSection />
      <FeaturesSection />

      <footer className="border-t border-white/5 px-6 py-10 text-center text-white/30 text-xs mono">
        Built for the moment before the interview starts.
      </footer>
    </div>
  );
}
