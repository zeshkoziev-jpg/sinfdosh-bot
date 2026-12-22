-- Foydalanuvchilar
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT UNIQUE NOT NULL,
  username TEXT,
  first_name TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Guruhlar (bot qo'shilgan)
CREATE TABLE IF NOT EXISTS groups (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT UNIQUE NOT NULL,
  title TEXT,
  owner_id BIGINT,
  schedule_json JSONB,
  added_at TIMESTAMP DEFAULT NOW()
);

-- So'rovnomalar
CREATE TABLE IF NOT EXISTS polls (
  id SERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL,
  name TEXT NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  closed_at TIMESTAMP,
  stats_message_id BIGINT
);

-- Ovozlar
CREATE TABLE IF NOT EXISTS poll_votes (
  id SERIAL PRIMARY KEY,
  poll_id INTEGER REFERENCES polls(id) ON DELETE CASCADE,
  telegram_id BIGINT NOT NULL,
  option_id INTEGER NOT NULL,
  voted_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(poll_id, telegram_id)
);

-- Viktorina sessiyalari
CREATE TABLE IF NOT EXISTS quiz_sessions (
  id SERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT DEFAULT 'waiting',
  message_id BIGINT,
  created_at TIMESTAMP DEFAULT NOW(),
  started_at TIMESTAMP
);

-- Viktorina qatnashchilari
CREATE TABLE IF NOT EXISTS quiz_participants (
  id SERIAL PRIMARY KEY,
  quiz_id INTEGER REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  telegram_id BIGINT NOT NULL,
  username TEXT,
  first_name TEXT,
  score INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(quiz_id, telegram_id)
);

-- Umumiy reyting
CREATE TABLE IF NOT EXISTS ratings (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  subject TEXT NOT NULL,
  score INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(telegram_id, group_id, subject)
);

-- Unvonlar
CREATE TABLE IF NOT EXISTS titles (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  title TEXT NOT NULL,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(telegram_id, group_id, title)
);

-- Qoidabuzarliklar
CREATE TABLE IF NOT EXISTS violations (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  type TEXT NOT NULL,
  reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Ketma-ket g'alabalar
CREATE TABLE IF NOT EXISTS user_streaks (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT NOT NULL,
  group_id BIGINT NOT NULL,
  consecutive_wins INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(telegram_id, group_id)
);

-- Avtomatik so'rovnoma hisobi
CREATE TABLE IF NOT EXISTS autopoll_counts (
  id SERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL,
  sent_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ratings_group ON ratings(group_id);
CREATE INDEX IF NOT EXISTS idx_violations_user_day ON violations(telegram_id, created_at);