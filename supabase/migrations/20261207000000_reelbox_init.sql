-- ReelBox initial schema
-- Tables are prefixed with "rb_" so this can live safely in a Supabase project shared with other apps.


-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table if not exists public.rb_profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name  text check (char_length(display_name) between 1 and 60),
  avatar_url    text check (avatar_url is null or avatar_url ~ '^https://'),
  region        text not null default 'NG' check (region ~ '^[A-Z]{2}$'),
  role          text not null default 'user' check (role in ('user', 'admin')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create or replace function public.rb_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists rb_profiles_touch on public.rb_profiles;
create trigger rb_profiles_touch before update on public.rb_profiles
  for each row execute function public.rb_touch_updated_at();

-- Create a profile whenever a user signs up (email or OAuth).
create or replace function public.rb_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.rb_profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name',
                  new.raw_user_meta_data ->> 'full_name',
                  new.raw_user_meta_data ->> 'name',
                  split_part(new.email, '@', 1)), 60),
    case when (new.raw_user_meta_data ->> 'avatar_url') like 'https://%'
         then new.raw_user_meta_data ->> 'avatar_url' end
  )
  on conflict (id) do nothing;
  return new;
exception when others then
  -- Never block sign-up (this auth instance may be shared with other apps);
  -- the client calls rb_ensure_profile() on first load as a fallback.
  return new;
end $$;

drop trigger if exists rb_on_auth_user_created on auth.users;
create trigger rb_on_auth_user_created after insert on auth.users
  for each row execute function public.rb_handle_new_user();

-- Lazily create the caller's profile (users who existed before ReelBox, or if the trigger failed).
-- No bulk backfill: users of other apps sharing this auth instance should not appear in ReelBox.
create or replace function public.rb_ensure_profile()
returns public.rb_profiles language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  result public.rb_profiles;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  insert into public.rb_profiles (id, display_name)
  select u.id, left(coalesce(u.raw_user_meta_data ->> 'display_name',
                             u.raw_user_meta_data ->> 'full_name',
                             u.raw_user_meta_data ->> 'name',
                             split_part(u.email, '@', 1)), 60)
  from auth.users u where u.id = uid
  on conflict (id) do nothing;
  select * into result from public.rb_profiles where id = uid;
  return result;
end $$;

revoke execute on function public.rb_ensure_profile() from public, anon;
grant execute on function public.rb_ensure_profile() to authenticated;

create or replace function public.rb_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rb_profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.rb_profiles enable row level security;


drop policy if exists "rb_profiles self update" on public.rb_profiles;
create policy "rb_profiles self update" on public.rb_profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

-- Users may edit only these columns; "role" can be changed only with the service role / SQL editor.
revoke update on public.rb_profiles from anon, authenticated;
grant update (username, display_name, avatar_url, region) on public.rb_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Watchlist
-- ---------------------------------------------------------------------------
create table if not exists public.rb_watchlist (
  user_id      uuid not null references auth.users (id) on delete cascade,
  media_type   text not null check (media_type in ('movie', 'tv')),
  tmdb_id      integer not null check (tmdb_id > 0),
  title        text not null check (char_length(title) between 1 and 300),
  poster_path  text check (poster_path is null or poster_path ~ '^/[A-Za-z0-9._-]+$'),
  added_at     timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id)
);
create index if not exists rb_watchlist_user_added on public.rb_watchlist (user_id, added_at desc);

alter table public.rb_watchlist enable row level security;
drop policy if exists "rb_watchlist owner" on public.rb_watchlist;
create policy "rb_watchlist owner" on public.rb_watchlist for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Watch history / continue watching (only for titles playable in-app)
-- ---------------------------------------------------------------------------
create table if not exists public.rb_watch_history (
  user_id           uuid not null references auth.users (id) on delete cascade,
  source            text not null check (source in ('archive', 'upload')),
  source_id         text not null check (char_length(source_id) between 1 and 200),
  title             text not null check (char_length(title) between 1 and 300),
  poster_url        text check (poster_url is null or poster_url ~ '^https://'),
  position_seconds  numeric(10, 2) not null default 0 check (position_seconds >= 0),
  duration_seconds  numeric(10, 2) check (duration_seconds is null or duration_seconds > 0),
  updated_at        timestamptz not null default now(),
  primary key (user_id, source, source_id)
);
create index if not exists rb_history_user_updated on public.rb_watch_history (user_id, updated_at desc);

alter table public.rb_watch_history enable row level security;
drop policy if exists "rb_history owner" on public.rb_watch_history;
create policy "rb_history owner" on public.rb_watch_history for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------
create table if not exists public.rb_reviews (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.rb_profiles (id) on delete cascade,
  media_type  text not null check (media_type in ('movie', 'tv')),
  tmdb_id     integer not null check (tmdb_id > 0),
  title       text not null check (char_length(title) between 1 and 300),
  poster_path text check (poster_path is null or poster_path ~ '^/[A-Za-z0-9._-]+$'),
  rating      smallint not null check (rating between 1 and 10),
  body        text check (body is null or char_length(body) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, media_type, tmdb_id)
);
create index if not exists rb_reviews_title on public.rb_reviews (media_type, tmdb_id, created_at desc);

drop trigger if exists rb_reviews_touch on public.rb_reviews;
create trigger rb_reviews_touch before update on public.rb_reviews
  for each row execute function public.rb_touch_updated_at();

alter table public.rb_reviews enable row level security;
drop policy if exists "rb_reviews readable" on public.rb_reviews;
create policy "rb_reviews readable" on public.rb_reviews for select using (true);
drop policy if exists "rb_reviews insert own" on public.rb_reviews;
create policy "rb_reviews insert own" on public.rb_reviews for insert with check (auth.uid() = user_id);
drop policy if exists "rb_reviews update own" on public.rb_reviews;
create policy "rb_reviews update own" on public.rb_reviews for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "rb_reviews delete own or admin" on public.rb_reviews;
create policy "rb_reviews delete own or admin" on public.rb_reviews for delete
  using (auth.uid() = user_id or public.rb_is_admin());

-- ---------------------------------------------------------------------------
-- Licensed videos uploaded by admins (streamed from Supabase Storage)
-- ---------------------------------------------------------------------------
create table if not exists public.rb_videos (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title             text not null check (char_length(title) between 1 and 200),
  description       text check (description is null or char_length(description) <= 5000),
  storage_path      text not null unique,
  poster_url        text check (poster_url is null or poster_url ~ '^https://'),
  backdrop_url      text check (backdrop_url is null or backdrop_url ~ '^https://'),
  release_year      smallint check (release_year is null or release_year between 1880 and 2100),
  duration_seconds  integer check (duration_seconds is null or duration_seconds > 0),
  genres            text[] not null default '{}',
  tmdb_id           integer check (tmdb_id is null or tmdb_id > 0),
  media_type        text check (media_type is null or media_type in ('movie', 'tv')),
  license_note      text not null check (char_length(license_note) between 3 and 500),
  is_published      boolean not null default false,
  view_count        bigint not null default 0,
  created_by        uuid references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists rb_videos_published on public.rb_videos (is_published, created_at desc);
create index if not exists rb_videos_tmdb on public.rb_videos (media_type, tmdb_id) where tmdb_id is not null;

drop trigger if exists rb_videos_touch on public.rb_videos;
create trigger rb_videos_touch before update on public.rb_videos
  for each row execute function public.rb_touch_updated_at();

alter table public.rb_videos enable row level security;
drop policy if exists "rb_videos public read" on public.rb_videos;
create policy "rb_videos public read" on public.rb_videos for select
  using (is_published or public.rb_is_admin());
drop policy if exists "rb_videos admin write" on public.rb_videos;
create policy "rb_videos admin write" on public.rb_videos for all
  using (public.rb_is_admin()) with check (public.rb_is_admin());

-- Safe view counter callable by anyone (cannot touch other columns).
create or replace function public.rb_increment_view(p_video_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.rb_videos set view_count = view_count + 1
  where id = p_video_id and is_published;
$$;
revoke all on function public.rb_increment_view(uuid) from public;
grant execute on function public.rb_increment_view(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage: private "rb-videos" bucket (signed URLs), public "rb-media" bucket for artwork
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rb-videos', 'rb-videos', false, 5368709120, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rb-media', 'rb-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "rb-videos read published" on storage.objects;
create policy "rb-videos read published" on storage.objects for select
  using (
    bucket_id = 'rb-videos' and (
      public.rb_is_admin()
      or exists (select 1 from public.rb_videos v where v.storage_path = storage.objects.name and v.is_published)
    )
  );

drop policy if exists "rb-videos admin insert" on storage.objects;
create policy "rb-videos admin insert" on storage.objects for insert
  with check (bucket_id in ('rb-videos', 'rb-media') and public.rb_is_admin());

drop policy if exists "rb-videos admin update" on storage.objects;
create policy "rb-videos admin update" on storage.objects for update
  using (bucket_id in ('rb-videos', 'rb-media') and public.rb_is_admin());

drop policy if exists "rb-videos admin delete" on storage.objects;
create policy "rb-videos admin delete" on storage.objects for delete
  using (bucket_id in ('rb-videos', 'rb-media') and public.rb_is_admin());

drop policy if exists "rb-media read" on storage.objects;
create policy "rb-media read" on storage.objects for select using (bucket_id = 'rb-media');

-- Avatars: users may upload to rb-media/avatars/<their uid>/...
drop policy if exists "rb-media avatar insert" on storage.objects;
create policy "rb-media avatar insert" on storage.objects for insert
  with check (bucket_id = 'rb-media' and (storage.foldername(name))[1] = 'avatars'
              and (storage.foldername(name))[2] = auth.uid()::text);
drop policy if exists "rb-media avatar update" on storage.objects;
create policy "rb-media avatar update" on storage.objects for update
  using (bucket_id = 'rb-media' and (storage.foldername(name))[1] = 'avatars'
         and (storage.foldername(name))[2] = auth.uid()::text);

-- To make yourself an admin, run in the SQL editor:
--   update public.rb_profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');

-- Profiles are visible to their owner, and publicly only once the user has posted a review
-- (needed to show review authors). Defined last because it references rb_reviews.
drop policy if exists "rb_profiles readable" on public.rb_profiles;
create policy "rb_profiles readable" on public.rb_profiles for select using (
  auth.uid() = id
  or exists (select 1 from public.rb_reviews r where r.user_id = rb_profiles.id)
);
