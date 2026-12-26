-- Lanebreakers accounts: a player name nobody else has, and the saved progress from meta.js.
-- Names are prefixed lb_ so the tables stay apart from anything else in the same project.

create table public.lb_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null
    check (char_length(name) between 3 and 14)
    check (name ~ '^[A-Za-z0-9_]+( [A-Za-z0-9_]+)*$')
    check (lower(name) not in ('player', 'bot', 'admin', 'moderator', 'lanebreakers')),
  created_at timestamptz not null default now()
);
create unique index lb_profiles_name_key on public.lb_profiles (lower(name));

create table public.lb_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  updated_at timestamptz not null default now()
);

-- The time of a save is the server's, never the device's.
create function public.lb_stamp_save() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger lb_saves_stamp before insert or update on public.lb_saves
  for each row execute function public.lb_stamp_save();

alter table public.lb_profiles enable row level security;
alter table public.lb_saves enable row level security;

revoke all on public.lb_profiles, public.lb_saves from anon, authenticated;
grant select, insert, update on public.lb_profiles, public.lb_saves to authenticated;

-- Signed-in players may read names (matches and friends will need them) and write only their own.
create policy "names are readable by players" on public.lb_profiles for select to authenticated using (true);
create policy "claim your own name" on public.lb_profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "change your own name" on public.lb_profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "read your own save" on public.lb_saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "create your own save" on public.lb_saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update your own save" on public.lb_saves for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
