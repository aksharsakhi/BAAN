-- 1. Profiles Table (Extends default auth.users)
create table public.profiles (
  id uuid references auth.users not null,
  username text unique,
  role text check (role in ('admin', 'user')) default 'user',
  primary key (id)
);

-- 2. Videos Metadata (Permanent storage for Coordinator)
create table public.videos (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  duration integer, -- in seconds
  description text,
  genre text,
  size_bytes bigint,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  owner_id uuid references public.profiles(id)
);

-- 3. Video Chunks Metadata (Maps chunks to Storage Nodes)
create table public.video_chunks (
  id text primary key, -- keeping text id like 'vid-1-chunk-0' for simplicity
  video_id uuid references public.videos(id) on delete cascade,
  index_num integer not null,
  node_id text not null, -- 'node-a', 'node-b', etc.
  replica_node_id text,  -- 'node-b', 'node-c', etc.
  size_bytes integer,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Storage Nodes Registration Table
create table public.storage_nodes (
  id text primary key,
  name text not null,
  ip_address text not null,
  port integer not null,
  status text check (status in ('online', 'offline')) default 'offline',
  last_seen timestamptz default timezone('utc'::text, now()),
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 5. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.video_chunks enable row level security;
alter table public.storage_nodes enable row level security;

-- 5. Policies (Simple rules for demo)

-- Allow read access to everyone
create policy "Public profiles are viewable by everyone." on public.profiles for select using (true);
create policy "Videos are viewable by everyone." on public.videos for select using (true);
create policy "Chunks are viewable by everyone." on public.video_chunks for select using (true);

-- Allow admins (or authenticated users) to insert/update
create policy "Users can insert their own profile." on public.profiles for insert with check (auth.uid() = id);
create policy "Authenticated users can upload videos." on public.videos for insert with check (auth.role() = 'authenticated');
create policy "Authenticated users can upload chunks." on public.video_chunks for insert with check (auth.role() = 'authenticated');

-- 6. Function to handle new user signup automatically
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, username, role)
  values (new.id, new.email, 'user');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger the function every time a user signs up
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
