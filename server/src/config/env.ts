import { z } from 'zod';

const envSchema = z.object({
  GROQ_API_KEY: z
    .string({ error: 'GROQ_API_KEY is missing' })
    .startsWith('gsk_', { error: 'GROQ_API_KEY must start with "gsk_"' }),
  GROQ_MODEL: z.string().default('openai/gpt-oss-120b'),
});

export type Env = z.infer<typeof envSchema>;

// Runs once at startup. If the config is wrong the server stops right away
// with a clear message instead of failing randomly later.
export const validateEnv = (config: Record<string, unknown>): Env => {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const problems = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  return result.data;
};
