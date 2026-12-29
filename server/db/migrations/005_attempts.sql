-- Counts tries at logging in, signing up and opening demos. Kept here because the
-- live site runs as several copies that share no memory.
create table attempts (
  key text primary key,
  hits integer not null,
  resets_at timestamptz not null
);
create index attempts_resets_at on attempts (resets_at);
