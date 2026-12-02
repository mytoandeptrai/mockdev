import { z } from 'zod';

import { Difficulty, QuestionCategory } from '@/generated/prisma/enums';
import { chatCompletionJson } from '@/lib/server/llm';
import type { IngestedQuestion } from './normalize';

/** Taxonomy fed to the LLM batch generator (source 2). */
export const TAXONOMY_TOPICS: { topic: string; category: QuestionCategory }[] = [
  {
    topic: 'React lifecycle and rendering (effects, memoisation, reconciliation)',
    category: QuestionCategory.FRONTEND,
  },
  {
    topic: 'Next.js App Router (server components, caching, streaming, route handlers)',
    category: QuestionCategory.FRONTEND,
  },
  {
    topic: 'Database indexing (B-tree, composite and covering indexes, query plans)',
    category: QuestionCategory.BACKEND,
  },
  {
    topic: 'Concurrency (race conditions, locks, optimistic vs pessimistic control)',
    category: QuestionCategory.CS_FUNDAMENTALS,
  },
  { topic: 'ACID transactions and isolation levels', category: QuestionCategory.BACKEND },
  {
    topic: 'Kafka vs RabbitMQ (delivery semantics, ordering, consumer groups)',
    category: QuestionCategory.SYSTEM_DESIGN,
  },
  { topic: 'LMAX Disruptor and the single-writer principle', category: QuestionCategory.SYSTEM_DESIGN },
  {
    topic: 'STAR behavioral interviews (conflict, failure, ownership, influence)',
    category: QuestionCategory.BEHAVIORAL,
  },
];

/** Extra topics for the extended seed (`pnpm db:seed --extended`): they balance the frontend-heavy crawl. */
export const EXTENDED_TOPICS: { topic: string; category: QuestionCategory }[] = [
  ...[
    'TypeScript type system (generics, narrowing, utility and conditional types)',
    'Browser rendering and web performance (critical rendering path, Core Web Vitals)',
    'Frontend state management and data fetching (caching, optimistic updates)',
    'Web accessibility and semantic HTML',
    'CSS layout, specificity and responsive design',
    'Frontend security (XSS, CSRF, CSP, cookies)',
    'Frontend testing strategy (unit, integration, end-to-end)',
  ].map((topic) => ({ topic, category: QuestionCategory.FRONTEND })),
  ...[
    'Node.js runtime (event loop, streams, worker threads, memory leaks)',
    'REST API design (versioning, pagination, idempotency, error contracts)',
    'Authentication and authorization (sessions, JWT, OAuth 2.0, RBAC)',
    'SQL query optimisation and schema design',
    'NoSQL data modelling (document, key-value, wide-column)',
    'Caching strategies and invalidation with Redis',
    'Background jobs, queues and retries',
    'Observability (logging, metrics, tracing, alerting)',
    'Docker, Kubernetes and deployment strategies',
    'Backend testing, CI/CD and zero-downtime migrations',
    'Microservices communication (sagas, outbox, service discovery)',
    'Java and the JVM (garbage collection, concurrency utilities)',
    'Python backend development (GIL, asyncio, typing)',
    'Go backend development (goroutines, channels, context)',
  ].map((topic) => ({ topic, category: QuestionCategory.BACKEND })),
  ...[
    'Designing for scalability (sharding, replication, partitioning)',
    'Distributed consensus and consistency models (CAP, Raft, quorum)',
    'Rate limiting, load shedding and backpressure',
    'Designing real-time systems (chat, notifications, presence)',
    'Storage and search systems (object storage, CDN, inverted indexes)',
    'Reliability engineering (SLOs, failover, disaster recovery)',
    'Payment, ordering and booking systems (idempotency, double-spend)',
    'Data pipelines and stream processing',
  ].map((topic) => ({ topic, category: QuestionCategory.SYSTEM_DESIGN })),
  ...[
    'Data structures (arrays, hash tables, trees, heaps, graphs)',
    'Algorithms and complexity analysis (sorting, searching, dynamic programming)',
    'Operating systems (processes, threads, memory, scheduling)',
    'Computer networking (TCP, HTTP/2 and HTTP/3, TLS, DNS)',
    'Object-oriented design and SOLID principles',
    'Design patterns and clean architecture',
    'Git workflows and code review practices',
  ].map((topic) => ({ topic, category: QuestionCategory.CS_FUNDAMENTALS })),
  ...[
    'Teamwork and conflict resolution',
    'Leadership, mentoring and influencing without authority',
    'Handling failure, incidents and production outages',
    'Prioritisation, deadlines and trade-off decisions',
    'Career motivation, growth and receiving feedback',
    'Working with product managers and stakeholders',
  ].map((topic) => ({ topic: `Behavioral (STAR): ${topic}`, category: QuestionCategory.BEHAVIORAL })),
];

/** Run `task` over `items`, two at a time: the LLM calls are independent but free tiers cap concurrency at 2. */
const inBatches = async <T>(items: T[], size: number, task: (item: T) => Promise<void>): Promise<void> => {
  for (let offset = 0; offset < items.length; offset += size) {
    await Promise.all(items.slice(offset, offset + size).map(task));
  }
};

const generatedSchema = z.object({
  questions: z
    .array(
      z.object({
        title: z.string().min(12),
        subCategory: z.string().min(2),
        difficulty: z.enum(Difficulty),
        contentMarkdown: z.string().min(40),
        sampleAnswer: z.string().min(80),
        trapPoints: z.array(z.string().min(5)).min(2).max(5),
      })
    )
    .min(1),
});

const SYSTEM_PROMPT = `You write canonical technical interview questions for a question bank used by software engineers.
Answer with JSON only: {"questions":[{"title","subCategory","difficulty","contentMarkdown","sampleAnswer","trapPoints"}]}.
- title: one precise interview question, no numbering.
- subCategory: 1-3 words.
- difficulty: JUNIOR, MID or SENIOR.
- contentMarkdown: Markdown, what the interviewer asks plus the follow-ups they would probe.
- sampleAnswer: Markdown, a structured answer a strong candidate would give (for behavioral topics use the STAR structure).
- trapPoints: 2-5 concrete mistakes or misconceptions candidates fall into.`;

/** Source 2: generate canonical questions per taxonomy topic with structured (Zod-validated) output. */
export const generateLlmQuestions = async (
  perTopic = 3,
  log: (message: string) => void = () => undefined,
  extended = false
): Promise<IngestedQuestion[]> => {
  const questions: IngestedQuestion[] = [];
  const topics = extended ? [...TAXONOMY_TOPICS, ...EXTENDED_TOPICS] : TAXONOMY_TOPICS;

  await inBatches(topics, 2, async ({ topic, category }) => {
    try {
      const { questions: generated } = await chatCompletionJson(
        [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Topic: ${topic}\nWrite ${perTopic} distinct questions with mixed difficulty.` },
        ],
        generatedSchema,
        { temperature: 0.7, usage: { feature: 'ingestion' } }
      );

      log(`  ${topic}: ${generated.length} questions`);
      questions.push(
        ...generated.map((question) => ({ ...question, category, tags: ['ai-generated'], sourceUrl: null }))
      );
    } catch (error) {
      log(`  ${topic}: FAILED (${(error as { message?: string }).message ?? String(error)})`);
    }
  });

  return questions;
};

const enrichmentSchema = z.object({
  items: z.array(
    z.object({
      index: z.number().int(),
      difficulty: z.enum(Difficulty),
      trapPoints: z.array(z.string().min(5)).min(2).max(4),
    })
  ),
});

/** Crawled questions carry no difficulty or trap points: ask the LLM to rate them in batches. Best effort. */
export const enrichCrawledQuestions = async <
  T extends { title: string; difficulty: Difficulty; trapPoints?: string[] },
>(
  questions: T[],
  log: (message: string) => void = () => undefined,
  batchSize = 20
): Promise<T[]> => {
  const enriched = [...questions];

  const offsets = Array.from({ length: Math.ceil(questions.length / batchSize) }, (_, index) => index * batchSize);

  await inBatches(offsets, 2, async (offset) => {
    const batch = questions.slice(offset, offset + batchSize);

    try {
      const { items } = await chatCompletionJson(
        [
          {
            role: 'system',
            content:
              'You rate interview questions. Answer with JSON only: {"items":[{"index","difficulty","trapPoints"}]}. difficulty is JUNIOR, MID or SENIOR. trapPoints are 2-4 concrete mistakes candidates make when answering that question.',
          },
          { role: 'user', content: batch.map((question, index) => `${index}. ${question.title}`).join('\n') },
        ],
        enrichmentSchema,
        { usage: { feature: 'ingestion' } }
      );

      for (const item of items) {
        const target = enriched[offset + item.index];

        if (target && item.index < batch.length) {
          enriched[offset + item.index] = { ...target, difficulty: item.difficulty, trapPoints: item.trapPoints };
        }
      }
    } catch (error) {
      log(
        `  enrichment batch ${offset / batchSize + 1}: skipped (${(error as { message?: string }).message ?? error})`
      );
    }
  });

  return enriched;
};
