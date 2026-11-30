import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/index.mdx', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    company: z.string(),
    event: z.string().optional(),
    role: z.string(),
    techStack: z.array(z.string()),
    shortDesc: z.string(),
    category: z.string(),
    features: z.array(z.string()),
    hashtags: z.array(z.string()),
    learnings: z.array(z.string()),
    links: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        })
      )
      .optional(),
    coverImage: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    isOngoing: z.boolean().default(false),
    featured: z.boolean().default(false),
    order: z.number(),
    demo: z.object({
      src: z.string(),
      poster: z.string(),
    }).optional(),
    screenshots: z
      .array(z.object({ src: z.string(), caption: z.string() }))
      .default([]),
  }),
});

export const collections = { projects };
