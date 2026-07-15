import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { FileUp, ListChecks, MessageSquareText, LineChart } from 'lucide-react';

const STEPS = [
  {
    icon: FileUp,
    title: 'Upload your resume',
    body: 'Drop in a PDF. We read it once, in the browser and on our server — never stored longer than needed to tailor your questions.',
  },
  {
    icon: ListChecks,
    title: 'Pick a role & level',
    body: 'Frontend, backend, Java, Python — whatever you\'re preparing for, at fresher or experienced level.',
  },
  {
    icon: MessageSquareText,
    title: 'Answer real questions',
    body: 'Groq asks a mix of theory, scenario, and project-based questions drawn from your actual background.',
  },
  {
    icon: LineChart,
    title: 'Get scored, honestly',
    body: 'Each answer gets a score out of 10 with specific feedback — plus an overall read on where you stand.',
  },
];

export default function ProcessSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="how-it-works" className="bg-black py-28 md:py-40 px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-5xl md:text-7xl lg:text-8xl text-white tracking-tight mb-16 md:mb-24"
        >
          Four steps <span className="serif-italic text-white/40">to</span> ready.
        </motion.h2>

        <div ref={ref} className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: i * 0.12 }}
              className="liquid-glass rounded-3xl p-6 md:p-8"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="mono text-white/30 text-sm">0{i + 1}</span>
                <div className="liquid-glass rounded-full p-3">
                  <step.icon size={20} className="text-accent" />
                </div>
              </div>
              <h3 className="text-white text-xl md:text-2xl mb-3 tracking-tight">{step.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{step.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
