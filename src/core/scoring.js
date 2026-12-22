const QUIZ_TYPES = new Set(['click', 'capital', 'flag']);

function isValidDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(0);
  parsed.setFullYear(year, month - 1, day);
  parsed.setHours(0, 0, 0, 0);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

export function recordHighScore(highScores, type, round, today) {
  if (!QUIZ_TYPES.has(type)) throw new TypeError(`Unsupported quiz type: ${type}`);
  if (!isValidDate(today)) throw new TypeError(`Invalid local calendar date: ${today}`);
  if (
    !round ||
    round.status !== 'finished' ||
    !Array.isArray(round.questions) ||
    round.questions.length !== 10 ||
    !Number.isInteger(round.score) ||
    round.score < 0 ||
    round.score > 10
  ) {
    return { highScores, newBest: false };
  }

  const previousBest = highScores[type];
  if (
    isObject(previousBest) &&
    Number.isInteger(previousBest.score) &&
    previousBest.score >= 0 &&
    previousBest.score <= 10 &&
    isValidDate(previousBest.date) &&
    round.score <= previousBest.score
  ) {
    return { highScores, newBest: false };
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  return {
    highScores: { ...highScores, [type]: { score: round.score, date: today } },
    newBest: true,
  };
}
