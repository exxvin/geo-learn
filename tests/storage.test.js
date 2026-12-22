import { describe, expect, it } from 'vitest';
import { createProgressStore, STORAGE_KEY } from '../src/core/storage.js';

class FakeStorage {
  values = new Map();
  writes = [];
  failWrite = null;
  failRead = false;

  get length() {
    return this.values.size;
  }

  key(index) {
    return [...this.values.keys()][index] ?? null;
  }

  getItem(key) {
    if (this.failRead) throw new Error('read failed');
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.writes.push(key);
    if (this.failWrite?.(key)) throw new Error('write failed');
    this.values.set(key, String(value));
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

const validCard = {
  box: 2,
  due: '2024-01-03',
  seen: 1,
  correct: 1,
  last: '2024-01-01',
};

describe('progress storage', () => {
  it('starts with fresh state when no data exists', () => {
    const store = createProgressStore(new FakeStorage());

    expect(store.state).toEqual({ version: 1, cards: {}, highScores: {} });
    expect(store.warning).toBe('');
  });

  it('keeps valid unknown cards and high scores while dropping invalid entries', () => {
    const storage = new FakeStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        cards: {
          'mystery:UNKNOWN': validCard,
          'click:BAD': { ...validCard, box: 6 },
          invalid: validCard,
        },
        highScores: {
          click: { score: 9, date: '2024-01-01' },
          capital: { score: 11, date: '2024-01-01' },
          flag: { score: 3, date: '2024-02-30' },
          legacy: { score: 10 },
        },
      }),
    );
    const store = createProgressStore(storage);

    expect(store.state.cards).toEqual({ 'mystery:UNKNOWN': validCard });
    expect(store.state.highScores).toEqual({
      click: { score: 9, date: '2024-01-01' },
      legacy: { score: 10 },
    });
    expect(store.warning).toContain('4 invalid saved entries dropped');

    store.save({ ...store.state, cards: { ...store.state.cards, 'flag:FRA': validCard } });
    expect(JSON.parse(storage.values.get(STORAGE_KEY)).highScores).toEqual({
      click: { score: 9, date: '2024-01-01' },
      legacy: { score: 10 },
    });
  });

  it('backs up corrupt data before saving fresh state and keeps only two newest backups', () => {
    const storage = new FakeStorage();
    storage.values.set(STORAGE_KEY, '{bad json');
    storage.values.set(`${STORAGE_KEY}:corrupt-100`, 'oldest');
    storage.values.set(`${STORAGE_KEY}:corrupt-200`, 'middle');
    storage.values.set(`${STORAGE_KEY}:corrupt-300`, 'newest');
    const store = createProgressStore(storage, () => 400);

    expect(storage.writes.slice(0, 2)).toEqual([
      `${STORAGE_KEY}:corrupt-400`,
      STORAGE_KEY,
    ]);
    expect(storage.values.get(`${STORAGE_KEY}:corrupt-400`)).toBe('{bad json');
    expect(storage.values.has(`${STORAGE_KEY}:corrupt-100`)).toBe(false);
    expect(storage.values.has(`${STORAGE_KEY}:corrupt-200`)).toBe(false);
    expect(storage.values.has(`${STORAGE_KEY}:corrupt-300`)).toBe(true);
    expect(JSON.parse(storage.values.get(STORAGE_KEY))).toEqual(store.state);
    expect(store.warning).toContain('backed up');
  });

  it('leaves the original untouched and switches to memory mode if backup fails', () => {
    const storage = new FakeStorage();
    storage.values.set(STORAGE_KEY, '{broken');
    storage.failWrite = (key) => key.startsWith(`${STORAGE_KEY}:corrupt-`);
    const store = createProgressStore(storage, () => 500);

    expect(storage.values.get(STORAGE_KEY)).toBe('{broken');
    expect(storage.values.has(`${STORAGE_KEY}:corrupt-500`)).toBe(false);
    expect(store.warning).toContain('could not be backed up');
    expect(store.save({ version: 1, cards: {}, highScores: {} })).toBe(false);
  });

  it('does not write data from a newer version', () => {
    const storage = new FakeStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({ version: 2, cards: {}, highScores: { preserved: true } }),
    );
    const store = createProgressStore(storage);

    expect(store.warning).toContain('newer version');
    expect(store.save({ version: 1, cards: {}, highScores: {} })).toBe(false);
    expect(storage.writes).toEqual([]);
  });

  it('continues in memory with warnings when storage is unavailable or full', () => {
    const unavailable = createProgressStore(null);
    expect(unavailable.warning).toContain('not be saved');
    expect(unavailable.save({ version: 1, cards: { 'click:AAA': validCard }, highScores: {} })).toBe(
      false,
    );
    expect(unavailable.state.cards['click:AAA']).toEqual(validCard);

    const fullStorage = new FakeStorage();
    fullStorage.failWrite = (key) => key === STORAGE_KEY;
    const full = createProgressStore(fullStorage);
    expect(full.save({ version: 1, cards: { 'click:BBB': validCard }, highScores: {} })).toBe(
      false,
    );
    expect(full.state.cards['click:BBB']).toEqual(validCard);
    expect(full.warning).toContain('could not be written');

    const unreadable = new FakeStorage();
    unreadable.failRead = true;
    expect(createProgressStore(unreadable).warning).toContain('unavailable');
  });
});
