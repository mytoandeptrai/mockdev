import sitemap from '../sitemap';

vi.mock('@/lib/server/questions', () => ({
  listQuestionSitemapEntries: vi.fn(async () => [
    { id: '3f2a9c1e-0000-4000-8000-000000000000', title: 'What is a closure?', updatedAt: new Date('2026-01-02') },
  ]),
}));

describe('sitemap', () => {
  it('lists the marketing pages and every question, once per locale, with hreflang alternates', async () => {
    const entries = await sitemap();

    expect(entries.map((entry) => entry.url)).toEqual([
      'http://localhost:3000/',
      'http://localhost:3000/vi',
      'http://localhost:3000/questions',
      'http://localhost:3000/vi/questions',
      'http://localhost:3000/pricing',
      'http://localhost:3000/vi/pricing',
      'http://localhost:3000/privacy',
      'http://localhost:3000/vi/privacy',
      'http://localhost:3000/terms',
      'http://localhost:3000/vi/terms',
      'http://localhost:3000/refund-policy',
      'http://localhost:3000/vi/refund-policy',
      'http://localhost:3000/content-sources',
      'http://localhost:3000/vi/content-sources',
      'http://localhost:3000/about',
      'http://localhost:3000/vi/about',
      'http://localhost:3000/questions/what-is-a-closure-3f2a9c1e',
      'http://localhost:3000/vi/questions/what-is-a-closure-3f2a9c1e',
    ]);
    expect(entries[2].alternates?.languages).toMatchObject({ vi: 'http://localhost:3000/vi/questions' });
    expect(entries[16].lastModified).toEqual(new Date('2026-01-02'));
  });

  it('never lists pages behind the session guard', async () => {
    const urls = (await sitemap()).map((entry) => entry.url).join(' ');

    for (const route of ['/login', '/dashboard', '/billing', '/question-bank', '/admin']) {
      expect(urls).not.toContain(route);
    }
  });
});
