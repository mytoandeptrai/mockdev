import { publicQuestionQuerySchema, questionListPath } from '../question-filters';

describe('public question filters', () => {
  it('drops invalid params instead of failing', () => {
    expect(
      publicQuestionQuerySchema.parse({ category: 'NOPE', difficulty: ['MID', 'SENIOR'], page: '-3', q: '' })
    ).toEqual({
      difficulty: 'MID',
      page: 1,
    });
  });

  it('builds one canonical URL per filter combination', () => {
    expect(questionListPath({})).toBe('/questions');
    expect(questionListPath({ page: 1, category: 'FRONTEND' })).toBe('/questions?category=FRONTEND');
    expect(questionListPath({ page: 3, difficulty: 'SENIOR', category: 'BACKEND' })).toBe(
      '/questions?category=BACKEND&difficulty=SENIOR&page=3'
    );
  });
});
