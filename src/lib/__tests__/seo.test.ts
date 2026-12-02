import {
  breadcrumbJsonLd,
  getAbsoluteUrl,
  getLanguageAlternates,
  getLocalizedPath,
  faqJsonLd,
  getRobots,
  toPlainText,
  webSiteJsonLd,
} from '../seo';

describe('seo helpers', () => {
  it('prefixes only non-default locales', () => {
    expect(getLocalizedPath('en', '/login')).toBe('/login');
    expect(getLocalizedPath('vi', '/login')).toBe('/vi/login');
    expect(getLocalizedPath('en')).toBe('/');
    expect(getLocalizedPath('vi')).toBe('/vi');
  });

  it('builds absolute URLs from the app origin', () => {
    expect(getAbsoluteUrl('vi', '/login')).toBe('http://localhost:3000/vi/login');
  });

  it('lists every locale plus x-default as hreflang alternates', () => {
    expect(getLanguageAlternates('/login')).toEqual({
      en: 'http://localhost:3000/login',
      vi: 'http://localhost:3000/vi/login',
      'x-default': 'http://localhost:3000/login',
    });
  });

  it('never indexes outside production or when asked', () => {
    expect(getRobots()).toMatchObject({ index: false, follow: false });
    expect(getRobots(true)).toMatchObject({ index: false, follow: false });
  });

  it('builds schema.org payloads', () => {
    expect(webSiteJsonLd({ locale: 'vi', name: 'StaffMock', description: 'd' })).toMatchObject({
      '@type': 'WebSite',
      url: 'http://localhost:3000/vi',
      inLanguage: 'vi',
    });
    expect(breadcrumbJsonLd([{ name: 'Home', url: 'http://x' }]).itemListElement[0]).toMatchObject({ position: 1 });
    expect(faqJsonLd([{ question: 'q', answer: 'a' }]).mainEntity[0]).toMatchObject({
      name: 'q',
      acceptedAnswer: { text: 'a' },
    });
  });

  it('points the site search action at the public question bank', () => {
    expect(webSiteJsonLd({ locale: 'vi', name: 'n', description: 'd' }).potentialAction.target.urlTemplate).toBe(
      'http://localhost:3000/vi/questions?q={search_term_string}'
    );
  });

  it('turns markdown into a short plain-text description', () => {
    expect(toPlainText('## What is a **closure**?\n\nSee [MDN](https://mdn.dev) and `fn`.\n```js\nlet a;\n```')).toBe(
      'What is a closure? See MDN and fn.'
    );

    const long = toPlainText('word '.repeat(100), 50);

    expect(long.length).toBeLessThanOrEqual(50);
    expect(long.endsWith('word…')).toBe(true);
  });
});
