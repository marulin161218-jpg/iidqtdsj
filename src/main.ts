/* UI layer: reads state, writes text and attributes, owns the single interval. */

import { elapsedSeconds, formatElapsed, type RecentPlay } from './domain';
import { clearError, done, flip, getState, play, subscribe, type AppState } from './state';

const d = <T extends Element = HTMLElement>(name: string): T =>
  document.querySelector<T>(`[data-${name}]`) as T;
const byId = <T extends Element = HTMLElement>(id: string): T =>
  document.getElementById(id) as unknown as T;

const form = d<HTMLFormElement>('form');
const playBtn = d<HTMLButtonElement>('play');
const flipBtn = d<HTMLButtonElement>('flip');
const doneBtn = d<HTMLButtonElement>('done');
const recentList = d<HTMLOListElement>('recent');
const rowTemplate = byId<HTMLTemplateElement>('recent-item');
const input = byId<HTMLInputElement>('album');
const liveRegion = byId('live-region');
const deck = d('deck');
const controls = d('controls');
const emptyEl = d('empty');
const liveEl = d('live');
const albumEl = d('album');
const sideEl = d('side');
const letterEl = d('letter');
const flipsEl = d('flips');
const timerEl = d('timer');
const errorEl = d('error');
const recentEmpty = d('recent-empty');
const flipTargets = document.querySelectorAll<HTMLElement>('[data-flip-target]');

const NEEDS_PLAY = 'Tekan Play dulu untuk mulai memutar.';
const NEEDS_DONE = 'Tekan Done dulu sebelum memutar album lain.';
const TRANSITION_MS = 320;
const stillMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let intervalId: number | null = null;

function paintTimer(): void {
  const current = getState().nowPlaying;
  const text = current ? formatElapsed(elapsedSeconds(current.startedAt, Date.now())) : '0:00';
  if (timerEl.textContent !== text) timerEl.textContent = text;
}

function stopTicking(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function startTicking(): void {
  stopTicking();
  // Sub-second polling so a throttled background tab reads correctly on return.
  intervalId = window.setInterval(paintTimer, 250);
}

function setAvailability(button: HTMLButtonElement, enabled: boolean, reason: string): void {
  button.setAttribute('aria-disabled', String(!enabled));
  if (enabled) button.removeAttribute('title');
  else button.title = reason;
}

function renderRecent(recent: readonly RecentPlay[]): void {
  recentEmpty.hidden = recent.length > 0;
  recentList.hidden = recent.length === 0;

  const rows = document.createDocumentFragment();
  for (const entry of recent) {
    const row = rowTemplate.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
    // textContent only: album names are user input and must never be parsed as HTML.
    row.querySelector('.recent-name')!.textContent = entry.album;
    row.querySelector('.recent-flips-num')!.textContent = String(entry.flips);
    rows.append(row);
  }
  recentList.replaceChildren(rows);
}

function render(state: AppState): void {
  const current = state.nowPlaying;
  const playing = current !== null;

  emptyEl.hidden = playing;
  liveEl.hidden = !playing;
  deck.classList.toggle('is-playing', playing);
  input.readOnly = playing;

  const side = current?.side ?? 'A';
  sideEl.textContent = side;
  letterEl.textContent = side;
  if (current) {
    albumEl.textContent = current.album;
    input.value = current.album;
    flipsEl.textContent = String(current.flips);
  }
  paintTimer();

  setAvailability(playBtn, !playing, NEEDS_DONE);
  setAvailability(flipBtn, playing, NEEDS_PLAY);
  setAvailability(doneBtn, playing, NEEDS_PLAY);

  // Unhide first: role="alert" only announces changes made while visible.
  errorEl.hidden = state.error === '';
  errorEl.textContent = state.error;
  input.setAttribute('aria-invalid', state.error === '' ? 'false' : 'true');

  renderRecent(state.recent);
}

let locked = false;

/** Swallows the second half of a double-click so one tap is one transition. */
function guard(action: () => void): void {
  if (locked) return;
  locked = true;
  controls.classList.add('is-busy');
  action();
  window.setTimeout(() => {
    locked = false;
    controls.classList.remove('is-busy');
  }, TRANSITION_MS);
}

function announce(message: string): void {
  if (!message) return;
  // Clear first so repeating the same sentence still re-announces.
  liveRegion.textContent = '';
  window.setTimeout(() => { liveRegion.textContent = message; }, 50);
}

function playFlipAnimation(): void {
  if (stillMotion.matches) return;
  for (const target of flipTargets) {
    target.classList.remove('is-flipping');
    void target.offsetWidth; // restart the animation on repeated flips
    target.classList.add('is-flipping');
  }
}

const isBlocked = (button: HTMLButtonElement): boolean =>
  button.getAttribute('aria-disabled') === 'true';

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (isBlocked(playBtn)) return;
  guard(() => {
    const result = play(input.value, Date.now());
    if (!result.ok) input.focus();
    announce(result.announce);
  });
});

input.addEventListener('input', clearError);

flipBtn.addEventListener('click', () => {
  if (isBlocked(flipBtn)) return;
  guard(() => {
    playFlipAnimation();
    announce(flip(Date.now()).announce);
  });
});

doneBtn.addEventListener('click', () => {
  if (isBlocked(doneBtn)) return;
  guard(() => {
    const result = done();
    if (!result.ok) return;
    input.value = '';
    recentList.firstElementChild?.classList.add('is-new');
    input.focus();
    announce(result.announce);
  });
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) paintTimer();
});
window.addEventListener('pagehide', stopTicking);
window.addEventListener('beforeunload', (event) => {
  // Nothing is persisted: warn before a reload discards the session.
  if (getState().nowPlaying) event.preventDefault();
});

subscribe((state) => {
  render(state);
  if (state.nowPlaying && intervalId === null) startTicking();
  if (!state.nowPlaying) stopTicking();
});
