import { describe, expect, it } from 'vitest';

import { buildInterviewerPrompt, filterGroundedEvidence, getPhase, getScript } from '../interview-script';

describe('interview script', () => {
  it('follows intro, three deep-dive turns, system design, then wrap-up in quick mode', () => {
    const script = getScript('QUICK_15', false);

    expect([1, 2, 3, 4, 5, 6, 7].map((turn) => getPhase(script, turn))).toEqual([
      'INTRO',
      'DEEP_DIVE',
      'DEEP_DIVE',
      'DEEP_DIVE',
      'SYSTEM_DESIGN',
      'WRAP_UP',
      'WRAP_UP',
    ]);
  });

  it('keeps the same opening in the 45-minute mode and adds behavioral questions', () => {
    const script = getScript('FULL_45', false);

    expect(script.slice(0, 5)).toEqual(getScript('QUICK_15', false).slice(0, 5));
    expect(script).toContain('BEHAVIORAL');
    expect(script.at(-1)).toBe('WRAP_UP');
  });

  it('asks the chosen question first in a practice session', () => {
    expect(getScript('QUICK_15', true)[0]).toBe('QUESTION');
  });

  it('wraps up as soon as time is up, whatever the turn', () => {
    expect(getPhase(getScript('FULL_45', false), 2, true)).toBe('WRAP_UP');
  });

  it('builds a prompt with the persona, the language and the CV', () => {
    const prompt = buildInterviewerPrompt({
      phase: 'DEEP_DIVE',
      turn: 2,
      totalTurns: 6,
      durationMinutes: 15,
      targetRole: 'Backend Engineer',
      targetLevel: 'SENIOR',
      language: 'Vietnamese',
      resumeContext: '{"projects":[{"name":"Ledger"}]}',
    });

    expect(prompt).toContain('Staff Engineer / Tech Lead');
    expect(prompt).toContain('SENIOR Backend Engineer');
    expect(prompt).toContain('Always answer in Vietnamese');
    expect(prompt).toContain('Ledger');
    expect(prompt).toContain('trade-offs');
  });

  it('keeps only evidence that quotes the candidate verbatim', () => {
    const answers = ['We used Kafka because ordering per account mattered, and I owned the consumer.'];
    const evidence = [
      { quote: 'ordering per account mattered', id: 1 },
      { quote: 'Ordering per account mattered,', id: 2 },
      { quote: 'we chose RabbitMQ for simplicity', id: 3 },
      { quote: 'Kafka', id: 4 },
    ];

    expect(filterGroundedEvidence(evidence, answers).map(({ id }) => id)).toEqual([1, 2]);
  });

  it('rejects quotes stitched across answers or cut inside a word', () => {
    const answers = ['I owned the consumer', 'group rebalancing was painful'];
    const evidence = [
      { quote: 'the consumer group rebalancing', id: 1 },
      { quote: 'owned the consum', id: 2 },
      { quote: 'rebalancing was painful', id: 3 },
    ];

    expect(filterGroundedEvidence(evidence, answers).map(({ id }) => id)).toEqual([3]);
  });
});
