-- The best quiz score someone has reached in each lesson.
create table lesson_progress (
  user_id uuid not null references users on delete cascade,
  lesson text not null,
  score smallint not null check (score >= 0),
  total smallint not null check (total > 0),
  done_at timestamptz not null default now(),
  primary key (user_id, lesson),
  check (score <= total)
);

-- How someone wants to split their income, and the cover they say they have.
create table money_plans (
  user_id uuid primary key references users on delete cascade,
  needs smallint not null default 50,
  wants smallint not null default 30,
  savings smallint not null default 20,
  health_cover boolean not null default false,
  life_cover boolean not null default false,
  check (needs >= 0 and wants >= 0 and savings >= 0 and needs + wants + savings = 100)
);
