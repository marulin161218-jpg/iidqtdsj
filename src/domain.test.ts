import { describe, expect, it } from 'vitest';
import { addToRecentPlays, elapsedSeconds, flipSide, formatElapsed, validateAlbumName,
  type RecentPlay } from './domain';

const rec = (album: string, flips: number): RecentPlay => ({ album, flips });
const albums = (list: RecentPlay[]) => list.map((entry) => entry.album);

describe('flipSide', () => {
  it('swaps A to B and back', () => {
    expect(flipSide('A')).toBe('B');
    expect(flipSide('B')).toBe('A');
  });
});

describe('formatElapsed', () => {
  it('formats zero, sub-minute and multi-minute values as m:ss', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(7)).toBe('0:07');
    expect(formatElapsed(59)).toBe('0:59');
    expect(formatElapsed(60)).toBe('1:00');
    expect(formatElapsed(1263)).toBe('21:03');
  });

  it('clamps negative and non-finite input to 0:00', () => {
    expect(formatElapsed(-9)).toBe('0:00');
    expect(formatElapsed(Number.NaN)).toBe('0:00');
  });
});

describe('elapsedSeconds', () => {
  it('derives whole seconds from two timestamps', () => {
    expect(elapsedSeconds(1000, 1000)).toBe(0);
    expect(elapsedSeconds(1000, 1999)).toBe(0);
    expect(elapsedSeconds(1000, 2000)).toBe(1);
    expect(elapsedSeconds(0, 605_000)).toBe(605);
  });

  it('never goes negative when the clock jumps backwards', () => {
    expect(elapsedSeconds(5000, 1000)).toBe(0);
  });
});

describe('validateAlbumName', () => {
  it('rejects empty, whitespace-only and over-long names', () => {
    expect(validateAlbumName('').ok).toBe(false);
    expect(validateAlbumName('   \t ').ok).toBe(false);
    expect(validateAlbumName('x'.repeat(61)).ok).toBe(false);
  });

  it('accepts a real name and collapses stray whitespace', () => {
    const result = validateAlbumName('  Blue   Train  ');
    expect(result).toEqual({ ok: true, value: 'Blue Train', error: '' });
  });
});

describe('addToRecentPlays', () => {
  it('puts the newest entry on top while the list has room', () => {
    expect(albums(addToRecentPlays([rec('Rumours', 1)], rec('Aja', 2)))).toEqual(['Aja', 'Rumours']);
  });

  it('pushes the oldest entry out once the list is full', () => {
    const full = [rec('E', 0), rec('D', 1), rec('C', 2), rec('B', 3), rec('A', 4)];
    expect(albums(addToRecentPlays(full, rec('F', 5)))).toEqual(['F', 'E', 'D', 'C', 'B']);
  });

  it('does not mutate the incoming list', () => {
    const original = [rec('Rumours', 1)];
    addToRecentPlays(original, rec('Aja', 2));
    expect(original).toHaveLength(1);
  });
});
