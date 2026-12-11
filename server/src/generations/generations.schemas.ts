import { z } from 'zod';

export const createGenerationSchema = z.object({
  productId: z.number().int().positive(),
  language: z.enum(['ar', 'fr', 'en']),
});

export type CreateGeneration = z.infer<typeof createGenerationSchema>;
