/** Promote (or demote) an account: `pnpm db:set-admin user@example.com [USER]`. The user must sign in again. */
import { existsSync } from 'node:fs';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const main = async () => {
  const { prisma } = await import('../src/lib/server/prisma');
  const [email, role = 'ADMIN'] = process.argv.slice(2);

  if (!email || (role !== 'ADMIN' && role !== 'USER')) {
    console.error('Usage: pnpm db:set-admin <email> [ADMIN|USER]');
    process.exit(1);
  }

  try {
    const profile = await prisma.profile.update({ where: { email }, data: { role } });

    console.log(`${profile.email} is now ${profile.role}. Sign out and in again to refresh the session.`);
  } finally {
    await prisma.$disconnect();
  }
};

main().catch((error) => {
  console.error(error.code === 'P2025' ? 'No profile with that email: register the account first.' : error);
  process.exit(1);
});
