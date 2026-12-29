-- Categories learned from someone's own corrections: "decathlon" means Shopping.
create table merchant_rules (
  user_id uuid not null references users on delete cascade,
  merchant text not null,
  category text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, merchant)
);

-- Alerts someone has marked as fine, so they are not shown again.
create table dismissed_alerts (
  user_id uuid not null references users on delete cascade,
  key text not null check (char_length(key) <= 200),
  primary key (user_id, key)
);
