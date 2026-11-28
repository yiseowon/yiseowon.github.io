const owner = 'yiseowon';
const repository = `${owner}/${owner}.github.io`;
const newsLabel = 'portfolio-news';

export const composeUrl = `https://github.com/${repository}/issues/new?template=portfolio-news.yml`;

interface Issue {
  number: number;
  state: string;
  body: string | null;
  created_at: string;
  user: { login: string } | null;
  labels: { name: string }[];
  pull_request?: unknown;
}

interface NewsPost {
  number: number;
  text: string;
  publishedAt: Date;
}

export async function getNewsPosts(token?: string): Promise<NewsPost[]> {
  const endpoint = new URL(`https://api.github.com/repos/${repository}/issues`);
  endpoint.search = new URLSearchParams({
    creator: owner,
    labels: newsLabel,
    state: 'open',
    sort: 'created',
    direction: 'desc',
    per_page: '100',
  }).toString();

  const headers = new Headers({ Accept: 'application/vnd.github+json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const posts: NewsPost[] = [];
  let page = 1;
  let hasNextPage: boolean;
  do {
    endpoint.searchParams.set('page', String(page));
    const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`GitHub Issues returned HTTP ${response.status}`);
    const issues = await response.json() as Issue[];
    if (!Array.isArray(issues)) throw new Error('Unexpected GitHub Issues response');

    for (const issue of issues) {
      if (
        issue.pull_request ||
        issue.state !== 'open' ||
        issue.user?.login.toLowerCase() !== owner ||
        !issue.labels.some((label) => label.name === newsLabel)
      ) continue;

      const text = issue.body?.replace(/^### 내용[ \t]*(?:\r?\n|$)/, '').trim();
      const publishedAt = new Date(issue.created_at);
      if (text && Number.isFinite(publishedAt.getTime())) {
        posts.push({ number: issue.number, text, publishedAt });
      }
    }
    hasNextPage = response.headers.get('link')?.includes('rel="next"') ?? false;
    page += 1;
  } while (hasNextPage);

  return posts.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
}
