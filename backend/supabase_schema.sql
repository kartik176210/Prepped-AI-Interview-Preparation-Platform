-- ============================================================
-- AI Interview Preparation Platform — Supabase schema
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

create extension if not exists "uuid-ossp";

-- Users (we manage auth ourselves with JWT + bcrypt, not Supabase Auth)
create table if not exists users (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text unique not null,
  password_hash text not null,
  created_at timestamptz default now()
);

-- Resumes uploaded by users
create table if not exists resumes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade,
  file_name text not null,
  file_url text,          -- public URL if stored in Supabase Storage
  extracted_text text,    -- parsed resume text used for prompting Groq
  created_at timestamptz default now()
);

-- Interview sessions
create table if not exists interview_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade,
  resume_id uuid references resumes(id) on delete set null,
  role text not null,             -- e.g. Frontend, Backend, Java, Python
  experience_level text not null, -- e.g. Fresher, 1-3 years
  status text default 'in_progress', -- in_progress | completed
  overall_score numeric,
  overall_feedback text,
  created_at timestamptz default now(),
  completed_at timestamptz
);

-- Individual questions within a session
create table if not exists interview_questions (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid references interview_sessions(id) on delete cascade,
  question_number int not null,
  question_text text not null,
  answer_text text,
  score numeric,          -- 0-10
  feedback text,
  created_at timestamptz default now()
);

create index if not exists idx_resumes_user on resumes(user_id);
create index if not exists idx_sessions_user on interview_sessions(user_id);
create index if not exists idx_questions_session on interview_questions(session_id);

-- ============================================================
-- Notes:
-- - We use the Supabase service_role key from the backend only,
--   so Row Level Security (RLS) can stay OFF for simplicity here.
--   If you later call Supabase directly from the frontend, turn
--   RLS on and write policies scoped to auth.uid().
-- ============================================================
