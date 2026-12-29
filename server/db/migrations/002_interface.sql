-- Demo accounts hold sample data only and are removed after this time.
alter table users add demo_until timestamptz;
create index users_demo on users (demo_until) where demo_until is not null;

-- How much someone plans to put into a goal each week or month.
alter table goals
  add plan bigint check (plan > 0),
  add plan_period text not null default 'month' check (plan_period in ('week', 'month'));

-- Every change to what a goal holds, so this month's saving is not counted twice.
create table goal_deposits (
  id bigint generated always as identity primary key,
  goal_id uuid not null references goals on delete cascade,
  user_id uuid not null references users on delete cascade,
  amount bigint not null check (amount <> 0),
  date date not null
);
create index goal_deposits_user on goal_deposits (user_id, date);

create table debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  type text not null,
  balance bigint not null check (balance > 0),
  created_at timestamptz not null default now()
);
create index debts_user on debts (user_id, created_at desc);

-- One row a month, kept up to date during that month, for the chart over time.
create table net_worth (
  user_id uuid not null references users on delete cascade,
  month date not null check (extract(day from month) = 1),
  owned bigint not null,
  owed bigint not null,
  primary key (user_id, month)
);
