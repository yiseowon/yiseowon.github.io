import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.PUBLIC_JOURNAL_SUPABASE_URL;
const key = import.meta.env.PUBLIC_JOURNAL_SUPABASE_KEY;

export const journal = url && key ? createClient(url, key) : null;
export const photoBucket = 'journal-photos';
export const postsTable = 'journal_posts';
export const pageSize = 12;
export const maxPhotos = 6;
export const legacyPostId = 'd5dbef40-cc1c-4738-8039-ab3bc4f4ab86';

export interface JournalPhoto {
  path: string;
  alt: string;
}

export interface JournalPost {
  id: string;
  title: string;
  body: string;
  images: JournalPhoto[];
  created_at: string;
}

export const journalDate = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'long',
});
