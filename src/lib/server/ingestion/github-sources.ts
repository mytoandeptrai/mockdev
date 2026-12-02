import { Difficulty, QuestionCategory } from '@/generated/prisma/enums';
import type { IngestedQuestion } from './normalize';

const RAW = 'https://raw.githubusercontent.com';
const MAX_ANSWER_LENGTH = 6000;

type RawQuestion = Omit<IngestedQuestion, 'trapPoints' | 'tags'> & { trapPoints?: string[]; tags?: string[] };

const fetchText = async (url: string): Promise<string> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });

  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);

  return response.text();
};

/** Strip the common leading indentation of a block (answers are nested inside a numbered list). */
const dedent = (block: string): string => {
  const lines = block.replace(/\s+$/, '').split('\n');
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.match(/^ */)?.[0].length ?? 0));

  return lines
    .map((line) => line.slice(Number.isFinite(indent) ? indent : 0))
    .join('\n')
    .trim();
};

const truncate = (text: string): string =>
  text.length > MAX_ANSWER_LENGTH ? `${text.slice(0, MAX_ANSWER_LENGTH).trimEnd()}\n\n…` : text;

/**
 * sudheerj/* READMEs: every entry is `N. ### Question` (a few use `####`) followed by an indented answer that ends with a
 * "Back to Top" link.
 */
export const parseSudheerjReadme = (markdown: string): { title: string; answer: string }[] => {
  const heading = /^\s*\d+\.\s+#{3,4}\s+(.+?)\s*$/gm;
  const matches = [...markdown.matchAll(heading)];

  return matches
    .map((match, index) => {
      const start = (match.index ?? 0) + match[0].length;
      const end = matches[index + 1]?.index ?? markdown.length;
      const answer = dedent(markdown.slice(start, end).split(/\*\*\[⬆ Back to Top\]/)[0] ?? '');

      return { title: match[1].trim(), answer };
    })
    .filter((entry) => entry.title && entry.answer.length > 40);
};

/** system-design-primer: `| Design X | [Solution](solutions/system_design/x/README.md) |` rows. */
export const parseSystemDesignTable = (markdown: string): { title: string; path: string }[] =>
  [...markdown.matchAll(/^\|\s*(Design [^|]+?)\s*\|\s*\[Solution\]\((solutions\/system_design\/[^)]+)\)\s*\|/gm)].map(
    (match) => ({ title: match[1], path: match[2] })
  );

/** developer-roadmap topic file: `# Title`, a description, then a "Visit the following resources" list. */
export const parseRoadmapTopic = (markdown: string): { topic: string; description: string } | null => {
  const topic = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const description = markdown
    .replace(/^#\s+.+$/m, '')
    .split(/^Visit the following resources/m)[0]
    ?.trim();

  return topic && description && description.length > 80 ? { topic, description } : null;
};

const sudheerj = async (
  repo: string,
  category: QuestionCategory,
  subCategory: string,
  limit: number
): Promise<RawQuestion[]> => {
  const sourceUrl = `https://github.com/sudheerj/${repo}`;
  const entries = parseSudheerjReadme(await fetchText(`${RAW}/sudheerj/${repo}/master/README.md`));

  return entries.slice(0, limit).map(({ title, answer }) => ({
    title: title.endsWith('?') ? title : `${title}?`,
    category,
    subCategory,
    difficulty: Difficulty.MID,
    contentMarkdown: `**${title}**\n\nExplain it the way you would to an interviewer: definition first, then a concrete example and the trade-offs.`,
    sampleAnswer: truncate(answer),
    sourceUrl,
  }));
};

const systemDesignPrimer = async (limit: number): Promise<RawQuestion[]> => {
  const base = `${RAW}/donnemartin/system-design-primer/master`;
  const rows = parseSystemDesignTable(await fetchText(`${base}/README.md`)).slice(0, limit);

  return Promise.all(
    rows.map(async ({ title, path }) => {
      const solution = await fetchText(`${base}/${path}`).catch(() => '');
      const useCases = solution.split(/^## Step 2/m)[0]?.split(/^## Step 1[^\n]*\n/m)[1];

      return {
        title,
        category: QuestionCategory.SYSTEM_DESIGN,
        subCategory: 'Design exercise',
        difficulty: Difficulty.SENIOR,
        contentMarkdown: `**${title}**\n\nScope the problem, estimate the load, sketch the high-level design, then scale it.${
          useCases ? `\n\n### Use cases and constraints\n\n${truncate(useCases.trim()).slice(0, 2500)}` : ''
        }`,
        sampleAnswer: solution ? truncate(solution) : null,
        sourceUrl: `https://github.com/donnemartin/system-design-primer/blob/master/${path}`,
      };
    })
  );
};

/**
 * Curated topic files of the developer roadmap (the file names carry a stable node id).
 * `kamranahmedse/developer-roadmap` was transferred to the `nilbuild` organisation; raw URLs do not follow the
 * redirect, so the current owner is used.
 */
const ROADMAP_REPO = 'nilbuild/developer-roadmap';
const ROADMAP_TOPICS: { roadmap: 'backend' | 'system-design'; file: string }[] = [
  { roadmap: 'backend', file: 'acid@qSAdfaGUfn8mtmDjHJi3z.md' },
  { roadmap: 'backend', file: 'cap-theorem@LAdKDJ4LcMaDWqslMvE8X.md' },
  { roadmap: 'backend', file: 'database-indexes@y-xkHFE9YzhNIX3EiWspL.md' },
  { roadmap: 'backend', file: 'n1-problem@bQnOAu863hsHdyNMNyJop.md' },
  { roadmap: 'backend', file: 'transactions@rq_y_OBMD9AH_4aoecvAi.md' },
  { roadmap: 'backend', file: 'sharding-strategies@zWstl08R4uzqve4BdYurp.md' },
  { roadmap: 'backend', file: 'data-replication@wrl7HHWXOaxoKVlNZxZ6d.md' },
  { roadmap: 'backend', file: 'message-brokers@nJ5FpFgGCRaALcWmAKBKT.md' },
  { roadmap: 'backend', file: 'kafka@VoYSis1F1ZfTxMlQlXQKB.md' },
  { roadmap: 'backend', file: 'rabbitmq@GPFRMcY1DEtRgnaZwJ3vW.md' },
  { roadmap: 'backend', file: 'caching@uPjCrDGA2MHylWXbZvMBM.md' },
  { roadmap: 'backend', file: 'circuit-breaker@spkiQTPvXY4qrhhVUkoPV.md' },
  { roadmap: 'backend', file: 'backpressure@JansCqGDyXecQkD1K7E7e.md' },
  { roadmap: 'backend', file: 'graceful-degradation@G9AI_i3MkUE1BsO3_-PH7.md' },
  { roadmap: 'backend', file: 'jwt@UxS_mzVUjLigEwKrXnEeB.md' },
  { roadmap: 'backend', file: 'oauth@vp-muizdICcmU0gN8zmkS.md' },
  { roadmap: 'backend', file: 'cors@LU6WUbkWKbPM1rb2_gEqa.md' },
  { roadmap: 'backend', file: 'grpc@J-TOE2lT4At1mSdNoxPS1.md' },
  { roadmap: 'backend', file: 'graphql@zp3bq38tMnutT2N0tktOW.md' },
  { roadmap: 'backend', file: 'websockets@sVuIdAe08IWJVqAt4z-ag.md' },
  { roadmap: 'backend', file: 'microservices@K55h3aqOGe6-hgVhiFisT.md' },
  { roadmap: 'backend', file: 'normalization@Ge2SnKBrQQrU-oGLz6TmT.md' },
  { roadmap: 'system-design', file: 'cqrs@LTD3dn05c0ruUJW0IQO7z.md' },
  { roadmap: 'system-design', file: 'event-sourcing@7OgRKlwFqrk3XO2z49EI1.md' },
  { roadmap: 'system-design', file: 'load-balancing-algorithms@urSjLyLTE5IIz0TFxMBWL.md' },
  { roadmap: 'system-design', file: 'cache-aside@PK4V9OWNVi8StdA2N13X2.md' },
  { roadmap: 'system-design', file: 'leader-election@AJLBFyAsEdQYF6ygO0MmQ.md' },
  { roadmap: 'system-design', file: 'idempotent-operations@3pRi8M4xQXsehkdfUNtYL.md' },
  { roadmap: 'system-design', file: 'retry-storm@LNmAJmh2ndFtOQIpvX_ga.md' },
  { roadmap: 'system-design', file: 'strangler-fig@VIbXf7Jh9PbQ9L-g6pHUG.md' },
];

const developerRoadmap = async (): Promise<RawQuestion[]> => {
  const results = await Promise.all(
    ROADMAP_TOPICS.map(async ({ roadmap, file }): Promise<RawQuestion | null> => {
      const path = `roadmaps/${roadmap}/content/${file}`;
      const parsed = parseRoadmapTopic(await fetchText(`${RAW}/${ROADMAP_REPO}/master/${path}`).catch(() => ''));

      if (!parsed) return null;

      return {
        title: `What is ${parsed.topic}, and when would you (not) use it in production?`,
        category: roadmap === 'backend' ? QuestionCategory.BACKEND : QuestionCategory.SYSTEM_DESIGN,
        subCategory: parsed.topic,
        difficulty: Difficulty.MID,
        contentMarkdown: `Explain **${parsed.topic}**: the problem it solves, how it works, and the trade-offs and failure modes you have to plan for.`,
        sampleAnswer: parsed.description,
        sourceUrl: `https://github.com/${ROADMAP_REPO}/blob/master/${path.replace('@', '%40')}`,
      };
    })
  );

  return results.filter((question): question is RawQuestion => question !== null);
};

/** Source 1: curated open-source Markdown. A failing repository is reported, the others still load. */
export const crawlGithubSources = async (
  log: (message: string) => void = () => undefined,
  extended = false
): Promise<RawQuestion[]> => {
  // The default run stays small enough for the admin trigger; `extended` takes every entry of each README.
  const limit = extended ? Number.POSITIVE_INFINITY : 25;
  const sources: [string, () => Promise<RawQuestion[]>][] = [
    [
      'sudheerj/javascript-interview-questions',
      () => sudheerj('javascript-interview-questions', QuestionCategory.FRONTEND, 'JavaScript', limit),
    ],
    [
      'sudheerj/reactjs-interview-questions',
      () => sudheerj('reactjs-interview-questions', QuestionCategory.FRONTEND, 'React', limit),
    ],
    ...(extended
      ? ([
          [
            'sudheerj/angular-interview-questions',
            () => sudheerj('angular-interview-questions', QuestionCategory.FRONTEND, 'Angular', limit),
          ],
          [
            'sudheerj/vuejs-interview-questions',
            () => sudheerj('vuejs-interview-questions', QuestionCategory.FRONTEND, 'Vue', limit),
          ],
        ] satisfies [string, () => Promise<RawQuestion[]>][])
      : []),
    ['donnemartin/system-design-primer', () => systemDesignPrimer(8)],
    [ROADMAP_REPO, developerRoadmap],
  ];
  const questions: RawQuestion[] = [];

  for (const [name, load] of sources) {
    try {
      const loaded = await load();

      log(`  ${name}: ${loaded.length} questions`);
      questions.push(...loaded);
    } catch (error) {
      log(`  ${name}: FAILED (${error instanceof Error ? error.message : String(error)})`);
    }
  }

  return questions;
};
