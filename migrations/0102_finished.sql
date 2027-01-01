-- When a record was first finished: a letter marked as sent, a bulletin confirmed, a case closed.
-- The mark stays when somebody takes the sent mark off or opens the case again. Only an owner can delete what has it.
alter table matter add column finished_at text;
alter table letter add column finished_at text;
alter table bulletin add column finished_at text;

create trigger letter_sent after update of sent_at on letter when new.sent_at is not null begin
  update letter set finished_at = coalesce(finished_at, new.sent_at) where id = new.id;
  update matter set finished_at = coalesce(finished_at, new.sent_at) where id = new.matter_id;
end;
create trigger letter_added after insert on letter when new.sent_at is not null begin
  update letter set finished_at = new.sent_at where id = new.id;
  update matter set finished_at = coalesce(finished_at, new.sent_at) where id = new.matter_id;
end;
create trigger matter_closed after update of closed on matter when new.closed = 1 and new.finished_at is null begin
  update matter set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id;
end;
create trigger bulletin_confirmed after update of confirmed_at on bulletin when new.confirmed_at is not null and new.finished_at is null begin
  update bulletin set finished_at = new.confirmed_at where id = new.id;
end;
create trigger bulletin_added after insert on bulletin when new.confirmed_at is not null begin
  update bulletin set finished_at = new.confirmed_at where id = new.id;
end;

-- The words of a letter as it was marked sent, kept when somebody takes the mark off.
create table sent_letter (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  letter_id text not null references letter(id) on delete cascade,
  subject text not null,
  body text not null,
  sent_at text not null,
  sent_on text not null,
  sent_by text not null,
  off_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index sent_letter_letter on sent_letter (workspace_id, letter_id, created_at);

-- records from before this change
update letter set sent_at = sent_at where sent_at is not null;
update bulletin set confirmed_at = confirmed_at where confirmed_at is not null;
update matter set closed = 1 where closed = 1;
