-- The day a letter was sent, in the office's own time zone. It is saved, so a new time zone can't move it.
alter table letter add column sent_on text;
-- Until now people were shown the day in UTC.
update letter set sent_on = substr(sent_at, 1, 10) where sent_at is not null;
