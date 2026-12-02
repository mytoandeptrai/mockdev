import { parseQuestionSlug, questionSlug, slugify } from '../question-slug';

describe('question slug', () => {
  it('builds a readable slug that ends with the id prefix', () => {
    expect(questionSlug({ id: '3f2a9c1e-0000-4000-8000-000000000000', title: 'What is a closure, & why?' })).toBe(
      'what-is-a-closure-why-3f2a9c1e'
    );
  });

  it('folds accents and caps the length without a trailing dash', () => {
    expect(slugify('Đệ quy là gì?')).toBe('de-quy-la-gi');
    expect(slugify(`${'a'.repeat(79)} b`)).toBe('a'.repeat(79));
  });

  it('still identifies a question whose title has no latin characters', () => {
    expect(questionSlug({ id: '3f2a9c1e-0000-4000-8000-000000000000', title: '???' })).toBe('3f2a9c1e');
    expect(parseQuestionSlug('3f2a9c1e')).toBe('3f2a9c1e');
  });

  it('reads the id prefix back and rejects other segments', () => {
    expect(parseQuestionSlug('what-is-a-closure-3f2a9c1e')).toBe('3f2a9c1e');
    expect(parseQuestionSlug('what-is-a-closure')).toBeNull();
    expect(parseQuestionSlug('closure-3F2A9C1E')).toBeNull();
  });
});
