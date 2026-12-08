create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  avatar_data text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.friendships (
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.friendships enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.progress to authenticated;
grant select, insert, delete on public.friendships to authenticated;

create or replace function public.login_email_for_username(login_username text)
returns text
language sql
security definer
set search_path = public, auth
as $$
  select u.email
  from auth.users as u
  join public.profiles as p on p.id = u.id
  where lower(p.username) = lower(trim(login_username))
  limit 1;
$$;

grant execute on function public.login_email_for_username(text) to anon, authenticated;

drop policy if exists "Profiles are visible to signed-in users" on public.profiles;
drop policy if exists "Users can create their own profile" on public.profiles;
drop policy if exists "Users can edit their own profile" on public.profiles;
drop policy if exists "Users can read their own progress" on public.progress;
drop policy if exists "Users can create their own progress" on public.progress;
drop policy if exists "Users can edit their own progress" on public.progress;
drop policy if exists "Friends can read friend progress" on public.progress;
drop policy if exists "Users can read their friendships" on public.friendships;
drop policy if exists "Users can add friendships" on public.friendships;
drop policy if exists "Users can remove their friendships" on public.friendships;

create policy "Profiles are visible to signed-in users" on public.profiles for select to authenticated using (true);
create policy "Users can create their own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users can edit their own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users can read their own progress" on public.progress for select to authenticated using (auth.uid() = user_id);
create policy "Users can create their own progress" on public.progress for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can edit their own progress" on public.progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Friends can read friend progress" on public.progress for select to authenticated using (
  exists (select 1 from public.friendships f where (f.user_id = auth.uid() and f.friend_id = progress.user_id) or (f.friend_id = auth.uid() and f.user_id = progress.user_id))
);

create policy "Users can read their friendships" on public.friendships for select to authenticated using (auth.uid() = user_id or auth.uid() = friend_id);
create policy "Users can add friendships" on public.friendships for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can remove their friendships" on public.friendships for delete to authenticated using (auth.uid() = user_id or auth.uid() = friend_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username) values (new.id, coalesce(nullif(new.raw_user_meta_data->>'username', ''), 'learner_' || left(new.id::text, 8)));
  insert into public.progress (user_id, data) values (new.id, '{}'::jsonb);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
