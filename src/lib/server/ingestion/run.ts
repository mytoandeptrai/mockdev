import { prisma } from '@/lib/server/prisma';
import { crawlGithubSources } from './github-sources';
import { enrichCrawledQuestions, generateLlmQuestions } from './llm-source';
import { normalizeQuestions } from './normalize';

export interface IIngestionOptions {
  /** Skip the LLM (generation and enrichment): crawl only. */
  skipLlm?: boolean;
  questionsPerTopic?: number;
  /** Full crawl of every source plus the extended topic list: slow, meant for the CLI. */
  extended?: boolean;
  log?: (message: string) => void;
}

export interface IIngestionResult {
  crawled: number;
  generated: number;
  inserted: number;
  duplicates: number;
  total: number;
}

/** Crawl + generate, normalise, deduplicate by title hash and insert what is new. Safe to re-run. */
export const runIngestion = async ({
  skipLlm = false,
  questionsPerTopic = 3,
  extended = false,
  log = () => undefined,
}: IIngestionOptions = {}): Promise<IIngestionResult> => {
  log('Source 1: GitHub curated Markdown');
  const crawledRaw = await crawlGithubSources(log, extended);

  // Rating already stored questions again would waste LLM calls: only enrich what is new.
  const existing = new Set(
    (await prisma.question.findMany({ select: { contentHash: true } })).map((question) => question.contentHash)
  );
  const crawledNew = normalizeQuestions(crawledRaw).filter((question) => !existing.has(question.contentHash));

  let crawled = crawledNew;
  let generated: unknown[] = [];

  if (!skipLlm) {
    log(`Enriching ${crawledNew.length} new crawled questions (difficulty, trap points)`);
    crawled = await enrichCrawledQuestions(crawledNew, log);
    log('Source 2: LLM batch generation');
    generated = await generateLlmQuestions(questionsPerTopic, log, extended);
  }

  const questions = normalizeQuestions([...crawled, ...generated]).filter(
    (question) => !existing.has(question.contentHash)
  );
  const { count } = await prisma.question.createMany({ data: questions, skipDuplicates: true });
  const candidates = crawledRaw.length + generated.length;

  return {
    crawled: crawledRaw.length,
    generated: generated.length,
    inserted: count,
    duplicates: candidates - count,
    total: await prisma.question.count(),
  };
};
