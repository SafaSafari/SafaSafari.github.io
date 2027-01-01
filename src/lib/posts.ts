import { getCollection } from 'astro:content';

export const getPosts = async () =>
  (await getCollection('posts', (p) => !p.data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );

export const formatDate = (d: Date, lang = 'en') =>
  d.toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-GB', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
