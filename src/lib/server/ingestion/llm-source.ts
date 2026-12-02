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
  log: (message: string) => void = () => undefined
): Promise<IngestedQuestion[]> => {
  const questions: IngestedQuestion[] = [];

  for (const { topic, category } of TAXONOMY_TOPICS) {
    try {
      const { questions: generated } = await chatCompletionJson(
        [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Topic: ${topic}\nWrite ${perTopic} distinct questions with mixed difficulty.` },
        ],
        generatedSchema,
        { temperature: 0.7 }
      );

      log(`  ${topic}: ${generated.length} questions`);
      questions.push(
        ...generated.map((question) => ({ ...question, category, tags: ['ai-generated'], sourceUrl: null }))
      );
    } catch (error) {
      log(`  ${topic}: FAILED (${(error as { message?: string }).message ?? String(error)})`);
    }
  }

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

  for (let offset = 0; offset < questions.length; offset += batchSize) {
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
        enrichmentSchema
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
  }

  return enriched;
};
