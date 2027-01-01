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
