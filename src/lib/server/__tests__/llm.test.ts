import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { extractJson } from '../llm';

describe('extractJson', () => {
  it('unwraps a fenced completion', () => {
    expect(extractJson('```json\n{"a": 1}\n```')).toEqual({ a: 1 });
  });

  it('ignores prose around the JSON', () => {
    expect(extractJson('Here you go: [1, 2] Done.')).toEqual([1, 2]);
  });

  it('reads a fenced payload next to bracketed prose', () => {
    expect(extractJson('Result [draft]:\n```json\n{"a": 1}\n```\n(see [docs])')).toEqual({ a: 1 });
  });

  it('keeps code fences that are part of a string value', () => {
    const value = { questions: [{ sampleAnswer: 'Use:\n```ts\nconst a = 1;\n```\nDone' }] };

    expect(extractJson(JSON.stringify(value))).toEqual(value);
  });
});
