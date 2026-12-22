const BOX_GAPS = [1, 2, 4, 8, 16];
const QUIZ_TYPES = new Set(['click', 'capital', 'flag']);
const MAX_ROUND_SIZE = 10;

function assertQuizType(type) {
  if (!QUIZ_TYPES.has(type)) throw new TypeError(`Unsupported quiz type: ${type}`);
}

function parseDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new TypeError(`Expected a local calendar date, received: ${date}`);
  }

  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(0);
  parsed.setFullYear(year, month - 1, day);
  parsed.setHours(0, 0, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new TypeError(`Invalid calendar date: ${date}`);
  }
  return parsed;
}

function formatDate(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(today, days) {
  const date = parseDate(today);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

function cardKey(type, countryId) {
  return `${type}:${countryId}`;
}

function shuffle(items, rng) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function recordAnswer(cards, type, countryId, correct, today) {
  assertQuizType(type);
  if (typeof countryId !== 'string' || !countryId) {
    throw new TypeError('A country id is required to record an answer.');
  }
  parseDate(today);

  const key = cardKey(type, countryId);
  const previous = cards[key];
  const box = correct ? Math.min((previous?.box ?? 1) + 1, 5) : 1;
  const card = {
    box,
    due: addDays(today, BOX_GAPS[box - 1]),
    seen: (previous?.seen ?? 0) + 1,
    correct: (previous?.correct ?? 0) + Number(correct),
    last: today,
  };
  return { ...cards, [key]: card };
}

export function getCardCounts(type, eligibleCountries, cards, today) {
  assertQuizType(type);
  parseDate(today);
  let newCount = 0;
  let dueCount = 0;

  for (const country of eligibleCountries) {
    const card = cards[cardKey(type, country.id)];
    if (!card) newCount += 1;
    else if (card.due <= today) dueCount += 1;
  }

  return { newCount, dueCount };
}

export function getBoxCounts(type, eligibleCountries, cards) {
  assertQuizType(type);
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (const country of eligibleCountries) {
    const card = cards[cardKey(type, country.id)];
    if (card && Number.isInteger(card.box) && card.box >= 1 && card.box <= 5) {
      counts[card.box] += 1;
    }
  }

  return counts;
}

export function selectTargets(type, mode, eligibleCountries, cards, today, rng = Math.random) {
  assertQuizType(type);
  parseDate(today);
  const eligible = eligibleCountries.filter((country) => {
    const card = cards[cardKey(type, country.id)];
    return mode === 'learn' ? !card : card && card.due <= today;
  });

  if (mode === 'learn') {
    return shuffle(eligible, rng)
      .slice(0, MAX_ROUND_SIZE)
      .map((country) => country.id);
  }
  if (mode === 'review') {
    return eligible
      .sort((left, right) => {
        const leftDue = cards[cardKey(type, left.id)].due;
        const rightDue = cards[cardKey(type, right.id)].due;
        if (leftDue !== rightDue) return leftDue < rightDue ? -1 : 1;
        return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
      })
      .slice(0, MAX_ROUND_SIZE)
      .map((country) => country.id);
  }
  throw new TypeError(`Unsupported study mode: ${mode}`);
}
