-- Run in the Supabase SQL editor. Do not put account passwords or service keys in this file.
create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 1 and 5000),
  created_at timestamptz not null default now()
);

create table if not exists public.contact_inbox_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.contact_messages enable row level security;
alter table public.contact_inbox_users enable row level security;
revoke all on public.contact_messages, public.contact_inbox_users from public, anon, authenticated;

create or replace function public.submit_contact_message(p_name text, p_email text, p_message text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_name is null or p_email is null or p_message is null
    or char_length(trim(p_name)) not between 1 and 100
    or char_length(trim(p_email)) not between 3 and 254
    or trim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or char_length(trim(p_message)) not between 1 and 5000 then
    raise exception 'Please provide a valid name, email and message.' using errcode = '22023';
  end if;
  insert into public.contact_messages(name, email, message)
  values (trim(p_name), trim(p_email), trim(p_message));
end $$;

create or replace function public.list_contact_messages()
returns table (name text, email text, message text, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.contact_inbox_users where user_id = auth.uid()) then
    raise exception 'This account does not have inbox access.' using errcode = '42501';
  end if;
  return query select m.name, m.email, m.message, m.created_at
    from public.contact_messages m order by m.created_at desc, m.id desc;
end $$;

revoke all on function public.submit_contact_message(text, text, text) from public;
revoke all on function public.list_contact_messages() from public, anon;
grant execute on function public.submit_contact_message(text, text, text) to anon, authenticated;
grant execute on function public.list_contact_messages() to authenticated;
