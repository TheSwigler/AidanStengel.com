-- Kitchen app database. Paste this whole file into Supabase: SQL Editor > New query > Run.
-- Safe to run again: it only creates what is missing.
--
-- A "household" is you and the people you cook and shop with. Everyone in a household
-- shares one recipe book and one grocery list. Row level security keeps each household's
-- data visible only to its members.

create extension if not exists pgcrypto;

create table if not exists households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our kitchen',
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  created_at timestamptz not null default now()
);

create table if not exists household_members (
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default '',
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table if not exists recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  title text not null,
  description text not null default '',
  servings text not null default '',
  prep_time text not null default '',
  cook_time text not null default '',
  total_time text not null default '',
  ingredients jsonb not null default '[]',
  steps jsonb not null default '[]',
  tags text[] not null default '{}',
  notes text not null default '',
  source_name text not null default '',
  source_url text,
  image_url text,
  favorite boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recipes_household_idx on recipes(household_id, created_at desc);

create table if not exists grocery_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  quantity text not null default '',
  category text not null default 'Other',
  checked boolean not null default false,
  recipe_id uuid references recipes(id) on delete set null,
  recipe_title text not null default '',
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists grocery_household_idx on grocery_items(household_id, created_at);

-- Is the signed-in user in this household? (security definer avoids recursive RLS)
create or replace function is_member(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from household_members where household_id = h and user_id = auth.uid());
$$;

alter table households enable row level security;
alter table household_members enable row level security;
alter table recipes enable row level security;
alter table grocery_items enable row level security;

drop policy if exists "members read household" on households;
create policy "members read household" on households for select using (is_member(id));
drop policy if exists "members rename household" on households;
create policy "members rename household" on households for update using (is_member(id));

drop policy if exists "members see each other" on household_members;
create policy "members see each other" on household_members for select using (is_member(household_id));
drop policy if exists "edit own membership" on household_members;
create policy "edit own membership" on household_members for update using (user_id = auth.uid());
drop policy if exists "leave household" on household_members;
create policy "leave household" on household_members for delete using (user_id = auth.uid());

drop policy if exists "members use recipes" on recipes;
create policy "members use recipes" on recipes for all
  using (is_member(household_id)) with check (is_member(household_id));

drop policy if exists "members use groceries" on grocery_items;
create policy "members use groceries" on grocery_items for all
  using (is_member(household_id)) with check (is_member(household_id));

-- Start a new household and join it.
create or replace function create_household(household_name text, member_name text)
returns households language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into households(name) values (coalesce(nullif(trim(household_name), ''), 'Our kitchen')) returning * into h;
  insert into household_members(household_id, user_id, display_name) values (h.id, auth.uid(), coalesce(member_name, ''));
  return h;
end $$;

-- Join someone else's household with their invite code.
create or replace function join_household(code text, member_name text)
returns households language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into h from households where invite_code = upper(trim(code));
  if h.id is null then raise exception 'No household has that invite code'; end if;
  insert into household_members(household_id, user_id, display_name)
    values (h.id, auth.uid(), coalesce(member_name, ''))
    on conflict (household_id, user_id) do nothing;
  return h;
end $$;

-- Make a new invite code (e.g. after sharing the old one by mistake).
create or replace function new_invite_code(h uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not is_member(h) then raise exception 'Not a member'; end if;
  c := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
  update households set invite_code = c where id = h;
  return c;
end $$;

revoke all on function create_household(text, text) from public, anon;
revoke all on function join_household(text, text) from public, anon;
revoke all on function new_invite_code(uuid) from public, anon;
grant execute on function create_household(text, text) to authenticated;
grant execute on function join_household(text, text) to authenticated;
grant execute on function new_invite_code(uuid) to authenticated;

-- Live updates, so the list changes on both phones as items are added and checked off.
do $$ begin
  alter publication supabase_realtime add table grocery_items;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table recipes;
exception when duplicate_object then null; end $$;
alter table grocery_items replica identity full;
alter table recipes replica identity full;
