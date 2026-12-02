import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// The Prisma CLI does not read `.env.local`, where Next.js keeps local secrets.
for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // Schema changes need a session-mode connection; the transaction pooler (DATABASE_URL) cannot run them.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '',
  },
});
