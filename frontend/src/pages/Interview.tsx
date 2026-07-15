import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Send, ArrowRight, CheckCircle, Mic, Square } from 'lucide-react';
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
  const [isListening, setIsListening] = useState(false);
  const [isWhisperRecording, setIsWhisperRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const answerBeforeListeningRef = useRef('');
  const dictatedTranscriptRef = useRef('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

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

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRecognition));
    return () => {
      recognitionRef.current?.abort();
      mediaRecorderRef.current?.stop();
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const current = questions[activeIndex];
  const allAnswered = questions.length > 0 && questions.every((q) => q.score !== null);

  async function handleSubmitAnswer() {
    if (!current) return;
    recognitionRef.current?.stop();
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

  function toggleSpeechRecognition() {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }
    const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    setError('');
    answerBeforeListeningRef.current = answer.trimEnd();
    dictatedTranscriptRef.current = '';
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || 'en-US';
    recognition.onresult = (event) => {
      let transcript = '';
      for (let index = 0; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      dictatedTranscriptRef.current = transcript.trimStart();
      const prefix = answerBeforeListeningRef.current;
      setAnswer(prefix ? `${prefix} ${dictatedTranscriptRef.current}` : dictatedTranscriptRef.current);
    };
    recognition.onerror = (event) => {
      const messages: Record<string, string> = {
        'not-allowed': 'Microphone access was denied. Allow microphone access for this site, then try again.',
        'service-not-allowed': 'Your browser has disabled its speech recognition service. Try Chrome with its default settings or type your answer.',
        network: 'Browser speech recognition is unavailable on this network. Use “Record with Whisper” below instead.',
        'audio-capture': 'No microphone was found. Connect or enable a microphone, then try again.',
        'no-speech': 'No speech was detected. Check your microphone and start recording again.',
        'language-not-supported': 'Your browser does not support speech recognition for this language. Try English (US) or type your answer.',
      };
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setError(messages[event.error] || `Speech recognition error: ${event.error}. Please try again or type your answer.`);
      }
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setError('Voice recording is already starting or active. Wait a moment and try again.');
    }
  }

  async function toggleWhisperRecording() {
    if (isWhisperRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    try {
      setError('');
      answerBeforeListeningRef.current = answer.trimEnd();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordingStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        setIsWhisperRecording(false);
        recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        mediaRecorderRef.current = null;
        const audio = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (!audio.size) return;

        setTranscribing(true);
        try {
          const formData = new FormData();
          formData.append('audio', audio, 'interview-answer.webm');
          formData.append('language', navigator.language.split('-')[0]);
          const { data } = await api.post('/api/voice/transcribe', formData);
          const transcript = String(data.text || '').trim();
          if (!transcript) throw new Error('No speech was detected.');
          const prefix = answerBeforeListeningRef.current;
          setAnswer(prefix ? `${prefix} ${transcript}` : transcript);
        } catch (err) {
          setError(err instanceof Error && err.message === 'No speech was detected.' ? err.message : apiErrorMessage(err));
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start();
      setIsWhisperRecording(true);
    } catch {
      setError('Microphone access was denied or unavailable. Allow microphone access and try again.');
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
                  <div className="flex flex-wrap items-center gap-3">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={toggleSpeechRecognition}
                        disabled={submitting}
                        aria-pressed={isListening}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition disabled:opacity-50 ${
                          isListening ? 'border-red-400/50 bg-red-500/15 text-red-100' : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                        }`}
                      >
                        {isListening ? <Square size={15} fill="currentColor" /> : <Mic size={16} />}
                        {isListening ? 'Stop recording' : 'Answer with voice'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={toggleWhisperRecording}
                      disabled={submitting || transcribing}
                      aria-pressed={isWhisperRecording}
                      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition disabled:opacity-50 ${
                        isWhisperRecording
                          ? 'border-red-400/50 bg-red-500/15 text-red-100'
                          : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {transcribing ? <Loader2 size={16} className="animate-spin" /> : isWhisperRecording ? <Square size={15} fill="currentColor" /> : <Mic size={16} />}
                      {transcribing ? 'Transcribing…' : isWhisperRecording ? 'Stop recording' : 'Record with Whisper'}
                    </button>
                    <button
                      onClick={handleSubmitAnswer}
                      disabled={submitting || !answer.trim()}
                      className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
                    >
                      {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={16} />}
                      {submitting ? 'Scoring your answer…' : 'Submit answer'}
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-white/35">
                    {speechSupported
                      ? 'Use browser dictation or Record with Whisper, then edit your transcript before submitting.'
                      : 'Record with Whisper to transcribe your answer, then edit it before submitting.'}
                  </p>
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
