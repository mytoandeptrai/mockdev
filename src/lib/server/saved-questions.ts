import 'server-only';

import type { z } from 'zod';

import { type savedListQuerySchema, savedOutlineSchema, type updateSavedQuestionSchema } from '@/api/saved/schema';
import type { ISavedQuestion, ISavedQuestionListResponse, ISavedRef } from '@/api/saved/type';
import { HttpStatus } from '@/enums/enum';
import type { Prisma } from '@/generated/prisma/client';
import { InterviewStatus, MessageRole, QuestionStatus, SavedQuestionSource } from '@/generated/prisma/enums';
import { chatCompletionJson } from '@/lib/server/llm';
import { prisma } from '@/lib/server/prisma';
import { LANGUAGE_NAMES } from '@/lib/server/resume';

const savedInclude = {
  question: { select: { id: true, category: true, difficulty: true, status: true } },
  message: { select: { sessionId: true, session: { select: { status: true } } } },
} satisfies Prisma.SavedQuestionInclude;

type SavedRecord = Prisma.SavedQuestionGetPayload<{ include: typeof savedInclude }>;

const notFound = { status: HttpStatus.NOT_FOUND, message: 'Saved question not found' };
const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

/**
 * The outline says what a good answer contains, so it is only written once the interview is over (or was deleted):
 * during the interview the one-hint-per-question rule is the only help. Bank questions have their own guideline.
 */
const canOutline = (saved: SavedRecord) =>
  saved.source === SavedQuestionSource.INTERVIEW &&
  (!saved.message || saved.message.session.status === InterviewStatus.COMPLETED);

const serialize = (saved: SavedRecord): ISavedQuestion => {
  const question = saved.question?.status === QuestionStatus.APPROVED ? saved.question : null;

  return {
    id: saved.id,
    source: saved.source,
    prompt: saved.prompt,
    answer: saved.answer,
    hint: saved.hint,
    outline: saved.outline,
    canOutline: canOutline(saved),
    note: saved.note,
    status: saved.status,
    question: question ? { id: question.id, category: question.category, difficulty: question.difficulty } : null,
    sessionId: saved.message?.sessionId ?? null,
    createdAt: saved.createdAt.toISOString(),
  };
};

const getOwned = async (id: string, userId: string): Promise<SavedRecord> => {
  const saved = isUuid(id)
    ? await prisma.savedQuestion.findFirst({ where: { id, userId }, include: savedInclude })
    : null;

  if (!saved) throw notFound;

  return saved;
};

/**
 * A question saved while the interview was running has no answer yet (and maybe no hint): copy them from the
 * transcript once they exist, so the entry stays complete after the interview is deleted.
 */
export const syncFromTranscript = async (userId: string) => {
  const stale = await prisma.savedQuestion.findMany({
    where: { userId, messageId: { not: null }, OR: [{ answer: null }, { hint: { isEmpty: true } }] },
    select: {
      id: true,
      answer: true,
      hint: true,
      message: { select: { sessionId: true, turnIndex: true, hint: true } },
    },
  });

  await Promise.all(
    stale.map(async ({ id, answer, hint, message }) => {
      if (!message) return;

      const reply =
        answer === null
          ? await prisma.interviewMessage.findFirst({
              where: { sessionId: message.sessionId, turnIndex: message.turnIndex + 1, role: MessageRole.USER },
              select: { content: true },
            })
          : null;
      const data = {
        ...(reply ? { answer: reply.content } : {}),
        ...(!hint.length && message.hint.length ? { hint: message.hint } : {}),
      };

      if (Object.keys(data).length) await prisma.savedQuestion.update({ where: { id }, data });
    })
  );
};

type ListQuery = z.output<typeof savedListQuerySchema>;

/** One page of the user's saved questions, newest first. */
export const listSavedQuestions = async (
  userId: string,
  { page, pageSize, status }: ListQuery
): Promise<ISavedQuestionListResponse> => {
  await syncFromTranscript(userId);

  const where = { userId, status };
  const [total, rows] = await Promise.all([
    prisma.savedQuestion.count({ where }),
    prisma.savedQuestion.findMany({
      where,
      include: savedInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(serialize),
    meta: {
      total,
      count: rows.length,
      per_page: pageSize,
      current_page: page,
      total_pages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
};

/** Sources the user already saved. */
export const listSavedRefs = async (userId: string): Promise<ISavedRef[]> =>
  prisma.savedQuestion.findMany({
    where: { userId, OR: [{ questionId: { not: null } }, { messageId: { not: null } }] },
    select: { id: true, questionId: true, messageId: true },
  });

export const getSavedQuestion = async (id: string, userId: string) => serialize(await getOwned(id, userId));

/** Save a bank question learners can see. Saving it again returns the existing entry. */
export const saveBankQuestion = async (userId: string, questionId: string) => {
  const question = await prisma.question.findFirst({
    where: { id: questionId, status: QuestionStatus.APPROVED },
    select: { id: true, title: true, contentMarkdown: true },
  });

  if (!question) throw { status: HttpStatus.NOT_FOUND, message: 'Question not found' };

  const saved = await prisma.savedQuestion.upsert({
    where: { userId_questionId: { userId, questionId } },
    create: {
      userId,
      source: SavedQuestionSource.BANK,
      questionId,
      prompt: question.title,
      context: question.contentMarkdown,
    },
    update: {},
    include: savedInclude,
  });

  return serialize(saved);
};

/** Save an interviewer question of one of the user's own sessions, with the answer and hint given so far. */
export const saveInterviewQuestion = async (userId: string, messageId: string) => {
  const message = await prisma.interviewMessage.findFirst({
    where: { id: messageId, role: MessageRole.AI, session: { userId } },
    select: { id: true, sessionId: true, turnIndex: true, content: true, hint: true },
  });

  if (!message) throw { status: HttpStatus.NOT_FOUND, message: 'Interview question not found' };

  const reply = await prisma.interviewMessage.findFirst({
    where: { sessionId: message.sessionId, turnIndex: message.turnIndex + 1, role: MessageRole.USER },
    select: { content: true },
  });
  const saved = await prisma.savedQuestion.upsert({
    where: { userId_messageId: { userId, messageId } },
    create: {
      userId,
      source: SavedQuestionSource.INTERVIEW,
      messageId,
      prompt: message.content,
      answer: reply?.content,
      hint: message.hint,
    },
    update: {},
    include: savedInclude,
  });

  return serialize(saved);
};

export const updateSavedQuestion = async (
  id: string,
  userId: string,
  data: z.output<typeof updateSavedQuestionSchema>
) => {
  const { count } = isUuid(id) ? await prisma.savedQuestion.updateMany({ where: { id, userId }, data }) : { count: 0 };

  if (!count) throw notFound;

  return getSavedQuestion(id, userId);
};

export const deleteSavedQuestion = async (id: string, userId: string) => {
  const { count } = isUuid(id) ? await prisma.savedQuestion.deleteMany({ where: { id, userId } }) : { count: 0 };

  if (!count) throw notFound;
};

/**
 * Write the study outline of a saved interview question: the points a strong answer covers, never the answer.
 * Generated once; asking again returns the stored one.
 */
export const generateSavedOutline = async (id: string, userId: string, locale: string) => {
  await syncFromTranscript(userId);

  const saved = await getOwned(id, userId);

  if (saved.outline.length) return serialize(saved);
  if (!canOutline(saved)) {
    throw { status: HttpStatus.CONFLICT, message: 'The outline is available once the interview is finished' };
  }

  // Interviewer questions often build on the previous exchange, so it goes along when the transcript still exists.
  const source = saved.messageId
    ? await prisma.interviewMessage.findUnique({
        where: { id: saved.messageId },
        select: { turnIndex: true, session: { select: { id: true, targetRole: true, targetLevel: true } } },
      })
    : null;
  const earlier = source
    ? await prisma.interviewMessage.findMany({
        where: { sessionId: source.session.id, turnIndex: { lt: source.turnIndex } },
        orderBy: { turnIndex: 'desc' },
        take: 4,
        select: { role: true, content: true },
      })
    : [];
  const context = [
    source ? `Target: ${source.session.targetLevel} ${source.session.targetRole}.` : '',
    earlier.length
      ? `Conversation before the question (it may refer to it):\n${earlier
          .reverse()
          .map(
            ({ role, content }) => `${role === MessageRole.AI ? 'Interviewer' : 'Candidate'}: ${content.slice(0, 1500)}`
          )
          .join('\n')}`
      : '',
    `Interviewer's question:\n${saved.prompt.slice(0, 3000)}`,
    saved.answer ? `What the candidate answered:\n${saved.answer.slice(0, 3000)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  const { points } = await chatCompletionJson(
    [
      {
        role: 'system',
        content: `You help a candidate study a question they were asked in a mock technical interview, after the interview.
Reply with JSON only: {"points": ["...", "...", "..."]}.
Rules:
- 4 to 6 points, each one line (max 30 words), written in ${LANGUAGE_NAMES[locale] ?? 'English'}.
- Each point names something a strong answer must cover: a concept, a trade-off, a structure step, a failure case, a metric to quote.
- Order them the way a good answer would flow.
- When the candidate's answer missed or got something wrong, make sure a point covers that gap, without quoting them.
- It is an outline, not the answer: no full sentences to recite, no code, no worked solution.
- When the question is about the candidate's own experience, say what to bring from it (situation, decision, result), not invented facts.`,
      },
      { role: 'user', content: context },
    ],
    savedOutlineSchema,
    { temperature: 0.4, usage: { feature: 'outline', userId } }
  );

  // Guarded write: a concurrent second request must not replace the outline the user already saw.
  await prisma.savedQuestion.updateMany({
    where: { id, userId, outline: { isEmpty: true } },
    data: { outline: points },
  });

  return getSavedQuestion(id, userId);
};

/** Text of a saved question the user owns, to practise it again in a new interview. */
export const getPracticeSource = async (id: string, userId: string) => {
  const saved = await getOwned(id, userId);

  return {
    questionId: saved.question?.status === QuestionStatus.APPROVED ? saved.question.id : null,
    prompt: saved.context ? `${saved.prompt}\n\n${saved.context}` : saved.prompt,
  };
};
