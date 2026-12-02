/**
 * Question ingestion CLI: `pnpm db:seed [--skip-llm] [--per-topic=3] [--extended]`.
 * Crawls curated GitHub Markdown, generates canonical questions with the LLM, normalises, deduplicates
 * (SHA-256 of the title) and inserts what is new. Safe to re-run. `--extended` crawls every entry of each source
 * and adds the extended topic list (1,000+ questions).
 */
import { existsSync } from 'node:fs';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const main = async () => {
  // Imported after the env files are loaded: `src/constants/env.ts` validates `process.env` on import.
  const { runIngestion } = await import('../src/lib/server/ingestion/run');
  const { prisma } = await import('../src/lib/server/prisma');
  const args = process.argv.slice(2);
  const perTopic = Number(args.find((arg) => arg.startsWith('--per-topic='))?.split('=')[1]) || 3;

  try {
    const result = await runIngestion({
      skipLlm: args.includes('--skip-llm'),
      questionsPerTopic: perTopic,
      extended: args.includes('--extended'),
      log: (message) => console.log(message),
    });

    console.log(
      `\nDone: ${result.inserted} inserted, ${result.duplicates} skipped (duplicates or invalid), ${result.total} questions in the bank.`
    );

    if (result.total < 50) {
      console.error('Expected at least 50 questions in the bank.');
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
