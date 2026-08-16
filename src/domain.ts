/* Pure domain logic. No DOM, no timers, no internal Date access: every
   time-dependent function takes `now` as a parameter so it is testable. */

export type Side = 'A' | 'B';

export interface RecentPlay { album: string; flips: number }

export interface Validation { ok: boolean; value: string; error: string }

export const MAX_RECENT = 5;
export const MAX_NAME_LENGTH = 60;

export function flipSide(currentSide: Side): Side {
  return currentSide === 'A' ? 'B' : 'A';
}

export function elapsedSeconds(startTimestamp: number, now: number): number {
  const seconds = Math.floor((now - startTimestamp) / 1000);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
}

export function formatElapsed(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function validateAlbumName(name: string): Validation {
  const value = String(name ?? '').trim().replace(/\s+/g, ' ');
  if (value === '') {
    return { ok: false, value: '', error: 'Nama album belum diisi. Ketik judulnya dulu, ya.' };
  }
  if (value.length > MAX_NAME_LENGTH) {
    return { ok: false, value, error: `Nama album maksimal ${MAX_NAME_LENGTH} karakter.` };
  }
  return { ok: true, value, error: '' };
}

export function addToRecentPlays(
  recentList: readonly RecentPlay[],
  finishedRecord: RecentPlay,
  maxLength: number = MAX_RECENT,
): RecentPlay[] {
  return [finishedRecord, ...recentList].slice(0, maxLength);
}
