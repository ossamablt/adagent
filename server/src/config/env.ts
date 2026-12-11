import { z } from 'zod';

const postgresUrl = (name: string) =>
  z
    .string({ error: `${name} is missing` })
    .regex(/^postgres(ql)?:\/\//, { error: `${name} must be a postgresql:// URL` });

const envSchema = z.object({
  GROQ_API_KEY: z
    .string({ error: 'GROQ_API_KEY is missing' })
    .startsWith('gsk_', { error: 'GROQ_API_KEY must start with "gsk_"' }),
  GROQ_MODEL: z.string().default('openai/gpt-oss-120b'),

  // Pooled connection (host contains "-pooler"): used by the app at runtime.
  DATABASE_URL: postgresUrl('DATABASE_URL'),
  // Direct connection (no "-pooler"): used by Prisma for migrations only.
  DIRECT_URL: postgresUrl('DIRECT_URL').refine((u) => !u.includes('-pooler'), {
    error: 'DIRECT_URL must be the direct URL (without "-pooler")',
  }),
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
