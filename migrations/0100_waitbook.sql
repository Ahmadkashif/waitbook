-- A client's place in the line. "column_code" is the bulletin's column the case is charged to.
create table matter (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  client text not null,
  ref text not null default '',
  category text not null check (category in ('F1', 'F2A', 'F2B', 'F3', 'F4')),
  column_code text not null check (column_code in ('ROW', 'CN', 'IN', 'MX', 'PH')),
  priority text not null,
  place text not null default 'unknown' check (place in ('inside', 'abroad', 'unknown')),
  language text not null default 'en',
  child integer not null default 0,
  note text not null default '',
  closed integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index matter_workspace on matter (workspace_id, closed, client);

-- One month's two family tables, as a person at the firm confirmed them.
create table bulletin (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  month text not null,
  grid text not null,
  link text not null default '',
  sample integer not null default 0,
  confirmed_at text,
  confirmed_by text,
  uscis text check (uscis in ('final', 'filing')),
  uscis_link text not null default '',
  uscis_by text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, month)
);

create table letter (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  matter_id text not null references matter(id) on delete cascade,
  month text not null,
  kind text not null,
  language text not null,
  version integer not null,
  subject text not null,
  body text not null,
  written_by text not null,
  sent_at text,
  sent_by text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index letter_workspace on letter (workspace_id, matter_id, month);

-- Who at the firm dealt with a case in a month, and what they decided.
create table handled (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  matter_id text not null references matter(id) on delete cascade,
  month text not null,
  what text not null,
  by_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, matter_id, month)
);

-- Whether a person who speaks the language has read the letters we ship in it.
create table wording (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  language text not null,
  version integer not null,
  verdict text check (verdict in ('good', 'change')),
  checker text,
  remark text not null default '',
  checked_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, language)
);
