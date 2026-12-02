/** Escape the LIKE wildcards of a user-typed term so Prisma's `contains` matches it literally. */
export const escapeLike = (term: string) => term.replace(/[\\%_]/g, '\\$&');
