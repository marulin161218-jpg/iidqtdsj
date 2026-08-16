/* Single source of truth for the session, in memory only. The UI reads via
   getState()/subscribe() and mutates only through the transitions below. */

import { addToRecentPlays, flipSide, validateAlbumName, type RecentPlay, type Side } from './domain';

export interface NowPlaying { album: string; side: Side; startedAt: number; flips: number }

export interface AppState { nowPlaying: NowPlaying | null; recent: RecentPlay[]; error: string }

export interface Transition { ok: boolean; announce: string }

const IDLE: Transition = { ok: false, announce: '' };

let state: AppState = { nowPlaying: null, recent: [], error: '' };
let notify: (next: AppState) => void = () => {};

export const getState = (): AppState => state;

export function subscribe(listener: (next: AppState) => void): void {
  notify = listener;
  notify(state);
}

function commit(next: AppState): void {
  state = next;
  notify(state);
}

export function play(rawName: string, now: number): Transition {
  if (state.nowPlaying) return IDLE;

  const result = validateAlbumName(rawName);
  if (!result.ok) {
    commit({ ...state, error: result.error });
    return IDLE;
  }
  commit({
    ...state,
    error: '',
    nowPlaying: { album: result.value, side: 'A', startedAt: now, flips: 0 },
  });
  return { ok: true, announce: `Mulai memutar ${result.value}, Side A.` };
}

export function flip(now: number): Transition {
  const current = state.nowPlaying;
  if (!current) return IDLE;

  const side = flipSide(current.side);
  commit({ ...state, nowPlaying: { ...current, side, startedAt: now, flips: current.flips + 1 } });
  return { ok: true, announce: `Dibalik ke Side ${side}. Timer kembali ke 0:00.` };
}

export function done(): Transition {
  const current = state.nowPlaying;
  if (!current) return IDLE;

  const finished: RecentPlay = { album: current.album, flips: current.flips };
  commit({ nowPlaying: null, error: '', recent: addToRecentPlays(state.recent, finished) });
  return {
    ok: true,
    announce: `${finished.album} selesai dengan ${finished.flips} flip, masuk ke Recent Plays.`,
  };
}

export function clearError(): void {
  if (state.error) commit({ ...state, error: '' });
}
