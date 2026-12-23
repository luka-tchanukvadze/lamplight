import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Not env(), which throws when the variable is missing. npm install runs
    // "prisma generate" before anybody has created a .env file
    url: process.env.DATABASE_URL ?? '',
  },
});
