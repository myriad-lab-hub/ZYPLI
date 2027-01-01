-- A row is never removed: deleting or renaming keeps the code reserved,
-- so an old short link can never point somewhere new.
create table if not exists links (
  code       text primary key,
  owner      text not null,
  url        text,          -- null once deleted or renamed
  ip         text not null,
  created_at timestamptz not null default now()
);
create index if not exists links_owner on links (owner, created_at desc);
create index if not exists links_ip on links (ip, created_at);

create table if not exists users (
  id            serial primary key,  -- never reused, so a new user can't inherit old links
  username      text not null unique,
  password_hash text not null,
  created_at    timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id    integer not null references users on delete cascade,
  expires_at timestamptz not null
);
create table if not exists login_attempts (
  username text not null,
  ip       text not null,
  at       timestamptz not null default now()
);
create index if not exists login_attempts_ip on login_attempts (ip, at);
