-- ============================================================
-- Inkmood v1 — Sample Books Seed (safe to run anytime)
-- Run after schema.sql in the Supabase SQL Editor.
-- Note: User-owned sample rows (profiles, boards, comments,
-- reports) require auth.users rows, which scripts/seed.mjs can
-- create using SUPABASE_SERVICE_ROLE_KEY.
-- ============================================================

insert into public.books (open_library_key, title, author, cover_url, total_pages, first_publish_year, metadata)
values
  ('OL45883W', 'The Secret History', 'Donna Tartt', 'https://covers.openlibrary.org/b/id/744854-L.jpg', 559, 1992, '{"genre":"Dark Academia","tags":["classic","literary","mystery"]}'::jsonb),
  ('OL21192732W', 'Legends & Lattes', 'Travis Baldree', 'https://covers.openlibrary.org/b/id/13028635-L.jpg', 304, 2022, '{"genre":"Cozy Fantasy","tags":["cottagecore","coffee","found-family"]}'::jsonb),
  ('OL20007919W', 'Piranesi', 'Susanna Clarke', 'https://covers.openlibrary.org/b/id/10226290-L.jpg', 272, 2020, '{"genre":"Fantasy","tags":["labyrinth","atmospheric","literary"]}'::jsonb),
  ('OL66554W', 'Pride and Prejudice', 'Jane Austen', 'https://covers.openlibrary.org/b/id/14348537-L.jpg', 432, 1813, '{"genre":"Romance","tags":["classic","regency","wit"]}'::jsonb),
  ('OL24227060W', 'Circe', 'Madeline Miller', 'https://covers.openlibrary.org/b/id/8739376-L.jpg', 393, 2018, '{"genre":"Fantasy","tags":["mythology","literary","islands"]}'::jsonb),
  ('OL20612296W', 'Before the Coffee Gets Cold', 'Toshikazu Kawaguchi', 'https://covers.openlibrary.org/b/id/10138333-L.jpg', 213, 2015, '{"genre":"Minimal","tags":["cozy","tokyo","time-travel"]}'::jsonb)
on conflict (open_library_key) do update set
  title = excluded.title,
  author = excluded.author,
  cover_url = excluded.cover_url,
  total_pages = excluded.total_pages;
