const SHORT_ID_LENGTH = 8;
const MAX_TITLE_LENGTH = 80;

/** `What is a closure?` -> `what-is-a-closure`. Accents are folded so Vietnamese titles stay readable. */
export const slugify = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_TITLE_LENGTH)
    .replace(/-+$/, '');

/** URL segment of a public question page: readable title plus the start of its id, which is what identifies it. */
export const questionSlug = ({ id, title }: { id: string; title: string }): string =>
  [slugify(title), id.slice(0, SHORT_ID_LENGTH)].filter(Boolean).join('-');

/** The id prefix at the end of a question slug, or `null` when the segment is not a question slug. */
export const parseQuestionSlug = (slug: string): string | null =>
  slug.match(new RegExp(`(?:^|-)([0-9a-f]{${SHORT_ID_LENGTH}})$`))?.[1] ?? null;
