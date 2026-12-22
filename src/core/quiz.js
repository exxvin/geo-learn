const QUIZ_MODES = new Set(['click', 'capital', 'flag']);

function shuffle(items, rng) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function getDisplayText(country, mode) {
  return mode === 'capital' ? country.capital : country.name;
}

function assertQuizMode(mode) {
  if (!QUIZ_MODES.has(mode)) throw new TypeError(`Unsupported quiz mode: ${mode}`);
}

export function getEligibleCountries(countries, mode, hasFlagAsset = () => true) {
  assertQuizMode(mode);

  if (mode === 'click') return countries.filter((country) => country.hasShape);
  if (mode === 'capital') {
    return countries.filter(
      (country) => typeof country.capital === 'string' && country.capital.trim().length > 0,
    );
  }
  return countries.filter(
    (country) => country.hasFlag === true && hasFlagAsset(country.cca2),
  );
}

export function buildChoices(correctId, pool, mode, rng = Math.random) {
  if (mode !== 'capital' && mode !== 'flag') {
    throw new TypeError(`Choices are not supported for quiz mode: ${mode}`);
  }

  const correctCountry = pool.find((country) => country.id === correctId);
  if (!correctCountry) return [];

  const correctText = getDisplayText(correctCountry, mode);
  if (typeof correctText !== 'string' || !correctText.trim()) return [];

  const otherCountries = pool.filter((country) => country.id !== correctId);
  const sameRegion = otherCountries.filter((country) => country.region === correctCountry.region);
  const otherRegions = otherCountries.filter((country) => country.region !== correctCountry.region);
  const usedTexts = new Set([correctText]);
  const choices = [{ id: correctCountry.id, text: correctText }];

  for (const country of [...shuffle(sameRegion, rng), ...shuffle(otherRegions, rng)]) {
    const text = getDisplayText(country, mode);
    if (typeof text !== 'string' || !text.trim() || usedTexts.has(text)) continue;
    usedTexts.add(text);
    choices.push({ id: country.id, text });
    if (choices.length === 4) break;
  }

  return shuffle(choices, rng);
}

export function createRound(eligibleIds, size = 10, rng = Math.random, targetIds = null) {
  const roundSize = Number.isInteger(size) ? Math.max(0, size) : 0;
  const uniqueEligibleIds = [...new Set(eligibleIds)];
  const questions = (targetIds
    ? [...new Set(targetIds)].filter((id) => uniqueEligibleIds.includes(id))
    : shuffle(uniqueEligibleIds, rng)
  ).slice(0, roundSize);
  return {
    questions,
    eligibleIds: uniqueEligibleIds,
    roundSize,
    index: 0,
    score: 0,
    status: questions.length ? 'question' : 'finished',
    answer: null,
  };
}

export function createMultipleChoiceRound(pool, mode, size = 10, rng = Math.random, targetIds = null) {
  if (mode !== 'capital' && mode !== 'flag') {
    throw new TypeError(`Multiple-choice mode required; received: ${mode}`);
  }

  const round = createRound(pool.map((country) => country.id), size, rng, targetIds);
  return {
    ...round,
    mode,
    pool,
    choicesByQuestion: round.questions.map((id) => buildChoices(id, pool, mode, rng)),
  };
}

function answerQuestion(state, clickedId, skipped = false) {
  if (state.status !== 'question') return state;
  if (
    !skipped &&
    !(state.mode && state.mode !== 'click'
      ? state.choicesByQuestion[state.index].some((choice) => choice.id === clickedId)
      : state.eligibleIds.includes(clickedId))
  ) {
    return state;
  }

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

export function playAgain(state, rng = Math.random) {
  if (state.mode === 'capital' || state.mode === 'flag') {
    return createMultipleChoiceRound(state.pool, state.mode, state.roundSize, rng);
  }
  return createRound(state.eligibleIds, state.roundSize, rng);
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
    mode: state.mode || 'click',
    choices: finished ? [] : state.choicesByQuestion?.[state.index] || [],
    finished,
  };
}
