import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Migrations go through the DIRECT (non-pooled) connection: they can fail
    // or hang through Neon's pooler. The app itself uses DATABASE_URL (pooled).
    url: process.env['DIRECT_URL'],
  },
});
