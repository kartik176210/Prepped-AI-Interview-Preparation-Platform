import { motion } from 'framer-motion';

/**
 * Signature visual: a faint "terminal readout" of interview Q&A scrolling
 * behind glass, with two slow-drifting glow blobs. Evokes a mock interview
 * happening in real time, in the same dark code-editor register as the rest
 * of the product — without pulling in any third-party video assets.
 */
const LINES = [
  '> role: frontend  ·  level: fresher',
  '? Explain the virtual DOM and why it improves render performance.',
  '$ scoring answer...  8.5/10',
  '? Walk me through how you would debounce a search input.',
  '$ scoring answer...  7.0/10',
  '? What happens when you call setState inside a loop?',
  '$ scoring answer...  9/10',
  '> session complete — overall score 8.2/10',
];

export default function AmbientBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        className="absolute -top-40 -left-40 w-[32rem] h-[32rem] rounded-full bg-accent/10 blur-[120px]"
        animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-0 right-0 w-[28rem] h-[28rem] rounded-full bg-white/5 blur-[120px]"
        animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="absolute inset-0 flex items-center justify-center opacity-[0.16]">
        <div className="mono text-sm md:text-base leading-8 text-white text-left w-full max-w-2xl px-6">
          {LINES.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0] }}
              transition={{
                duration: 6,
                delay: i * 1.1,
                repeat: Infinity,
                repeatDelay: LINES.length * 1.1 - 6,
              }}
              className={line.startsWith('?') ? 'text-accent' : 'text-white'}
            >
              {line}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black" />
    </div>
  );
}
