-- Run after readers-chat-live-comments-migration.sql.
-- The first posting name for each reader is used for future comments.

create index if not exists comments_voter_id_id_idx on comments(voter_id, id);

create or replace function my_comment_author(p_voter uuid) returns text
language sql security definer set search_path = public as $$
  select author from comments where voter_id = p_voter order by id limit 1;
$$;

create or replace function add_comment(
  p_voter uuid,
  p_author text,
  p_body text,
  p_parent_id bigint
) returns void
language plpgsql security definer set search_path = public as $$
declare
  saved_author text;
begin
  if not exists (select 1 from votes where voter_id = p_voter) then
    raise exception 'Cast a vote before commenting';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_voter::text, 0));
  saved_author := my_comment_author(p_voter);
  if saved_author is not null and saved_author <> trim(p_author) then
    raise exception 'Your posting name cannot be changed';
  end if;
  if p_parent_id is not null and not exists (
    select 1 from comments where id = p_parent_id
  ) then
    raise exception 'This comment is not available for replies';
  end if;
  insert into comments(voter_id, parent_id, author, body)
    values (p_voter, p_parent_id, trim(p_author), trim(p_body));
end $$;

grant execute on function my_comment_author(uuid), add_comment(uuid, text, text, bigint) to anon;
