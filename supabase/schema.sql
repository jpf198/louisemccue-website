-- Run in the Supabase SQL editor (safe to re-run on a fresh project).
-- Direct table access is blocked by RLS; the site only calls the functions below.
-- Voters are identified by a random id stored in a cookie (only set after consent).

create table if not exists votes (
  id bigint generated always as identity primary key,
  voter_id uuid not null unique,
  choice text not null check (choice in ('did','didnt')),
  created_at timestamptz not null default now()
);

create table if not exists comments (
  id bigint generated always as identity primary key,
  parent_id bigint references comments(id) on delete cascade,
  voter_id uuid not null,
  author text not null check (char_length(author) between 1 and 60),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists comments_parent_id_idx on comments(parent_id);
create index if not exists comments_voter_id_id_idx on comments(voter_id, id);

alter table votes enable row level security;
alter table comments enable row level security;
-- no policies: anon cannot read or write directly.

create or replace function vote_results() returns json
language sql security definer set search_path = public as $$
  select json_build_object(
    'did', count(*) filter (where choice = 'did'),
    'didnt', count(*) filter (where choice = 'didnt')) from votes;
$$;

create or replace function my_vote(p_voter uuid) returns text
language sql security definer set search_path = public as $$
  select choice from votes where voter_id = p_voter;
$$;

create or replace function my_comment_author(p_voter uuid) returns text
language sql security definer set search_path = public as $$
  select author from comments where voter_id = p_voter order by id limit 1;
$$;

create or replace function cast_vote(p_voter uuid, p_choice text) returns json
language plpgsql security definer set search_path = public as $$
begin
  insert into votes(voter_id, choice) values (p_voter, p_choice)
    on conflict (voter_id) do update set choice = excluded.choice;
  return vote_results();
end $$;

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

create or replace function list_comments()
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

grant execute on function vote_results(), my_vote(uuid), my_comment_author(uuid), cast_vote(uuid,text),
  add_comment(uuid,text,text,bigint), list_comments() to anon;
