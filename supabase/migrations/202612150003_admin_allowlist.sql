-- Admin access by email allowlist so Drake/Amelia can sign in with a magic
-- link before any auth user exists. RLS still gates every table.
create table if not exists public.admin_allowlist (
  email text primary key,
  role text not null default 'admin' check (role in ('owner','admin')),
  created_at timestamptz not null default now()
);
alter table public.admin_allowlist enable row level security;

insert into public.admin_allowlist (email, role) values
  ('drakemccamey@gmail.com', 'owner'),
  ('mccameyxwedding@gmail.com', 'admin')
on conflict (email) do nothing;

create or replace function public.is_app_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_admins where user_id = auth.uid()
  ) or exists (
    select 1 from public.admin_allowlist
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Table privileges: RLS policies decide rows, grants decide access at all.
grant usage on schema public to anon, authenticated;
grant select on public.site_settings, public.pages, public.events,
  public.cash_funds, public.external_registries, public.faqs to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
