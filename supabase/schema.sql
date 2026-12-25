-- The online copy of each planner. Run once in the Supabase SQL editor.
-- One row per part (money, days, notebook …), so small changes stay small.

create table public.planner_parts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  part text not null check (length(part) <= 40),
  data jsonb not null check (octet_length(data::text) <= 25000000),
  version bigint not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, part)
);

-- Only the owner can see or change their rows. The key inside the website is
-- public, so these rules are what keeps planners private.
alter table public.planner_parts enable row level security;

revoke all on public.planner_parts from anon, authenticated;
grant select, insert, update on public.planner_parts to authenticated;

create policy "Read own planner" on public.planner_parts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add to own planner" on public.planner_parts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own planner" on public.planner_parts
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Changes one part, but only if nobody changed it since `p_version`.
-- Runs with the caller's own rights, so the rules above still apply.
create function public.replace_part(p_part text, p_data jsonb, p_version bigint) returns boolean
  language plpgsql security invoker set search_path = ''
  as $$
  begin
    update public.planner_parts
      set data = p_data, version = version + 1, updated_at = now()
      where user_id = (select auth.uid()) and part = p_part and version = p_version;
    return found;
  end
  $$;
revoke execute on function public.replace_part(text, jsonb, bigint) from public, anon;
grant execute on function public.replace_part(text, jsonb, bigint) to authenticated;

-- Lets someone delete their own login. Their rows go with it.
create function public.delete_my_account() returns void
  language sql security definer set search_path = ''
  as $$ delete from auth.users where id = (select auth.uid()) $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
