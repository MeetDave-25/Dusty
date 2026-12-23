import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  DAY, HOUR, PRESETS, emptyState, newChore, level, spotLevels, messiestAt, complete,
  pause, resume, dueCount, doneThisWeek, statusText, everyText, parseState,
} from '../src/chores.js';
import { SPOTS } from '../src/spots.js';

const NOW = 1_800_000_000_000;
const chore = (over = {}) => newChore({ name: 'Dishes', spot: 'dishes', every: 2, lastDone: NOW, ...over });
const stateWith = (...chores) => ({ ...emptyState(), chores });

test('mess grows with time and stops at level 3', () => {
  const c = chore();
  assert.deepEqual([0, 0.9, 1, 1.9, 2, 3.1, 3.3, 500].map((d) => level(c, NOW + d * DAY)), [0, 0, 1, 1, 2, 2, 3, 3]);
});

test('a clock set backwards does not make a mess', () => {
  assert.equal(level(chore(), NOW - 10 * DAY), 0);
});

test('chores sharing a spot show the messiest, and cleaning reveals the next', () => {
  const a = chore({ lastDone: NOW - 10 * DAY });
  const b = chore({ lastDone: NOW - 2 * DAY });
  let s = stateWith(b, a);
  assert.equal(spotLevels(s, NOW).dishes, 3);
  assert.equal(messiestAt(s, 'dishes', NOW).id, a.id);
  s = complete(s, a.id, NOW);
  assert.equal(spotLevels(s, NOW).dishes, 2);
});

test('complete leaves the old state untouched, so undo works', () => {
  const before = stateWith(chore({ lastDone: NOW - 9 * DAY }));
  const after = complete(before, before.chores[0].id, NOW);
  assert.equal(dueCount(before, NOW), 1);
  assert.equal(dueCount(after, NOW), 0);
  assert.equal(doneThisWeek(after, NOW), 1);
  assert.equal(doneThisWeek(after, NOW + 8 * DAY), 0);
});

test('nothing gets dirtier while paused', () => {
  const s = pause(stateWith(chore({ lastDone: NOW - 1.2 * DAY })), NOW);
  const later = NOW + 30 * DAY;
  assert.equal(spotLevels(s, later).dishes, 1);
  assert.equal(level(resume(s, later).chores[0], later), 1);
});

test('a chore done while paused is still fresh on return', () => {
  let s = pause(stateWith(chore({ lastDone: NOW - 9 * DAY })), NOW);
  s = complete(s, s.chores[0].id, NOW + 5 * DAY);
  s = resume(s, NOW + 6 * DAY);
  assert.equal(s.chores[0].lastDone, NOW + 6 * DAY);
});

test('status and interval text', () => {
  const c = chore();
  assert.equal(statusText(c, NOW), 'Due in 2 days');
  assert.equal(statusText(c, NOW + 2 * DAY - HOUR), 'Due in 1 hour');
  assert.equal(statusText(c, NOW + 2 * DAY), 'Due now');
  assert.equal(statusText(c, NOW + 5 * DAY), 'Due 3 days ago');
  assert.deepEqual([1, 3, 7, 14].map(everyText), ['every day', 'every 3 days', 'every week', 'every 2 weeks']);
});

test('saved data survives a round trip and bad data is dropped', () => {
  const s = stateWith(chore());
  assert.deepEqual(parseState(JSON.stringify(s)), s);
  assert.equal(parseState('not json'), null);
  assert.equal(parseState('null'), null);
  const mixed = { ...s, chores: [s.chores[0], null, { id: 'x', name: 'x', spot: 'nope', every: 1, lastDone: 1 }] };
  assert.equal(parseState(JSON.stringify(mixed)).chores.length, 1);
});

test('every preset has a spot in the room', () => {
  for (const p of PRESETS) assert.ok(SPOTS.some((s) => s.id === p.spot), p.spot);
});

test('every file the service worker caches exists', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const files = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
  assert.ok(files.length > 5);
  for (const f of files) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
});
