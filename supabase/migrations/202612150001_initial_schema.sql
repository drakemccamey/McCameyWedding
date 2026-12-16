create extension if not exists pgcrypto;

create table public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('owner','admin')),
  created_at timestamptz not null default now()
);

create table public.site_settings (
  id boolean primary key default true check (id),
  wedding_date date not null default '2027-12-02',
  venue text not null default 'Barceló Puerto Vallarta',
  location text not null default 'Puerto Vallarta, Mexico',
  welcome_message text,
  funjet_url text,
  travel_agent_name text default 'Sarah Lankford',
  travel_agent_email text,
  travel_agent_subscribe_url text,
  venmo_handle text,
  rsvp_deadline date,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true) on conflict do nothing;

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  body text,
  is_published boolean not null default true,
  show_in_nav boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  email text,
  phone text,
  mailing_address text,
  room_booked boolean not null default false,
  room_booking_notes text,
  private_notes text,
  custom_answers jsonb not null default '{}'::jsonb,
  rsvp_submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  is_plus_one boolean not null default false,
  plus_one_approved boolean not null default false,
  meal_choice text,
  dietary_restrictions text,
  private_notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index guests_household_idx on public.guests(household_id);
create index guests_name_idx on public.guests(lower(first_name), lower(last_name));

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  location text,
  dress_code text,
  is_public boolean not null default true,
  rsvp_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.event_invitations (
  household_id uuid not null references public.households(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  primary key (household_id, event_id)
);

create table public.rsvp_questions (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  question_type text not null default 'text' check (question_type in ('text','textarea','select','checkbox')),
  options jsonb not null default '[]'::jsonb,
  is_required boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  attending boolean not null,
  meal_choice text,
  dietary_restrictions text,
  custom_answers jsonb not null default '{}'::jsonb,
  responded_at timestamptz not null default now(),
  unique (guest_id, event_id)
);

create table public.cash_funds (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  goal_cents integer check (goal_cents is null or goal_cents >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0
);
insert into public.cash_funds (slug, name, description, sort_order) values
  ('flight-fund','Flight Fund','Help us get to Puerto Vallarta and start the celebration.',1),
  ('honeymoon-fund','Honeymoon Fund','For the adventure that begins right after we say “I do.”',2),
  ('newlywed-fund','Newlywed Fund','A little help building our life together back home.',3),
  ('experiences-excursions','Experiences & Excursions','Boat days, beautiful views, and memories we will talk about forever.',4)
on conflict (slug) do nothing;

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  fund_slug text references public.cash_funds(slug) on delete set null,
  donor_name text not null,
  donor_email text,
  amount_cents integer not null check (amount_cents > 0),
  charged_cents integer check (charged_cents is null or charged_cents > 0),
  message text,
  payment_method text not null check (payment_method in ('stripe','venmo','cash','check','other')),
  status text not null default 'pending' check (status in ('pending','pending_manual_confirmation','confirmed','refunded','failed')),
  stripe_checkout_session_id text unique,
  thank_you_sent_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.external_registries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category text,
  sort_order integer not null default 0,
  is_published boolean not null default true
);

create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  vendor text,
  description text,
  estimated_cents integer not null default 0,
  actual_cents integer not null default 0,
  deposit_cents integer not null default 0,
  due_date date,
  paid_at timestamptz,
  receipt_url text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  due_date date,
  owner text,
  is_complete boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.song_requests (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null,
  song_title text not null,
  artist text,
  is_approved boolean,
  created_at timestamptz not null default now()
);

create table public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all','attending','declined','pending','custom')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  title text,
  storage_path text not null,
  public_url text,
  alt_text text,
  page_slug text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.app_admins enable row level security;
alter table public.site_settings enable row level security;
alter table public.pages enable row level security;
alter table public.households enable row level security;
alter table public.guests enable row level security;
alter table public.events enable row level security;
alter table public.event_invitations enable row level security;
alter table public.rsvp_questions enable row level security;
alter table public.rsvps enable row level security;
alter table public.cash_funds enable row level security;
alter table public.gifts enable row level security;
alter table public.external_registries enable row level security;
alter table public.faqs enable row level security;
alter table public.budget_items enable row level security;
alter table public.checklist_items enable row level security;
alter table public.song_requests enable row level security;
alter table public.email_campaigns enable row level security;
alter table public.media_assets enable row level security;

create or replace function public.is_app_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_admins where user_id = auth.uid()
  );
$$;

-- Public visitors may read only published, non-private website content.
create policy "public read site settings" on public.site_settings for select using (true);
create policy "public read published pages" on public.pages for select using (is_published);
create policy "public read public events" on public.events for select using (is_public);
create policy "public read active funds" on public.cash_funds for select using (is_active);
create policy "public read active registries" on public.external_registries for select using (is_active);
create policy "public read published faqs" on public.faqs for select using (is_published);

-- Authenticated admins manage everything. Guest writes go through server routes
-- using the service-role key after validation, never directly from the browser.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'app_admins','site_settings','pages','households','guests','events',
    'event_invitations','rsvp_questions','rsvps','cash_funds','gifts',
    'external_registries','faqs','budget_items','checklist_items',
    'song_requests','email_campaigns','media_assets'
  ]
  loop
    execute format(
      'create policy "admins manage %I" on public.%I for all using (public.is_app_admin()) with check (public.is_app_admin())',
      table_name, table_name
    );
  end loop;
end $$;
