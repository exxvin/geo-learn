import { describe, expect, it } from 'vitest';
import { getBoxCounts, getCardCounts, recordAnswer, selectTargets } from '../src/core/leitner.js';

const countries = Array.from({ length: 12 }, (_, index) => ({ id: `C${index}` }));

describe('Leitner cards', () => {
  it('schedules the first correct and wrong answers with their new box gaps', () => {
    const correct = recordAnswer({}, 'capital', 'AAA', true, '2024-01-01');
    const wrong = recordAnswer({}, 'capital', 'BBB', false, '2024-01-01');

    expect(correct['capital:AAA']).toEqual({
      box: 2,
      due: '2024-01-03',
      seen: 1,
      correct: 1,
      last: '2024-01-01',
    });
    expect(wrong['capital:BBB']).toEqual({
      box: 1,
      due: '2024-01-02',
      seen: 1,
      correct: 0,
      last: '2024-01-01',
    });
  });

  it('promotes correct answers, resets wrong answers, and caps at box five', () => {
    const cards = {
      'flag:AAA': { box: 2, due: '2024-01-01', seen: 3, correct: 2, last: '2023-12-30' },
      'flag:BBB': { box: 4, due: '2024-01-01', seen: 4, correct: 4, last: '2023-12-30' },
      'flag:CCC': { box: 5, due: '2024-01-01', seen: 5, correct: 5, last: '2023-12-30' },
    };
    const promoted = recordAnswer(cards, 'flag', 'AAA', true, '2024-01-01');
    const reset = recordAnswer(promoted, 'flag', 'BBB', false, '2024-01-01');
    const capped = recordAnswer(reset, 'flag', 'CCC', true, '2024-01-01');

    expect(promoted['flag:AAA']).toMatchObject({ box: 3, due: '2024-01-05', seen: 4, correct: 3 });
    expect(reset['flag:BBB']).toMatchObject({ box: 1, due: '2024-01-02', seen: 5, correct: 4 });
    expect(capped['flag:CCC']).toMatchObject({ box: 5, due: '2024-01-17', seen: 6, correct: 6 });
  });

  it('selects due cards by oldest date then id, and never pads Review with new cards', () => {
    const reviewCountries = ['AAA', 'BBB', 'CCC', 'DDD'].map((id) => ({ id }));
    const cards = {
      'click:CCC': { box: 1, due: '2024-01-01', seen: 1, correct: 0, last: '2023-12-31' },
      'click:AAA': { box: 1, due: '2024-01-01', seen: 1, correct: 0, last: '2023-12-31' },
      'click:BBB': { box: 1, due: '2024-01-02', seen: 1, correct: 0, last: '2024-01-01' },
      'capital:DDD': { box: 1, due: '2024-01-01', seen: 1, correct: 0, last: '2023-12-31' },
    };

    expect(selectTargets('click', 'review', reviewCountries, cards, '2024-01-02')).toEqual([
      'AAA',
      'CCC',
      'BBB',
    ]);
  });

  it('selects up to ten random unseen cards and counts only eligible cards of that type', () => {
    const cards = {
      'capital:C0': { box: 1, due: '2024-01-01', seen: 1, correct: 0, last: '2023-12-31' },
      'flag:C1': { box: 1, due: '2024-01-01', seen: 1, correct: 0, last: '2023-12-31' },
      'capital:INELIGIBLE': { box: 1, due: '2024-01-01', seen: 1, correct: 0, last: '2023-12-31' },
    };
    const targets = selectTargets('capital', 'learn', countries, cards, '2024-01-01', () => 0);
    const counts = getCardCounts('capital', countries.slice(0, 2), cards, '2024-01-01');

    expect(targets).toHaveLength(10);
    expect(targets).not.toContain('C0');
    expect(counts).toEqual({ newCount: 1, dueCount: 1 });
    expect(cards['capital:INELIGIBLE']).toBeDefined();
  });

  it('keeps type histories separate and handles month, leap-year, and year rollover', () => {
    const cards = recordAnswer({}, 'capital', 'AAA', true, '2024-02-28');
    const flagged = recordAnswer(cards, 'flag', 'AAA', false, '2023-12-31');

    expect(cards['capital:AAA'].due).toBe('2024-03-01');
    expect(flagged['flag:AAA'].due).toBe('2024-01-01');
    expect(flagged['capital:AAA']).toEqual(cards['capital:AAA']);
    expect(recordAnswer({}, 'click', 'AAA', false, '2024-02-28')['click:AAA'].due).toBe(
      '2024-02-29',
    );
  });

  it('counts only eligible cards in boxes of the requested type', () => {
    const eligible = [{ id: 'AAA' }, { id: 'BBB' }, { id: 'CCC' }];
    const cards = {
      'click:AAA': { box: 2 },
      'click:BBB': { box: 1 },
      'click:OUTSIDE': { box: 3 },
      'flag:CCC': { box: 5 },
    };

    expect(getBoxCounts('click', eligible, cards)).toEqual({
      1: 1,
      2: 1,
      3: 0,
      4: 0,
      5: 0,
    });
  });
});
