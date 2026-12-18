-- Advocate Guide: minimal free-member profile table
-- Run in Supabase SQL Editor. Auth passwords remain managed by Supabase Auth.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (char_length(full_name) <= 80),
  membership_tier text not null default 'free' check (membership_tier = 'free'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;

create policy "Members can read own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Members can create own free profile"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id and membership_tier = 'free');

create policy "Members can update own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id and membership_tier = 'free');

-- Create a profile automatically after a new Auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(new.raw_user_meta_data ->> 'full_name', 80))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
