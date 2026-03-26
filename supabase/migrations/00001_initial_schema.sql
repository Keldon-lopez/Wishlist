-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users table (extends Supabase auth.users)
create table public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  username text unique not null,
  avatar_url text,
  push_token text,
  created_at timestamptz default now() not null
);

-- Wishlists table
create table public.wishlists (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references public.users(id) on delete cascade not null,
  name text not null,
  created_at timestamptz default now() not null
);

-- Wishlist members (for sharing/collaboration)
create table public.wishlist_members (
  wishlist_id uuid references public.wishlists(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  role text check (role in ('owner', 'editor')) not null default 'editor',
  invited_at timestamptz default now() not null,
  primary key (wishlist_id, user_id)
);

-- Games table (cached game data)
create table public.games (
  id text primary key,
  title text not null,
  cover_url text not null,
  steam_app_id text,
  epic_slug text,
  description text default '' not null
);

-- Wishlist-Games junction
create table public.wishlist_games (
  wishlist_id uuid references public.wishlists(id) on delete cascade not null,
  game_id text references public.games(id) on delete cascade not null,
  added_by uuid references public.users(id) on delete set null,
  added_at timestamptz default now() not null,
  price_threshold numeric,
  primary key (wishlist_id, game_id)
);

-- Price history
create table public.price_history (
  id uuid default uuid_generate_v4() primary key,
  game_id text references public.games(id) on delete cascade not null,
  store text check (store in ('steam', 'epic')) not null,
  price numeric not null,
  recorded_at timestamptz default now() not null
);

-- Price alerts / notifications
create table public.price_alerts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  game_title text not null,
  game_cover_url text not null,
  current_price numeric not null,
  threshold_price numeric not null,
  store text check (store in ('steam', 'epic')) not null,
  created_at timestamptz default now() not null,
  read boolean default false not null
);

-- Create indexes
create index idx_wishlists_owner on public.wishlists(owner_id);
create index idx_wishlist_members_user on public.wishlist_members(user_id);
create index idx_wishlist_games_game on public.wishlist_games(game_id);
create index idx_price_history_game on public.price_history(game_id);
create index idx_price_alerts_user on public.price_alerts(user_id);
create index idx_price_alerts_unread on public.price_alerts(user_id) where read = false;

-- Enable Row Level Security on all tables
alter table public.users enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_members enable row level security;
alter table public.games enable row level security;
alter table public.wishlist_games enable row level security;
alter table public.price_history enable row level security;
alter table public.price_alerts enable row level security;

-- RLS Policies

-- Users: users can read all profiles, update own
create policy "Users can view all profiles" on public.users for select using (true);
create policy "Users can update own profile" on public.users for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.users for insert with check (auth.uid() = id);

-- Wishlists: owner can CRUD, members can read
create policy "Owners can manage wishlists" on public.wishlists for all using (auth.uid() = owner_id);
create policy "Members can view wishlists" on public.wishlists for select using (
  exists (select 1 from public.wishlist_members where wishlist_id = id and user_id = auth.uid())
);

-- Wishlist members: owner can manage, members can view
create policy "Owners can manage members" on public.wishlist_members for all using (
  exists (select 1 from public.wishlists where id = wishlist_id and owner_id = auth.uid())
);
create policy "Members can view members" on public.wishlist_members for select using (
  user_id = auth.uid() or exists (select 1 from public.wishlist_members wm where wm.wishlist_id = wishlist_id and wm.user_id = auth.uid())
);

-- Games: anyone authenticated can read/insert (caching)
create policy "Authenticated users can read games" on public.games for select using (auth.role() = 'authenticated');
create policy "Authenticated users can insert games" on public.games for insert with check (auth.role() = 'authenticated');
create policy "Authenticated users can update games" on public.games for update using (auth.role() = 'authenticated');

-- Wishlist games: owner and editors can manage
create policy "Wishlist participants can manage games" on public.wishlist_games for all using (
  exists (
    select 1 from public.wishlists w 
    left join public.wishlist_members wm on w.id = wm.wishlist_id
    where w.id = wishlist_id and (w.owner_id = auth.uid() or wm.user_id = auth.uid())
  )
);

-- Price history: authenticated can read, service role inserts
create policy "Authenticated users can read prices" on public.price_history for select using (auth.role() = 'authenticated');
create policy "Service can insert prices" on public.price_history for insert with check (true);

-- Price alerts: users see own alerts
create policy "Users can read own alerts" on public.price_alerts for select using (auth.uid() = user_id);
create policy "Users can update own alerts" on public.price_alerts for update using (auth.uid() = user_id);
create policy "Users can delete own alerts" on public.price_alerts for delete using (auth.uid() = user_id);
create policy "Service can insert alerts" on public.price_alerts for insert with check (true);

-- Enable Realtime on wishlist_games for live collaboration
alter publication supabase_realtime add table public.wishlist_games;
alter publication supabase_realtime add table public.wishlists;

-- Function to auto-create owner membership on wishlist creation
create or replace function public.handle_new_wishlist()
returns trigger as $$
begin
  insert into public.wishlist_members (wishlist_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_wishlist_created
  after insert on public.wishlists
  for each row execute function public.handle_new_wishlist();

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, username)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
