import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.PUBLIC_JOURNAL_SUPABASE_URL;
const key = import.meta.env.PUBLIC_JOURNAL_SUPABASE_KEY;

export const journal = url && key ? createClient(url, key) : null;
export const photoBucket = 'journal-photos';
export const postsTable = 'journal_posts';
export const pageSize = 12;
export const legacyPostId = 'd5dbef40-cc1c-4738-8039-ab3bc4f4ab86';

export interface JournalPhoto {
  path: string;
  alt: string;
  at?: number;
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

export const journalListDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'short',
});

export function renderJournalContent(
  container: Element,
  body: string,
  photos: { src: string; alt: string; at?: number }[],
) {
  const content = document.createDocumentFragment();
  let offset = 0;

  function appendText(end: number) {
    const text = body.slice(offset, end);
    offset = end;
    if (!text.trim()) return;
    const paragraph = document.createElement('p');
    paragraph.className = 'whitespace-pre-wrap break-words leading-relaxed text-slate-700 dark:text-slate-200';
    paragraph.textContent = text;
    content.append(paragraph);
  }

  for (const photo of photos) {
    const at = typeof photo.at === 'number' && Number.isInteger(photo.at) ? photo.at : body.length;
    appendText(Math.min(body.length, Math.max(offset, at)));
    const image = document.createElement('img');
    image.src = photo.src;
    image.alt = photo.alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.className = 'mx-auto max-h-[34rem] max-w-full rounded-lg object-contain';
    content.append(image);
  }

  appendText(body.length);
  container.replaceChildren(content);
}
