import { createHash } from 'node:crypto';
import { z } from 'zod';

import { Difficulty, QuestionCategory } from '@/generated/prisma/enums';

/** Canonical shape every source is normalised to before it reaches the database. */
export const ingestedQuestionSchema = z.object({
  title: z.string().trim().min(8).max(300),
  category: z.enum(QuestionCategory),
  subCategory: z.string().trim().max(80).nullish(),
  difficulty: z.enum(Difficulty),
  contentMarkdown: z.string().trim().min(1),
  sampleAnswer: z.string().trim().nullish(),
  trapPoints: z.array(z.string().trim().min(1)).max(8).default([]),
  tags: z.array(z.string().trim().min(1)).default([]),
  sourceUrl: z.url().nullish(),
});

export type IngestedQuestion = z.output<typeof ingestedQuestionSchema>;

/** Dedup key: SHA-256 of the lower-cased, trimmed title. */
export const hashTitle = (title: string): string =>
  createHash('sha256').update(title.toLowerCase().trim()).digest('hex');

const TAG_KEYWORDS: Record<string, RegExp> = {
  javascript: /\b(javascript|js|closure|prototype|promise|hoisting|event loop)\b/i,
  typescript: /\btypescript\b/i,
  react: /\b(react|jsx|hook|usestate|useeffect|redux)\b/i,
  nextjs: /\b(next\.?js|app router|server component)\b/i,
  database: /\b(database|sql|index|acid|transaction|postgres|mysql|sharding|replication|normali[sz]ation)\b/i,
  caching: /\b(cach(e|ing)|redis|cdn)\b/i,
  messaging: /\b(kafka|rabbitmq|queue|message broker|pub\/?sub|event[- ]driven)\b/i,
  concurrency: /\b(concurren|thread|lock|race condition|deadlock|lmax|single[- ]writer|mutex)\b/i,
  security: /\b(jwt|oauth|cors|xss|csrf|https|bcrypt|hash)\b/i,
  api: /\b(rest|graphql|grpc|websocket|api)\b/i,
  scalability: /\b(scal(e|ing|ability)|load balanc|availability|throughput|latency|microservice)\b/i,
  resilience: /\b(circuit breaker|retry|back-?pressure|throttl|rate limit|bulkhead|idempoten|failure)\b/i,
  behavioral: /\b(star|conflict|teammate|stakeholder|deadline|mistake|feedback|leadership)\b/i,
};

/** Keyword tags derived from the title and body, merged with the tags a source already set. */
export const autoTag = (question: Pick<IngestedQuestion, 'title' | 'contentMarkdown' | 'category' | 'tags'>) => {
  const haystack = `${question.title}\n${question.contentMarkdown.slice(0, 1500)}`;
  const detected = Object.entries(TAG_KEYWORDS)
    .filter(([, pattern]) => pattern.test(haystack))
    .map(([tag]) => tag);

  return [...new Set([...question.tags, question.category.toLowerCase().replaceAll('_', '-'), ...detected])]
    .map((tag) => tag.toLowerCase().trim())
    .filter(Boolean)
    .slice(0, 8);
};

/** Validate, tag and deduplicate (first occurrence wins). Invalid entries are dropped, not fatal. */
export const normalizeQuestions = (raw: unknown[]): (IngestedQuestion & { contentHash: string })[] => {
  const seen = new Set<string>();
  const result: (IngestedQuestion & { contentHash: string })[] = [];

  for (const entry of raw) {
    const parsed = ingestedQuestionSchema.safeParse(entry);

    if (!parsed.success) continue;

    const title = parsed.data.title.replace(/\s+/g, ' ').replace(/[`*_]/g, '');
    const contentHash = hashTitle(title);

    if (seen.has(contentHash)) continue;

    seen.add(contentHash);
    result.push({ ...parsed.data, title, tags: autoTag({ ...parsed.data, title }), contentHash });
  }

  return result;
};
