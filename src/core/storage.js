export const STORAGE_KEY = 'geolearn:v1';

const INITIAL_STATE = () => ({ version: 1, cards: {}, highScores: {} });

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function isValidCard(key, card) {
  const separator = key.indexOf(':');
  return (
    separator > 0 &&
    separator < key.length - 1 &&
    isObject(card) &&
    Number.isInteger(card.box) &&
    card.box >= 1 &&
    card.box <= 5 &&
    Number.isInteger(card.seen) &&
    card.seen >= 0 &&
    Number.isInteger(card.correct) &&
    card.correct >= 0 &&
    card.correct <= card.seen &&
    isValidDate(card.due) &&
    isValidDate(card.last)
  );
}

const QUIZ_TYPES = new Set(['click', 'capital', 'flag']);

function isValidHighScore(highScore) {
  return (
    isObject(highScore) &&
    Number.isInteger(highScore.score) &&
    highScore.score >= 0 &&
    highScore.score <= 10 &&
    isValidDate(highScore.date)
  );
}

function getCorruptBackups(storage) {
  const backups = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(`${STORAGE_KEY}:corrupt-`)) backups.push(key);
  }
  return backups.sort((left, right) => {
    const leftTime = left.slice(`${STORAGE_KEY}:corrupt-`.length);
    const rightTime = right.slice(`${STORAGE_KEY}:corrupt-`.length);
    return rightTime.localeCompare(leftTime);
  });
}

function unavailableStore(warning) {
  let state = INITIAL_STATE();
  return {
    get state() {
      return state;
    },
    get warning() {
      return warning;
    },
    save(nextState) {
      state = nextState;
      return false;
    },
  };
}

export function createProgressStore(storage, timestamp = () => Date.now()) {
  if (
    !storage ||
    typeof storage.getItem !== 'function' ||
    typeof storage.setItem !== 'function' ||
    typeof storage.removeItem !== 'function' ||
    typeof storage.key !== 'function'
  ) {
    return unavailableStore('Progress will not be saved because browser storage is unavailable.');
  }

  let state = INITIAL_STATE();
  let warning = '';
  let writable = true;

  const disableStorage = (message) => {
    writable = false;
    warning = message;
  };

  const save = (nextState) => {
    state = nextState;
    if (!writable) return false;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      disableStorage('Progress will not be saved because browser storage could not be written.');
      return false;
    }
  };

  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    disableStorage('Progress will not be saved because browser storage is unavailable.');
    return { get state() { return state; }, get warning() { return warning; }, save };
  }

  if (raw === null) return { get state() { return state; }, get warning() { return warning; }, save };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }

  if (
    isObject(parsed) &&
    typeof parsed.version === 'number' &&
    parsed.version > 1
  ) {
    disableStorage(
      'This progress file is from a newer version; it is read-only and progress will not be saved.',
    );
    return { get state() { return state; }, get warning() { return warning; }, save };
  }

  const hasValidTopLevel =
    isObject(parsed) &&
    parsed.version === 1 &&
    isObject(parsed.cards) &&
    isObject(parsed.highScores);

  if (!hasValidTopLevel) {
    const backupKey = `${STORAGE_KEY}:corrupt-${timestamp()}`;
    try {
      storage.setItem(backupKey, raw);
      const backups = getCorruptBackups(storage);
      for (const oldBackup of backups.slice(2)) storage.removeItem(oldBackup);
    } catch {
      disableStorage(
        'Corrupt progress could not be backed up safely; the original was left untouched and progress will not be saved.',
      );
      return { get state() { return state; }, get warning() { return warning; }, save };
    }

    warning = 'Corrupt progress was backed up; a fresh progress file was started.';
    save(state);
    if (!writable) {
      warning = 'Corrupt progress was backed up, but fresh progress could not be saved.';
    }
    return { get state() { return state; }, get warning() { return warning; }, save };
  }

  const validCards = {};
  let droppedCount = 0;
  for (const [key, card] of Object.entries(parsed.cards)) {
    if (isValidCard(key, card)) validCards[key] = card;
    else droppedCount += 1;
  }
  const validHighScores = { ...parsed.highScores };
  for (const [type, highScore] of Object.entries(parsed.highScores)) {
    if (QUIZ_TYPES.has(type) && !isValidHighScore(highScore)) {
      delete validHighScores[type];
      droppedCount += 1;
    }
  }
  state = { version: 1, cards: validCards, highScores: validHighScores };
  if (droppedCount) {
    warning = `${droppedCount} invalid saved entr${droppedCount === 1 ? 'y' : 'ies'} dropped.`;
  }
  return { get state() { return state; }, get warning() { return warning; }, save };
}
