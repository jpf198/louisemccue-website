-- Run after readers-chat-migration.sql in an existing project.
-- Comments and replies become public immediately; all existing comments remain visible.

alter table comments
  add column if not exists parent_id bigint references comments(id) on delete cascade;

create index if not exists comments_parent_id_idx on comments(parent_id);

drop function if exists add_comment(uuid, text, text);
drop function if exists add_comment(uuid, text, text, bigint);
drop function if exists list_comments();
alter table comments drop column if exists approved;

create function add_comment(
  p_voter uuid,
  p_author text,
  p_body text,
  p_parent_id bigint
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from votes where voter_id = p_voter) then
    raise exception 'Cast a vote before commenting';
  end if;
  if p_parent_id is not null and not exists (
    select 1 from comments where id = p_parent_id
  ) then
    raise exception 'This comment is not available for replies';
  end if;
  insert into comments(voter_id, parent_id, author, body)
    values (p_voter, p_parent_id, trim(p_author), trim(p_body));
end $$;

create function list_comments()
returns table (id bigint, parent_id bigint, author text, body text, created_at timestamptz)
language sql security definer set search_path = public as $$
  with recursive visible_comments(id, parent_id, author, body, created_at) as (
    select c.id, c.parent_id, c.author, c.body, c.created_at
    from comments c
    where c.parent_id is null
    union all
    select c.id, c.parent_id, c.author, c.body, c.created_at
    from comments c
    join visible_comments p on p.id = c.parent_id
  )
  select c.id, c.parent_id, c.author, c.body, c.created_at
  from visible_comments c
  order by c.created_at;
$$;

grant execute on function add_comment(uuid, text, text, bigint), list_comments() to anon;
