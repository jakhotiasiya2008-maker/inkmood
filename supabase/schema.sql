-- ============================================================
-- Inkmood v1 — Supabase PostgreSQL Schema & Row-Level Security
-- Run this entire file in the Supabase SQL Editor.
-- ============================================================

create extension if not exists "pgcrypto";

-- Helper: check if the current user is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Helper: check if either user has blocked the other
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

-- ============================================================
-- TABLES
-- ============================================================

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  open_library_key text not null unique,
  title text not null,
  author text not null,
  cover_url text,
  total_pages integer check (total_pages is null or total_pages > 0),
  first_publish_year integer,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text not null,
  avatar_url text,
  bio text not null default '',
  current_book_id uuid references public.books(id) on delete set null,
  theme_config jsonb not null default '{
    "mode": "preset",
    "presetId": "cream-editorial",
    "bg": "#FAF6F0",
    "surface": "#F2ECE3",
    "text": "#1F1B18",
    "accent": "#9C4A32",
    "headingFont": "Fraunces",
    "bodyFont": "Plus Jakarta Sans"
  }'::jsonb,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent non-admin users from escalating their own is_admin flag
create or replace function public.protect_profile_admin_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin and not public.is_admin() then
    raise exception 'Only admins can change is_admin';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_admin on public.profiles;
create trigger trg_protect_profile_admin
  before update on public.profiles
  for each row execute function public.protect_profile_admin_flag();

-- Auto-create profile row on new auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := lower(regexp_replace(split_part(coalesce(new.email, 'reader'), '@', 1), '[^a-z0-9_]', '_', 'g'));
  base_username := substring(base_username from 1 for 20);
  if char_length(base_username) < 3 then
    base_username := 'reader';
  end if;
  final_username := base_username || '_' || substring(replace(new.id::text, '-', '') from 1 for 5);

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    final_username,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'Reader'), '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.reading_status (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  current_page integer not null default 0 check (current_page >= 0),
  total_pages integer check (total_pages is null or total_pages > 0),
  progress_pct numeric(5,2) not null default 0 check (progress_pct >= 0 and progress_pct <= 100),
  status text not null default 'reading' check (status in ('reading', 'finished', 'want_to_read')),
  updated_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create table if not exists public.mood_boards (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid references public.books(id) on delete set null,
  title text not null,
  caption text not null default '',
  template_id text check (template_id in ('dark-academia', 'cottagecore', 'fantasy', 'romance', 'minimal', 'blank')),
  canvas_json jsonb not null default '{"background":"#FAF6F0","width":600,"height":750,"elements":[]}'::jsonb,
  palette jsonb not null default '[]'::jsonb,
  preview_url text,
  spoiler_progress_pct numeric(5,2) not null default 0 check (spoiler_progress_pct >= 0 and spoiler_progress_pct <= 100),
  spoiler_page integer check (spoiler_page is null or spoiler_page >= 0),
  rights_confirmed boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  board_id uuid references public.mood_boards(id) on delete cascade,
  book_id uuid references public.books(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  spoiler_progress_pct numeric(5,2) not null default 0 check (spoiler_progress_pct >= 0 and spoiler_progress_pct <= 100),
  spoiler_page integer check (spoiler_page is null or spoiler_page >= 0),
  created_at timestamptz not null default now(),
  check (board_id is not null or book_id is not null)
);

create table if not exists public.board_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  board_id uuid not null references public.mood_boards(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, board_id)
);

create table if not exists public.board_saves (
  user_id uuid not null references public.profiles(id) on delete cascade,
  board_id uuid not null references public.mood_boards(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, board_id)
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('board', 'comment', 'user')),
  target_id uuid not null,
  reason text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Indexes for fast feeds & lookups
create index if not exists idx_mood_boards_status_published on public.mood_boards(status, published_at desc);
create index if not exists idx_mood_boards_book on public.mood_boards(book_id);
create index if not exists idx_mood_boards_author on public.mood_boards(author_id);
create index if not exists idx_comments_board on public.comments(board_id, created_at asc);
create index if not exists idx_comments_book on public.comments(book_id, created_at desc);
create index if not exists idx_reading_status_user on public.reading_status(user_id);
create index if not exists idx_reports_status on public.reports(status, created_at desc);

-- ============================================================
-- ROW-LEVEL SECURITY (RLS)
-- ============================================================

alter table public.books enable row level security;
alter table public.profiles enable row level security;
alter table public.reading_status enable row level security;
alter table public.mood_boards enable row level security;
alter table public.comments enable row level security;
alter table public.board_likes enable row level security;
alter table public.board_saves enable row level security;
alter table public.follows enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

-- books
create policy "Books are publicly readable"
  on public.books for select using (true);
create policy "Authenticated users can cache books"
  on public.books for insert to authenticated with check (true);
create policy "Authenticated users can update cached books"
  on public.books for update to authenticated using (true) with check (true);
create policy "Only admins can delete books"
  on public.books for delete using (public.is_admin());

-- profiles
create policy "Profiles are publicly readable"
  on public.profiles for select using (true);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users can delete own profile"
  on public.profiles for delete using (auth.uid() = id or public.is_admin());

-- reading_status
create policy "Reading status is publicly readable"
  on public.reading_status for select using (true);
create policy "Users can insert own reading status"
  on public.reading_status for insert with check (auth.uid() = user_id);
create policy "Users can update own reading status"
  on public.reading_status for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own reading status"
  on public.reading_status for delete using (auth.uid() = user_id);

-- mood_boards
create policy "Published boards visible unless blocked; owners see drafts"
  on public.mood_boards for select
  using (
    (status = 'published' and (auth.uid() is null or not public.is_blocked_between(auth.uid(), author_id)))
    or auth.uid() = author_id
    or public.is_admin()
  );
create policy "Users can insert own boards"
  on public.mood_boards for insert with check (auth.uid() = author_id);
create policy "Users can update own boards"
  on public.mood_boards for update using (auth.uid() = author_id) with check (auth.uid() = author_id);
create policy "Users or admins can delete boards"
  on public.mood_boards for delete using (auth.uid() = author_id or public.is_admin());

-- comments
create policy "Comments visible unless blocked"
  on public.comments for select
  using (auth.uid() is null or not public.is_blocked_between(auth.uid(), author_id) or public.is_admin());
create policy "Users can insert own comments"
  on public.comments for insert with check (auth.uid() = author_id);
create policy "Users can update own comments"
  on public.comments for update using (auth.uid() = author_id) with check (auth.uid() = author_id);
create policy "Users or admins can delete comments"
  on public.comments for delete using (auth.uid() = author_id or public.is_admin());

-- board_likes
create policy "Likes are publicly readable"
  on public.board_likes for select using (true);
create policy "Users can like boards as themselves"
  on public.board_likes for insert with check (auth.uid() = user_id);
create policy "Users can unlike own likes"
  on public.board_likes for delete using (auth.uid() = user_id);

-- board_saves (private)
create policy "Users can read own saves"
  on public.board_saves for select using (auth.uid() = user_id);
create policy "Users can save boards as themselves"
  on public.board_saves for insert with check (auth.uid() = user_id);
create policy "Users can remove own saves"
  on public.board_saves for delete using (auth.uid() = user_id);

-- follows
create policy "Follows are publicly readable"
  on public.follows for select using (true);
create policy "Users can follow as themselves"
  on public.follows for insert with check (auth.uid() = follower_id);
create policy "Users can unfollow as themselves"
  on public.follows for delete using (auth.uid() = follower_id);

-- blocks (private to blocker)
create policy "Users can view own blocks"
  on public.blocks for select using (auth.uid() = blocker_id);
create policy "Users can block as themselves"
  on public.blocks for insert with check (auth.uid() = blocker_id);
create policy "Users can unblock as themselves"
  on public.blocks for delete using (auth.uid() = blocker_id);

-- reports
create policy "Reporters and admins can view reports"
  on public.reports for select using (auth.uid() = reporter_id or public.is_admin());
create policy "Users can submit own reports"
  on public.reports for insert with check (auth.uid() = reporter_id);
create policy "Only admins can update reports"
  on public.reports for update using (public.is_admin()) with check (public.is_admin());
create policy "Only admins can delete reports"
  on public.reports for delete using (public.is_admin());

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('board-images', 'board-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "Avatar images are publicly readable"
  on storage.objects for select using (bucket_id = 'avatars');
create policy "Users upload own avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Board images are publicly readable"
  on storage.objects for select using (bucket_id = 'board-images');
create policy "Users upload own board images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'board-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own board images"
  on storage.objects for update to authenticated
  using (bucket_id = 'board-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own board images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'board-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================
-- READING JOURNAL & MEMORY PAGES (PRIVATE BY DEFAULT)
-- ============================================================

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  shelf text not null default 'read' check (shelf in ('read', 'reading', 'want_to_read')),
  date_started date,
  date_finished date,
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  sentiment text check (sentiment is null or sentiment in ('loved', 'liked', 'not_for_me')),
  spine_color text not null default '#4A3347',
  updated_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create table if not exists public.memory_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  is_private boolean not null default true,
  feelings jsonb not null default '[]'::jsonb,
  favorite_characters jsonb not null default '[]'::jsonb,
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, book_id)
);

alter table public.journal_entries enable row level security;
alter table public.memory_pages enable row level security;

-- journal_entries: private to owner
create policy "Users view own journal entries"
  on public.journal_entries for select using (auth.uid() = user_id);
create policy "Users insert own journal entries"
  on public.journal_entries for insert with check (auth.uid() = user_id);
create policy "Users update own journal entries"
  on public.journal_entries for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own journal entries"
  on public.journal_entries for delete using (auth.uid() = user_id);

-- memory_pages: private by default unless owner opts in to share
create policy "Users view own memory pages or shared ones"
  on public.memory_pages for select using (auth.uid() = user_id or is_private = false);
create policy "Users insert own memory pages"
  on public.memory_pages for insert with check (auth.uid() = user_id);
create policy "Users update own memory pages"
  on public.memory_pages for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own memory pages"
  on public.memory_pages for delete using (auth.uid() = user_id);
