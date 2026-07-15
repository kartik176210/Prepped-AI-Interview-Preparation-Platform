import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileUp, CheckCircle2, Loader2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import { api, apiErrorMessage } from '../lib/api';

interface Resume {
  id: string;
  file_name: string;
  created_at: string;
}

const ROLES = ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Java Developer', 'Python Developer', 'Data Analyst'];
const LEVELS = ['Fresher', '1-3 years', '3-5 years', '5+ years'];

export default function Dashboard() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [role, setRole] = useState(ROLES[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/resume')
      .then(({ data }) => {
        setResumes(data.resumes);
        if (data.resumes[0]) setSelectedResumeId(data.resumes[0].id);
      })
      .catch(() => {});
  }, []);

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('resume', file);
      const { data } = await api.post('/api/resume/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResumes((prev) => [data.resume, ...prev]);
      setSelectedResumeId(data.resume.id);
      setFile(null);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleStart() {
    setStarting(true);
    setError('');
    try {
      const { data } = await api.post('/api/interview/start', {
        role,
        experienceLevel: level,
        resumeId: selectedResumeId || null,
      });
      navigate(`/interview/${data.session.id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="min-h-screen bg-black relative">
      <Navbar />

      <div className="relative z-10 max-w-3xl mx-auto px-6 pb-24">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl text-white tracking-tight mb-2"
        >
          Set up your mock interview
        </motion.h1>
        <p className="text-white/50 mb-10">A resume is optional but makes the questions much sharper.</p>

        {error && (
          <div className="mb-6 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        {/* Resume upload */}
        <div className="liquid-glass rounded-3xl p-6 md:p-8 mb-6">
          <span className="uppercase tracking-widest text-white/40 text-xs">Step 1 — Resume</span>
          <h2 className="text-white text-xl mt-3 mb-4">Upload a PDF resume</h2>

          <label className="flex items-center gap-3 liquid-glass rounded-xl px-4 py-4 cursor-pointer hover:bg-white/5 transition-colors mb-4">
            <FileUp size={18} className="text-accent shrink-0" />
            <span className="text-white/70 text-sm truncate">
              {file ? file.name : 'Choose a PDF file'}
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>

          {file && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="btn-primary text-sm mb-2 disabled:opacity-50 inline-flex items-center gap-2"
            >
              {uploading && <Loader2 size={16} className="animate-spin" />}
              {uploading ? 'Uploading…' : 'Upload resume'}
            </button>
          )}

          {resumes.length > 0 && (
            <div className="mt-4">
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Or use a previous upload</p>
              <div className="space-y-2">
                {resumes.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedResumeId(r.id)}
                    className={`w-full flex items-center justify-between text-left px-4 py-3 rounded-xl text-sm transition-colors ${
                      selectedResumeId === r.id
                        ? 'bg-accent/10 text-white border border-accent/30'
                        : 'text-white/60 hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span className="truncate">{r.file_name}</span>
                    {selectedResumeId === r.id && <CheckCircle2 size={16} className="text-accent shrink-0" />}
                  </button>
                ))}
                <button
                  onClick={() => setSelectedResumeId('')}
                  className="text-white/30 text-xs hover:text-white/60"
                >
                  Skip resume for this session
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Role & level */}
        <div className="liquid-glass rounded-3xl p-6 md:p-8 mb-6">
          <span className="uppercase tracking-widest text-white/40 text-xs">Step 2 — Role</span>
          <h2 className="text-white text-xl mt-3 mb-4">What are you preparing for?</h2>

          <label className="block text-white/50 text-xs uppercase tracking-widest mb-2">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="input-glass mb-5 appearance-none"
          >
            {ROLES.map((r) => (
              <option key={r} value={r} className="bg-black">
                {r}
              </option>
            ))}
          </select>

          <label className="block text-white/50 text-xs uppercase tracking-widest mb-2">Experience level</label>
          <select value={level} onChange={(e) => setLevel(e.target.value)} className="input-glass appearance-none">
            {LEVELS.map((l) => (
              <option key={l} value={l} className="bg-black">
                {l}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleStart}
          disabled={starting}
          className="btn-primary w-full text-base py-4 disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          {starting && <Loader2 size={18} className="animate-spin" />}
          {starting ? 'Generating your questions…' : 'Start mock interview'}
        </button>
      </div>
    </div>
  );
}
