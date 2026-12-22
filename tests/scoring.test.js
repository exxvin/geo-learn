import { describe, expect, it } from 'vitest';
import { recordHighScore } from '../src/core/scoring.js';

function finishedRound(score, questionCount = 10, status = 'finished') {
  return { score, questions: Array.from({ length: questionCount }, (_, index) => index), status };
}

describe('high scores', () => {
  it('stores the first qualifying score, including zero', () => {
    const result = recordHighScore({}, 'click', finishedRound(0), '2026-12-22');

    expect(result).toEqual({
      highScores: { click: { score: 0, date: '2026-12-22' } },
      newBest: true,
    });
  });

  it('replaces a best only with a higher score', () => {
    const original = { capital: { score: 4, date: '2026-12-20' } };
    const improved = recordHighScore(original, 'capital', finishedRound(6), '2026-12-22');

    expect(improved).toEqual({
      highScores: { capital: { score: 6, date: '2026-12-22' } },
      newBest: true,
    });
    expect(recordHighScore(original, 'capital', finishedRound(4), '2026-12-22')).toEqual({
      highScores: original,
      newBest: false,
    });
    expect(recordHighScore(original, 'capital', finishedRound(2), '2026-12-22')).toEqual({
      highScores: original,
      newBest: false,
    });
  });

  it('ignores short or unfinished rounds', () => {
    const original = { flag: { score: 3, date: '2026-12-20' } };

    expect(recordHighScore(original, 'flag', finishedRound(10, 9), '2026-12-22')).toEqual({
      highScores: original,
      newBest: false,
    });
    expect(recordHighScore(original, 'flag', finishedRound(10, 10, 'question'), '2026-12-22')).toEqual({
      highScores: original,
      newBest: false,
    });
  });

  it('keeps each quiz type independent', () => {
    const original = { click: { score: 8, date: '2026-12-20' } };
    const result = recordHighScore(original, 'flag', finishedRound(3), '2026-12-22');

    expect(result.highScores).toEqual({
      click: { score: 8, date: '2026-12-20' },
      flag: { score: 3, date: '2026-12-22' },
    });
  });
});
