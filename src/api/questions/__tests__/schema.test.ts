import { describe, expect, it } from 'vitest';

import { questionFormToBody, questionListQuerySchema, questionPatchSchema } from '../schema';

describe('question schemas', () => {
  it('applies list defaults and drops empty filters', () => {
    expect(questionListQuerySchema.parse({ category: '', search: '  ' })).toEqual({ page: 1, pageSize: 10 });
  });

  it('rejects an unknown category and an oversized page', () => {
    expect(questionListQuerySchema.safeParse({ category: 'DEVOPS' }).success).toBe(false);
    expect(questionListQuerySchema.safeParse({ pageSize: 500 }).success).toBe(false);
  });

  it('does not add defaults to a partial update', () => {
    expect(questionPatchSchema.parse({ status: 'ARCHIVED' })).toEqual({ status: 'ARCHIVED' });
  });

  it('turns the form text fields into lists and nulls', () => {
    const body = questionFormToBody({
      title: 'What is a closure?',
      category: 'FRONTEND',
      subCategory: '',
      difficulty: 'JUNIOR',
      contentMarkdown: 'Explain closures.',
      sampleAnswer: '',
      trapPoints: 'Confusing scope with context\n\n Forgetting loops ',
      tags: 'javascript, scope,,',
      sourceUrl: '',
      status: 'APPROVED',
    });

    expect(body.trapPoints).toEqual(['Confusing scope with context', 'Forgetting loops']);
    expect(body.tags).toEqual(['javascript', 'scope']);
    expect(body).toMatchObject({ subCategory: null, sampleAnswer: null, sourceUrl: null });
  });
});
