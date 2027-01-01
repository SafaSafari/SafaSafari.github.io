import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    lang: z.enum(['en', 'fa']).default('en'),
    translation: z.string().optional(), // id of the same post in the other language
    ai: z.string().optional(), // how AI was used, shown under the title
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
