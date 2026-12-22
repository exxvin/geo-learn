import { describe, expect, it } from 'vitest';
import {
  buildChoices,
  createMultipleChoiceRound,
  createRound,
  getEligibleCountries,
  next,
  playAgain,
  selectQuizView,
  skip,
  submitAnswer,
} from '../src/core/quiz.js';

const choicePool = [
  { id: 'AAA', cca2: 'AA', name: 'Aland', capital: 'Alpha', region: 'North', hasShape: false, hasFlag: true },
  { id: 'BBB', cca2: 'BB', name: 'Boria', capital: 'Bravo', region: 'North', hasShape: true, hasFlag: true },
  { id: 'CCC', cca2: 'CC', name: 'Coria', capital: 'Charlie', region: 'North', hasShape: false, hasFlag: true },
  { id: 'DDD', cca2: 'DD', name: 'Doria', capital: 'Delta', region: 'South', hasShape: true, hasFlag: true },
  { id: 'EEE', cca2: 'EE', name: 'Eoria', capital: 'Echo', region: 'South', hasShape: false, hasFlag: true },
];

describe('country quiz rounds', () => {
  it('creates ten unique questions from the eligible ids', () => {
    const eligibleIds = Array.from({ length: 20 }, (_, index) => `ID${index}`);
    const round = createRound(eligibleIds, 10, () => 0.5);

    expect(round.questions).toHaveLength(10);
    expect(new Set(round.questions).size).toBe(10);
    expect(round.questions.every((id) => eligibleIds.includes(id))).toBe(true);
  });

  it('uses the available ids when fewer than the requested round size exist', () => {
    const round = createRound(['FRA', 'NOR'], 10, () => 0);

    expect(round.questions).toHaveLength(2);
    expect(round.status).toBe('question');
  });

  it('keeps supplied target order while retaining the full click answer pool', () => {
    const round = createRound(['FRA', 'NOR', 'ISL'], 10, () => 0, ['NOR', 'FRA']);
    const answered = submitAnswer(round, 'ISL');

    expect(round.questions).toEqual(['NOR', 'FRA']);
    expect(answered.status).toBe('answered');
    expect(answered.answer).toMatchObject({ clickedId: 'ISL', correctId: 'NOR', correct: false });
  });

  it('awards one point for a correct answer and records the answered state', () => {
    const round = createRound(['FRA'], 1, () => 0);
    const answered = submitAnswer(round, 'FRA');

    expect(answered.score).toBe(1);
    expect(answered.status).toBe('answered');
    expect(answered.answer).toMatchObject({ clickedId: 'FRA', correctId: 'FRA', correct: true });
  });

  it('records a wrong answer without adding a point', () => {
    const round = createRound(['FRA', 'NOR'], 1, () => 0);
    const clickedId = round.questions[0] === 'FRA' ? 'NOR' : 'FRA';
    const answered = submitAnswer(round, clickedId);

    expect(answered.score).toBe(0);
    expect(answered.answer).toMatchObject({
      clickedId,
      correctId: round.questions[0],
      correct: false,
    });
  });

  describe('multiple-choice quiz data', () => {
    it('filters capitals and flags by valid data without requiring a map shape', () => {
      const countries = [
        ...choicePool,
        { id: 'FFF', cca2: 'FF', name: 'Foria', capital: null, region: 'South', hasShape: true, hasFlag: true },
        { id: 'GGG', cca2: 'GG', name: 'Goria', capital: '   ', region: 'South', hasShape: true, hasFlag: false },
      ];

      expect(getEligibleCountries(countries, 'capital').map(({ id }) => id)).toEqual([
        'AAA',
        'BBB',
        'CCC',
        'DDD',
        'EEE',
      ]);
      expect(getEligibleCountries(countries, 'flag', (cca2) => cca2 !== 'EE').map(({ id }) => id)).toEqual([
        'AAA',
        'BBB',
        'CCC',
        'DDD',
        'FFF',
      ]);
      expect(getEligibleCountries(countries, 'click').map(({ id }) => id)).toEqual([
        'BBB',
        'DDD',
        'FFF',
        'GGG',
      ]);
    });

    it('creates ten unique multiple-choice questions and supports a shorter pool', () => {
      const countries = Array.from({ length: 14 }, (_, index) => ({
        id: `C${index}`,
        name: `Country ${index}`,
        capital: `Capital ${index}`,
        region: 'Region',
      }));
      const round = createMultipleChoiceRound(countries, 'capital', 10, () => 0.5);
      const shortRound = createMultipleChoiceRound(countries.slice(0, 3), 'capital', 10, () => 0);

      expect(round.questions).toHaveLength(10);
      expect(new Set(round.questions).size).toBe(10);
      expect(round.questions.every((id) => countries.some((country) => country.id === id))).toBe(true);
      expect(round.choicesByQuestion).toHaveLength(10);
      expect(round.choicesByQuestion.every((choices) => choices.length === 4)).toBe(true);
      expect(shortRound.questions).toHaveLength(3);
    });

    it('keeps supplied target order and draws distractors from the full eligible pool', () => {
      const round = createMultipleChoiceRound(choicePool, 'capital', 10, () => 0, ['DDD', 'AAA']);

      expect(round.questions).toEqual(['DDD', 'AAA']);
      expect(round.choicesByQuestion[0]).toHaveLength(4);
      expect(round.choicesByQuestion[0].some(({ id }) => ['BBB', 'CCC', 'EEE'].includes(id))).toBe(
        true,
      );
    });

    it('builds four choices with unique ids and text, shuffled using the injected rng', () => {
      const choices = buildChoices('AAA', choicePool, 'capital', () => 0);
      const otherShuffle = buildChoices('AAA', choicePool, 'capital', () => 0.99);

      expect(choices).toHaveLength(4);
      expect(new Set(choices.map(({ id }) => id)).size).toBe(4);
      expect(new Set(choices.map(({ text }) => text)).size).toBe(4);
      expect(choices.filter(({ id }) => id === 'AAA')).toHaveLength(1);
      expect(choices.map(({ id }) => id)).not.toEqual(otherShuffle.map(({ id }) => id));
    });

    it('prefers same-region choices and fills from other regions when needed', () => {
      const sameRegionChoices = buildChoices('AAA', choicePool, 'flag', () => 0);
      const shortRegionPool = [
        choicePool[0],
        choicePool[1],
        choicePool[3],
        choicePool[4],
      ];
      const fallbackChoices = buildChoices('AAA', shortRegionPool, 'flag', () => 0);

      expect(sameRegionChoices.filter(({ id }) => ['AAA', 'BBB', 'CCC'].includes(id))).toHaveLength(3);
      expect(fallbackChoices).toHaveLength(4);
      expect(fallbackChoices.filter(({ id }) => id === 'BBB')).toHaveLength(1);
      expect(fallbackChoices.some(({ id }) => ['DDD', 'EEE'].includes(id))).toBe(true);
    });

    it('does not include another country that shares the correct capital', () => {
      const countries = [
        { ...choicePool[0], capital: 'Shared' },
        { ...choicePool[1], capital: 'Shared' },
        ...choicePool.slice(2),
      ];
      const choices = buildChoices('AAA', countries, 'capital', () => 0);

      expect(choices).toHaveLength(4);
      expect(choices.filter(({ text }) => text === 'Shared')).toHaveLength(1);
      expect(choices.find(({ id }) => id === 'AAA')).toBeDefined();
    });
  });

  describe('multiple-choice quiz flow', () => {
    it('scores correct answers, rejects a second answer, skips, finishes, and replays the same mode', () => {
      let round = createMultipleChoiceRound(choicePool, 'flag', 2, () => 0.5);
      const firstAnswerId = round.questions[0];
      round = submitAnswer(round, firstAnswerId);
      expect(round.score).toBe(1);
      expect(submitAnswer(round, round.choicesByQuestion[0][0].id)).toBe(round);

      round = next(round);
      round = skip(round);
      expect(round.score).toBe(1);
      expect(round.answer).toMatchObject({ skipped: true, correct: false });
      round = next(round);
      expect(selectQuizView(round)).toMatchObject({ finished: true, score: 1, total: 2 });

      const replay = playAgain(round, () => 0);
      expect(replay).toMatchObject({ mode: 'flag', score: 0, status: 'question' });
      expect(replay.questions).toHaveLength(2);
    });

    it('scores a wrong choice as zero and reveals the correct country id', () => {
      const round = createMultipleChoiceRound(choicePool, 'capital', 1, () => 0.5);
      const correctId = round.questions[0];
      const wrongId = round.choicesByQuestion[0].find(({ id }) => id !== correctId).id;
      const answered = submitAnswer(round, wrongId);

      expect(answered.score).toBe(0);
      expect(answered.answer).toMatchObject({ clickedId: wrongId, correctId, correct: false });
    });
  });

  it('counts skip as a wrong answer and reveals the correct id', () => {
    const round = createRound(['FRA'], 1, () => 0);
    const answered = skip(round);

    expect(answered.score).toBe(0);
    expect(answered.answer).toMatchObject({ clickedId: null, correctId: 'FRA', correct: false, skipped: true });
  });

  it('ignores a second answer and ids outside the eligible set', () => {
    const round = createRound(['FRA', 'NOR'], 1, () => 0);
    const unchanged = submitAnswer(round, 'unsupported');
    const answered = submitAnswer(round, round.questions[0]);

    expect(unchanged).toBe(round);
    expect(submitAnswer(answered, 'NOR')).toBe(answered);
  });

  it('advances to the next question and finishes after the last answer', () => {
    let round = createRound(['FRA', 'NOR'], 2, () => 0);
    round = submitAnswer(round, round.questions[0]);
    round = next(round);

    expect(selectQuizView(round)).toMatchObject({
      questionNumber: 2,
      total: 2,
      status: 'question',
      score: 1,
    });

    round = skip(round);
    round = next(round);
    expect(selectQuizView(round)).toMatchObject({ finished: true, score: 1, questionId: null });
  });

  it('starts a new round with a reset score after finishing', () => {
    let round = createRound(['FRA'], 1, () => 0);
    round = next(submitAnswer(round, 'FRA'));
    expect(selectQuizView(round)).toMatchObject({ finished: true, score: 1 });

    const replay = createRound(['NOR'], 1, () => 0);
    expect(selectQuizView(replay)).toMatchObject({ score: 0, questionId: 'NOR', finished: false });
  });
});
