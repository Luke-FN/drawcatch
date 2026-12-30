create table if not exists pilot_signups (
  id bigserial primary key,
  name text not null,
  email text not null,
  company text not null,
  trade text not null,
  monthly_pos text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists pilot_signups_created_at_idx on pilot_signups (created_at desc);
