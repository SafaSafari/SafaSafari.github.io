import rss from '@astrojs/rss';
import { getPosts } from '../lib/posts';

export async function GET(context) {
  return rss({
    title: 'Safa Safari',
    description: 'Reverse engineering, Android malware and low-level projects.',
    site: context.site,
    items: (await getPosts()).map((p) => ({
      title: p.data.title, description: p.data.description, pubDate: p.data.date, link: `/posts/${p.id}/`,
    })),
  });
}
