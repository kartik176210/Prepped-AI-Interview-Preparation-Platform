import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const CARDS = [
  {
    tag: 'Personalized',
    title: 'Questions from your resume',
    description:
      'We parse your actual projects and skills so questions feel like a real interviewer read your resume — because one did.',
  },
  {
    tag: 'Honest',
    title: 'Scoring you can trust',
    description:
      'No participation trophies. Every answer gets a 0–10 score and a specific reason why, so you know exactly what to fix.',
  },
];

export default function FeaturesSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section className="relative bg-black py-28 md:py-40 px-6 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.02)_0%,_transparent_60%)]" />
      <div className="relative max-w-6xl mx-auto">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="flex items-end justify-between mb-12"
        >
          <h2 className="text-3xl md:text-5xl text-white tracking-tight">Built to be used before the real thing</h2>
          <span className="hidden md:inline text-white/40 text-sm">What it does</span>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {CARDS.map((card, i) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 50 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, delay: i * 0.15 }}
              className="liquid-glass rounded-3xl p-6 md:p-8"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="uppercase tracking-widest text-white/40 text-xs">{card.tag}</span>
                <div className="liquid-glass rounded-full p-2">
                  <ArrowUpRight size={16} className="text-white/70" />
                </div>
              </div>
              <h3 className="text-white text-xl md:text-2xl mb-3 tracking-tight">{card.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{card.description}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-12 text-center"
        >
          <Link to="/signup" className="btn-primary inline-block">
            Start your first mock interview
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
