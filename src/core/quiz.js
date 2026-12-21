export function createRound(eligibleIds, size = 10, rng = Math.random) {
  const questions = [...new Set(eligibleIds)];
  const roundSize = Number.isInteger(size) ? Math.max(0, size) : 0;

  for (let index = questions.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [questions[index], questions[swapIndex]] = [questions[swapIndex], questions[index]];
  }

  const round = questions.slice(0, roundSize);
  return {
    questions: round,
    eligibleIds: [...new Set(eligibleIds)],
    index: 0,
    score: 0,
    status: round.length ? 'question' : 'finished',
    answer: null,
  };
}

function answerQuestion(state, clickedId, skipped = false) {
  if (state.status !== 'question') return state;
  if (!skipped && !state.eligibleIds.includes(clickedId)) return state;

  const correctId = state.questions[state.index];
  const correct = !skipped && clickedId === correctId;

  return {
    ...state,
    status: 'answered',
    score: state.score + Number(correct),
    answer: {
      clickedId: skipped ? null : clickedId,
      correctId,
      correct,
      skipped,
    },
  };
}

export function submitAnswer(state, clickedId) {
  return answerQuestion(state, clickedId);
}

export function skip(state) {
  return answerQuestion(state, null, true);
}

export function next(state) {
  if (state.status !== 'answered') return state;
  if (state.index === state.questions.length - 1) {
    return { ...state, status: 'finished' };
  }

  return {
    ...state,
    index: state.index + 1,
    status: 'question',
    answer: null,
  };
}

export function selectQuizView(state) {
  const finished = state.status === 'finished';

  return {
    questionId: finished ? null : state.questions[state.index] ?? null,
    questionNumber: finished ? 0 : state.index + 1,
    total: state.questions.length,
    score: state.score,
    status: state.status,
    answer: state.answer,
    finished,
  };
}
