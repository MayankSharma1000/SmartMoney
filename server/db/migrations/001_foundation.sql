-- Amounts are whole paise (or cents), so sums are always exact.
-- Dates are calendar days. A user's records are deleted with the user.

create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  recovery_hash text,
  date_of_birth date,
  currency text not null default 'INR',
  monthly_income bigint check (monthly_income >= 0),
  employment_type text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Only a hash of the cookie is kept, so a copy of this table logs nobody in.
create table sessions (
  token_hash text primary key,
  user_id uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user on sessions (user_id);

create table recurring (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  category text not null,
  amount bigint not null check (amount > 0),
  frequency text not null check (frequency in ('Weekly', 'Monthly', 'Quarterly', 'Yearly')),
  next_due_date date not null,
  -- Keeps a bill due on the 31st on the 31st after a shorter month.
  due_day smallint not null check (due_day between 1 and 31),
  payment_method text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index recurring_due on recurring (user_id, next_due_date);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'income')),
  title text not null check (char_length(title) between 2 and 100),
  category text not null,
  amount bigint not null check (amount > 0),
  payment_method text not null,
  note text not null default '' check (char_length(note) <= 500),
  date date not null,
  recurring_id uuid references recurring on delete set null,
  recurring_date date,
  created_at timestamptz not null default now(),
  -- One payment per bill per due date.
  unique (recurring_id, recurring_date)
);
create index transactions_newest on transactions (user_id, date desc, created_at desc, id);

create table budgets (
  user_id uuid not null references users on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount bigint not null check (amount > 0),
  primary key (user_id, month)
);

create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  category text not null,
  target bigint not null check (target > 0),
  saved bigint not null default 0 check (saved >= 0),
  target_date date,
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  check (saved <= target)
);
create index goals_user on goals (user_id, created_at desc);

create table holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  type text not null,
  invested bigint not null check (invested > 0),
  value bigint not null check (value >= 0),
  purchase_date date not null,
  platform text not null default '' check (char_length(platform) <= 100),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now()
);
create index holdings_user on holdings (user_id, created_at desc);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  name text not null,
  email text not null,
  message text not null check (char_length(message) between 5 and 1000),
  status text not null default 'New',
  created_at timestamptz not null default now()
);
create index feedback_user on feedback (user_id, created_at desc);
