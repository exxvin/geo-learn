import { describe, expect, it } from 'vitest';
import {
  createRound,
  next,
  selectQuizView,
  skip,
  submitAnswer,
} from '../src/core/quiz.js';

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
