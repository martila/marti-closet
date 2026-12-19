-- marti's closet: database setup
-- Paste all of this into Supabase → SQL Editor → New query → Run. Safe to run more than once.

-- ITEMS: every piece in the closet
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '',
  section text not null default 'tops',
  city text not null default 'milan',
  favourite boolean not null default false,
  colours text[] not null default '{}',
  status text not null default 'closet',            -- closet | to_sell | listed | sold
  listed_on text[] not null default '{}',           -- vinted, depop
  category text default '',
  brand text default '',
  size text default '',
  fabric text default '',
  condition text default '',
  price numeric,
  sold_price numeric,
  sold_on text default '',
  parcel_size text default '',
  notes text default '',
  image_path text,                                  -- clean cutout
  original_path text,                               -- original photo
  label_path text,                                  -- photo of the care label
  extra_paths text[] not null default '{}',         -- extra photos for listings
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- SETTINGS: section order and preferences (one row per person)
create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  section_order text[] not null default array['tops','shirts','knits','trousers','jeans','skirts','dresses','coats','shoes','bags','accessories'],
  data jsonb not null default '{}'
);

-- WISHLIST: things to watch for a better price
create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  url text default '',
  name text default '',
  shop text default '',
  currency text default '€',
  current_price numeric,
  usual_price numeric,
  good_price numeric,
  check_every text default 'twice a week',
  check_resale boolean not null default true,       -- also look on vinted & depop
  history jsonb not null default '[]',              -- [{date, price, where}]
  notes text default '',
  image_path text,
  last_checked timestamptz,
  created_at timestamptz not null default now()
);

-- SEARCHES: "find me something like this"
create table if not exists public.searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text default '',
  note text default '',
  regions text[] not null default array['italy','uk'],
  keep_watching boolean not null default true,
  check_every text default 'every 3 days',
  photo_paths text[] not null default '{}',
  last_run timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.search_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  search_id uuid not null references public.searches(id) on delete cascade,
  title text default '',
  source text default '',          -- shop, vinted, depop, vintage
  region text default '',          -- italy, uk, us
  url text default '',
  price numeric,
  currency text default '€',
  size text default '',
  image_url text default '',
  note text default '',
  dismissed boolean not null default false,
  created_at timestamptz not null default now()
);

-- COLLAGES: outfit boards
create table if not exists public.collages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text default '',
  layout jsonb not null default '[]',   -- [{item_id, x, y, w, z}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- KEEP-ALIVE: a tiny public table pinged daily so the free project never pauses
create table if not exists public.keepalive (id int primary key, note text);
insert into public.keepalive (id, note) values (1, 'ping') on conflict (id) do nothing;

-- SECURITY: everyone can only see and change their own rows
alter table public.items enable row level security;
alter table public.settings enable row level security;
alter table public.wishlist enable row level security;
alter table public.searches enable row level security;
alter table public.search_results enable row level security;
alter table public.collages enable row level security;
alter table public.keepalive enable row level security;

do $$
declare t text;
begin
  foreach t in array array['items','settings','wishlist','searches','search_results','collages'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

drop policy if exists "anyone can read keepalive" on public.keepalive;
create policy "anyone can read keepalive" on public.keepalive for select to anon, authenticated using (true);

-- PHOTOS: a private bucket; each person's photos live in a folder named after their user id
insert into storage.buckets (id, name, public)
values ('closet', 'closet', false)
on conflict (id) do nothing;

drop policy if exists "own photos read" on storage.objects;
drop policy if exists "own photos write" on storage.objects;
drop policy if exists "own photos update" on storage.objects;
drop policy if exists "own photos delete" on storage.objects;
create policy "own photos read" on storage.objects for select to authenticated
  using (bucket_id = 'closet' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos write" on storage.objects for insert to authenticated
  with check (bucket_id = 'closet' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos update" on storage.objects for update to authenticated
  using (bucket_id = 'closet' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'closet' and (storage.foldername(name))[1] = auth.uid()::text);
