import test from 'node:test';
import assert from 'node:assert/strict';
import { HOUR, emptyState, parseState } from '../src/chores.js';
import * as Care from '../src/care.js';
import { DEFAULT_ME, parseMe, randomLook, ICONS } from '../src/figure.js';
import { calendar, shouldNotify } from '../src/remind.js';
import { SPOTS } from '../src/spots.js';

const NOW = 1_800_000_000_000;
const fresh = () => ({ last: Object.fromEntries(Care.NEEDS.map((n) => [n.id, NOW])), asleepAt: null, pausedAt: null });

test('needs run down and looking after them refills', () => {
  const later = NOW + 5 * HOUR;
  assert.equal(Care.left(fresh(), 'food', later), 0);
  assert.deepEqual(Care.wants(fresh(), later).map((n) => n.id), ['water', 'food']);
  const fed = Care.look(fresh(), 'food', later);
  assert.equal(Care.left(fed, 'food', later), 1);
});

test('needs stand still overnight and waking refills sleep', () => {
  const bed = NOW + 2 * HOUR, morning = bed + 8 * HOUR;
  const asleep = Care.sleep(fresh(), bed);
  assert.deepEqual(Care.wants(asleep, morning), []);
  const up = Care.wake(asleep, morning);
  assert.equal(Care.left(up, 'sleep', morning), 1);
  assert.ok(Math.abs(Care.left(up, 'food', morning) - 0.6) < 1e-9);
});

test('wakes by itself after 10 hours, then needs carry on', () => {
  const asleep = Care.sleep(fresh(), NOW);
  assert.equal(Care.settle(asleep, NOW + 9 * HOUR), asleep);
  const up = Care.settle(asleep, NOW + 16 * HOUR);
  assert.equal(up.asleepAt, null);
  assert.equal(Care.left(up, 'food', NOW + 16 * HOUR), 0);
});

test('nothing runs down while away', () => {
  const back = NOW + 100 * HOUR;
  assert.equal(Care.left(Care.resume(Care.pause(fresh(), NOW), back), 'water', back), 1);
});

test('mood follows needs', () => {
  assert.equal(Care.mood(fresh(), NOW), 'happy');
  assert.equal(Care.mood(fresh(), NOW + 200 * HOUR, 5), 'low');
});

test('saves from before characters existed still load', () => {
  const { me, care, view, notify, seenAt, ...old } = emptyState();
  assert.deepEqual(parseState(JSON.stringify(old)), emptyState());
});

test('character and view survive a round trip, bad values fall back', () => {
  const s = { ...emptyState(), me: DEFAULT_ME, care: fresh(), view: { photo: true, look: 'retro', stand: [50, 120], place: { bed: [1, 2] } } };
  assert.deepEqual(parseState(JSON.stringify(s)), s);
  assert.equal(parseMe({ hair: 'constructor', skin: 'red' }).hair, DEFAULT_ME.hair);
  const look = randomLook('A');
  assert.deepEqual(parseMe(look), look);
});

test('calendar has a daily alarm per time, escaped and folded', () => {
  const text = calendar({ name: 'A,b;' + '🙂'.repeat(16), times: ['09:00', '20:30'], url: 'http://localhost:4173/', now: NOW });
  assert.equal(text.match(/RRULE:FREQ=DAILY/g).length, 2);
  assert.equal(text.match(/BEGIN:VALARM/g).length, 2);
  assert.match(text, /DTSTART:\d{8}T203000\r\n/);
  assert.ok(text.includes('A\\,b\\;'));
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
});

test('notifications stay quiet at night, on screen, and within 2 hours', () => {
  const base = { enabled: true, wanting: true, hidden: true, hour: 12, lastAt: 0, now: NOW };
  assert.equal(shouldNotify(base), true);
  for (const change of [{ enabled: false }, { wanting: false }, { hidden: false }, { hour: 23 }, { hour: 7 }, { lastAt: NOW - HOUR }]) {
    assert.equal(shouldNotify({ ...base, ...change }), false);
  }
});

test('every need has an icon, and messes stay inside their boxes', () => {
  for (const n of Care.NEEDS) assert.ok(ICONS[n.id], n.id);
  for (const s of SPOTS) for (const bare of [false, true]) for (const level of [0, 1, 2, 3]) {
    if (bare && level === 0) continue;
    const [bx, by, bw, bh] = bare ? s.bare : s.box;
    for (let t = 0; t < 12; t += 0.37) {
      s.draw((c, x, y, w = 1, h = 1) => {
        if (bare && c.startsWith('rgba(40,20,20')) return; // the room skips floor shadows on photos
        assert.ok(x >= bx && y >= by && x + w <= bx + bw && y + h <= by + bh, `${s.id} level ${level} bare ${bare}: ${[x, y, w, h]} outside ${[bx, by, bw, bh]}`);
      }, level, t, { hour: 12, bare });
    }
  }
});
