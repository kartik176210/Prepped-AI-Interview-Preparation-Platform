# Prepped — AI Interview Preparation Platform

A full-stack app where you upload a resume, pick a role and experience level, get
AI-generated interview questions, answer them, and get scored with feedback —
plus a history of every past session.

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + framer-motion + lucide-react
- **Backend:** Node.js + Express
- **Database:** Supabase (Postgres)
- **AI:** Groq API
- **Auth:** JWT + bcrypt (rolled ourselves — not Supabase Auth)
- **File upload:** Multer (PDF resumes, parsed with pdf-parse, text stored, file discarded)

The visual design (dark background, "liquid glass" panels, Instrument Serif
display type) follows the look you gave me. I swapped the hero's background
**video** for an animated code-editor-style panel built in CSS/framer-motion,
since the original videos live on someone else's CDN — everything you see here
is original.

---

## 1. What you need before you start

You need three things, all free to obtain:

1. **A Supabase project** (Postgres database + API keys)
2. **A Groq API key** (the AI that writes and scores questions)
3. **Node.js 18+** installed locally, and a GitHub account if you want to deploy

---

## 2. Get your Supabase project & keys

1. Go to **https://supabase.com** → sign up (GitHub login is fastest) → **New project**.
2. Pick a name, a database password (save it somewhere), and a region close to you → **Create new project**. Wait ~2 minutes for it to provision.
3. Once it's ready, open **SQL Editor** (left sidebar) → **New query**.
4. Open `backend/supabase_schema.sql` from this project, paste its entire contents into the editor, and click **Run**. This creates the `users`, `resumes`, `interview_sessions`, and `interview_questions` tables.
5. Go to **Project Settings → API** (gear icon, bottom left → API). You need two values from this page:
   - **Project URL** → this is your `SUPABASE_URL`
   - **service_role secret** (under "Project API keys") → this is your `SUPABASE_SERVICE_ROLE_KEY`

   ⚠️ The `service_role` key bypasses all database security rules — it's meant for trusted backend servers only. Never expose it in frontend code or commit it to a public repo. This project only ever uses it inside `backend/`, which is correct.

---

## 3. Get your Groq API key

1. Go to **https://console.groq.com/keys**.
2. Sign in with a Google account → **Create API key** → choose (or create) a Google Cloud project when prompted.
3. Copy the key. This is your `GROQ_API_KEY`.
4. The free tier is generous enough for personal projects and demos; if you hit rate limits while testing, just wait a minute and retry.

---

## 4. Run it locally

### Backend

```bash
cd backend
cp .env.example .env
```

Open `.env` and fill in:
```
SUPABASE_URL=...              # from step 2
SUPABASE_SERVICE_ROLE_KEY=... # from step 2
JWT_SECRET=...                # any long random string — e.g. run: openssl rand -hex 32
GROQ_API_KEY=...              # from step 3
GROQ_MODEL=llama-3.3-70b-versatile
```

Then:
```bash
npm install
npm run dev
```
The API runs at `http://localhost:5000`. Visit `http://localhost:5000/api/health` — you should see `{"status":"ok"}`.

### Frontend

In a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Visit `http://localhost:5173`. `VITE_API_URL` in `.env` already defaults to `http://localhost:5000` for local dev.

Sign up, upload a resume, pick a role, and try a full mock interview end to end before you deploy.

---

## 5. Deploy

### Backend → Render (or Railway)

**Render:**
1. Push this whole folder to a GitHub repo.
2. On **render.com** → **New → Web Service** → connect your repo.
3. **Root directory:** `backend`
4. **Build command:** `npm install`
5. **Start command:** `npm start`
6. Add all the variables from `backend/.env.example` under **Environment** (with your real values). Set `CLIENT_URL` to your Vercel frontend URL once you have it (step below) — you can update it later.
7. Deploy. Note the resulting URL, e.g. `https://prepped-api.onrender.com`.

**Railway** works the same way: new project → deploy from GitHub → set root directory to `backend` → add the same env vars → it auto-detects `npm start`.

> Free tiers on Render/Railway spin down when idle, so the first request after inactivity can take 20–30 seconds — that's normal, not a bug.

### Frontend → Vercel

1. On **vercel.com** → **New Project** → import the same GitHub repo.
2. **Root directory:** `frontend`
3. Framework preset: **Vite** (auto-detected).
4. Add environment variable: `VITE_API_URL` = your Render/Railway backend URL from above (no trailing slash).
5. Deploy.
6. Go back to your backend's env vars and set `CLIENT_URL` to this Vercel URL (e.g. `https://prepped.vercel.app`), then redeploy the backend so CORS allows it.

That's it — sign up on the live site and run a real session to confirm everything's connected.

---

## 6. Project structure

```
ai-interview-platform/
├── frontend/                  React + Vite + Tailwind app
│   └── src/
│       ├── pages/             Landing, Login, Signup, Dashboard, Interview, SessionDetail, History
│       ├── components/        Navbar, AmbientBackground, section components, ProtectedRoute
│       ├── context/           AuthContext (JWT stored in localStorage)
│       └── lib/api.ts         Axios instance with auth interceptor
│
├── backend/
│   ├── routes/                auth.js, resume.js, interview.js
│   ├── controllers/           authController, resumeController, interviewController
│   ├── middleware/            auth.js (JWT check), upload.js (multer/PDF)
│   ├── services/groqService.js     All Groq prompts live here
│   ├── prompts/               (reserved for further prompt tweaks)
│   ├── db.js                  Supabase client
│   ├── supabase_schema.sql    Run this once in Supabase's SQL editor
│   └── server.js
│
└── README.md                  ← you are here
```

## 7. How the AI flow works

1. **Dashboard** lets you upload a PDF (parsed server-side with `pdf-parse`, extracted text saved, the PDF itself discarded after parsing) and choose a role + experience level.
2. **`POST /api/interview/start`** sends your resume text + role + level to Groq, asks for three questions as JSON, and stores them.
3. **`POST /api/interview/answer`** saves each answer; completion sends them to Groq in one scoring request.
4. **`POST /api/interview/:id/complete`** makes one final Groq request for an overall summary.
5. **History** and **Session detail** pages just read this back from Supabase.

## 8. Things worth knowing before your resume/portfolio review

- Passwords are hashed with bcrypt, never stored in plaintext.
- JWTs expire after 7 days by default (`JWT_EXPIRES_IN`).
- Resume PDFs are deleted from disk right after text extraction — only the extracted text persists, which keeps storage light and avoids holding onto files longer than needed.
- Row Level Security (RLS) is intentionally left off in the schema since only your backend (using the `service_role` key) talks to Supabase. If you ever call Supabase directly from the frontend, turn RLS on first.
