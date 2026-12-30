-- What a debt costs, so the app can work out how to clear it. Both may be unknown.
alter table debts
  add column rate numeric(5, 2) check (rate between 0 and 500),
  add column payment bigint check (payment > 0);

-- How much someone wants to pay on all debts each month, and which debt goes first.
create table debt_plans (
  user_id uuid primary key references users on delete cascade,
  monthly bigint not null check (monthly > 0),
  first text not null check (first in ('interest', 'smallest'))
);

-- Quick questions already answered, so that none comes back.
create table quick_answers (
  user_id uuid not null references users on delete cascade,
  question text not null,
  correct boolean not null,
  primary key (user_id, question)
);
