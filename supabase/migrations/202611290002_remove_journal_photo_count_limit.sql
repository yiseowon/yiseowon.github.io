alter table public.journal_posts
  drop constraint journal_posts_images_check,
  add constraint journal_posts_images_check check (jsonb_typeof(images) = 'array');
