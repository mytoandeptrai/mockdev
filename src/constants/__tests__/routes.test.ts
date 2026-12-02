import { buildRoute, MARKETING_ROUTES, PUBLIC_ROUTES, ROUTES } from '../routes';

describe('buildRoute', () => {
  it('replaces :param placeholders and encodes values', () => {
    expect(buildRoute(ROUTES.INTERVIEW_SESSION, { sessionId: 'a b' })).toBe('/interview/a%20b');
    expect(buildRoute('/users/:id/posts/:postId', { id: 1, postId: 2 })).toBe('/users/1/posts/2');
  });

  it('returns the route untouched without params', () => {
    expect(buildRoute(ROUTES.QUESTIONS)).toBe('/questions');
  });

  it('keeps the auth pages public', () => {
    expect(PUBLIC_ROUTES).toEqual([ROUTES.LOGIN, ROUTES.REGISTER]);
  });

  it('sends signed-in users from a marketing page to its in-app counterpart', () => {
    expect(MARKETING_ROUTES).toEqual({ '/': '/dashboard', '/pricing': '/billing', '/questions': '/question-bank' });
  });
});
