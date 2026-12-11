import { z } from 'zod';

export const createGenerationSchema = z.object({
  productName: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(1000),
  language: z.enum(['ar', 'fr', 'en']),
});

export type CreateGeneration = z.infer<typeof createGenerationSchema>;
