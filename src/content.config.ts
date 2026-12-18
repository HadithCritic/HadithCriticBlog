import { defineCollection } from 'astro:content';
import { z } from 'zod';
import { glob } from 'astro/loaders';

const articleCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    updated: z.date().optional(),
    author: z.string().default('HadithCritic'),
    tags: z.array(z.string()).default([]),
    category: z.enum([
      'Origins & Early History',
      'Transmission & Narrators',
      'Theology & Epistemology',
      'Prophecies & Eschatology',
    ]),
    thumbnail: z.string().optional(),
    heroAlt: z.string().optional(),
    /* A line under the cover saying what it shows (edition style only). */
    heroCaption: z.string().optional(),
    /* Set in the edition style: EditionOpening, src/styles/edition.css. */
    edition: z.boolean().default(false),
    draft: z.boolean().default(false),
    preview: z.boolean().default(false),
  }),
});

export const collections = {
  'articles': articleCollection,
};
