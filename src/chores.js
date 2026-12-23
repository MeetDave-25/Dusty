// Pure chore logic: no DOM, no clock. Every function takes `now` in ms.

import { parseCare } from './care.js';
import { parseMe } from './figure.js';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const MAX_LEVEL = 3;

export const PRESETS = [
  { spot: 'dishes', name: 'Wash the dishes', every: 1 },
  { spot: 'trash', name: 'Take out the trash', every: 3 },
  { spot: 'laundry', name: 'Do the laundry', every: 7 },
  { spot: 'plant', name: 'Water the plants', every: 4 },
  { spot: 'floor', name: 'Vacuum the floor', every: 7 },
  { spot: 'bed', name: 'Change the sheets', every: 14 },
  { spot: 'dusting', name: 'Dust the shelves', every: 14 },
  { spot: 'window', name: 'Clean the windows', every: 30 },
];

const SPOTS = [...PRESETS.map((p) => p.spot), 'notes'];

export function emptyState() {
  return {
    version: 1, chores: [], log: [], pausedAt: null, muted: false,
    me: null, care: null, notify: false, seenAt: null,
    view: { photo: false, look: 'real', stand: [120, 146], place: {} },
  };
}

export function newChore({ name, spot, every, lastDone }) {
  return { id: globalThis.crypto.randomUUID(), name, spot, every, lastDone };
}

/** Time stops while the home is paused. */
export const clock = (state, now) => state.pausedAt ?? now;

/** 0 = just done, 1 = due now, 2 = a full cycle late. */
export function ratio(chore, now) {
  return Math.max(0, (now - chore.lastDone) / (chore.every * DAY));
}

/** 0 clean, 1 starting to show, 2 due, 3 properly messy. It never gets worse than 3. */
export function level(chore, now) {
  const r = ratio(chore, now);
  if (r < 0.5) return 0;
  if (r < 1) return 1;
  if (r < 1.6) return 2;
  return MAX_LEVEL;
}

/** Several chores can share a spot. The spot shows the messiest one. */
export function spotLevels(state, now) {
  const levels = {};
  for (const c of state.chores) {
    levels[c.spot] = Math.max(levels[c.spot] ?? 0, level(c, clock(state, now)));
  }
  return levels;
}

export function messiestAt(state, spot, now) {
  const t = clock(state, now);
  return state.chores
    .filter((c) => c.spot === spot)
    .sort((a, b) => ratio(b, t) - ratio(a, t))[0];
}

export function complete(state, id, now) {
  const t = clock(state, now);
  return {
    ...state,
    chores: state.chores.map((c) => (c.id === id ? { ...c, lastDone: t } : c)),
    log: [...state.log, { id, at: now }].slice(-500),
  };
}

export function pause(state, now) {
  return state.pausedAt === null ? { ...state, pausedAt: now } : state;
}

/** Shift every chore forward by the time away, so nothing got dirtier. */
export function resume(state, now) {
  if (state.pausedAt === null) return state;
  const away = Math.max(0, now - state.pausedAt);
  return {
    ...state,
    pausedAt: null,
    chores: state.chores.map((c) => ({ ...c, lastDone: c.lastDone + away })),
  };
}

export const dueCount = (state, now) =>
  state.chores.filter((c) => ratio(c, clock(state, now)) >= 1).length;

export const doneThisWeek = (state, now) =>
  state.log.filter((e) => now - e.at < 7 * DAY).length;

function span(ms) {
  if (ms < HOUR) return 'less than an hour';
  const [n, unit] = ms < DAY ? [Math.floor(ms / HOUR), 'hour'] : [Math.floor(ms / DAY), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

export function statusText(chore, now) {
  const left = chore.lastDone + chore.every * DAY - now;
  if (left > 0) return `Due in ${span(left)}`;
  return -left < HOUR ? 'Due now' : `Due ${span(-left)} ago`;
}

export function everyText(days) {
  if (days === 1) return 'every day';
  if (days % 7 === 0) return days === 7 ? 'every week' : `every ${days / 7} weeks`;
  return `every ${days} days`;
}

function parseView(raw) {
  const view = emptyState().view;
  const point = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
  if (!raw || typeof raw !== 'object') return view;
  view.photo = raw.photo === true;
  if (raw.look === 'retro') view.look = 'retro';
  if (point(raw.stand)) view.stand = raw.stand;
  for (const id of SPOTS) if (point(raw.place?.[id])) view.place[id] = raw.place[id];
  return view;
}

/** Read saved data defensively: drop anything malformed instead of crashing. */
export function parseState(json) {
  let raw;
  try { raw = JSON.parse(json); } catch { return null; }
  if (!raw || raw.version !== 1 || !Array.isArray(raw.chores)) return null;
  const num = Number.isFinite;
  return {
    ...emptyState(),
    chores: raw.chores.filter((c) =>
      c && typeof c.id === 'string' && typeof c.name === 'string' &&
      SPOTS.includes(c.spot) && num(c.every) && c.every > 0 && num(c.lastDone)),
    log: Array.isArray(raw.log) ? raw.log.filter((e) => e && num(e.at)) : [],
    pausedAt: num(raw.pausedAt) ? raw.pausedAt : null,
    muted: raw.muted === true,
    me: parseMe(raw.me),
    care: parseCare(raw.care),
    notify: raw.notify === true,
    seenAt: num(raw.seenAt) ? raw.seenAt : null,
    view: parseView(raw.view),
  };
}
