// What your character needs. Pure logic: no DOM, no clock.
// Every need is something you do for real first, then tap.
const HOUR = 3_600_000;

export const NEEDS = [
  { id: 'food', hours: 5, name: 'Eat', done: 'Meal logged', ask: 'I’m hungry. Have you eaten?', thanks: 'Yum! That was good.' },
  { id: 'water', hours: 3, name: 'Drink', done: 'Water logged', ask: 'I’m thirsty. Shall we get some water?', thanks: 'Ahh, much better.' },
  { id: 'wash', hours: 24, name: 'Wash', done: 'Wash logged', ask: 'A shower would feel nice, wouldn’t it?', thanks: 'So fresh!' },
  { id: 'move', hours: 24, name: 'Move', done: 'Walk logged', ask: 'My legs are stiff. Fancy a little walk?', thanks: 'That woke me up!' },
  { id: 'fun', hours: 36, name: 'Fun', done: 'Fun logged', ask: 'Let’s do something nice, or call a friend.', thanks: 'Today is a good day.' },
  { id: 'sleep', hours: 16, name: 'Sleep', done: 'Good night', ask: 'I’m sleepy. Is it bedtime yet?', thanks: 'Good night. See you tomorrow.' },
];
const need = (id) => NEEDS.find((n) => n.id === id);
const LONGEST_SLEEP = 10 * HOUR;

export function newCare(now) {
  const used = { food: 1, water: 0.6, wash: 0.4, move: 0.6, fun: 0.4, sleep: 0.3 };
  return {
    last: Object.fromEntries(NEEDS.map((n) => [n.id, now - used[n.id] * n.hours * HOUR])),
    asleepAt: null,
    pausedAt: null,
  };
}

const clock = (care, now) => care.pausedAt ?? care.asleepAt ?? now;

/** 1 = just looked after, 0 = needs it now. */
export function left(care, id, now) {
  const used = (clock(care, now) - care.last[id]) / (need(id).hours * HOUR);
  return Math.max(0, Math.min(1, 1 - used));
}

const shift = (care, ms) => ({
  ...care, last: Object.fromEntries(Object.entries(care.last).map(([k, v]) => [k, v + ms])),
});

export function sleep(care, now) {
  return care.asleepAt !== null || care.pausedAt !== null ? care : { ...care, asleepAt: now };
}

/** Needs stand still overnight, and waking up refills sleep. */
export function wake(care, now) {
  if (care.asleepAt === null) return care;
  const slept = Math.max(0, Math.min(LONGEST_SLEEP, now - care.asleepAt));
  const woke = shift(care, slept);
  return { ...woke, asleepAt: null, last: { ...woke.last, sleep: care.asleepAt + slept } };
}

/** Wake up by itself if nobody said good morning. */
export const settle = (care, now) =>
  care.asleepAt !== null && now - care.asleepAt >= LONGEST_SLEEP ? wake(care, now) : care;

export function look(care, id, now) {
  const awake = wake(care, now);
  return { ...awake, last: { ...awake.last, [id]: clock(awake, now) } };
}

export function pause(care, now) {
  return care.pausedAt !== null ? care : { ...wake(care, now), pausedAt: now };
}
export function resume(care, now) {
  if (care.pausedAt === null) return care;
  return { ...shift(care, Math.max(0, now - care.pausedAt)), pausedAt: null };
}

/** Needs that have run out, longest waiting first. */
export function wants(care, now) {
  if (care.asleepAt !== null || care.pausedAt !== null) return [];
  const late = (n) => (now - care.last[n.id]) / (n.hours * HOUR);
  return NEEDS.filter((n) => late(n) >= 1).sort((a, b) => late(b) - late(a));
}

/** 'happy', 'ok' or 'low'. A messy room weighs on the mood a little. */
export function mood(care, now, choresDue = 0) {
  const average = NEEDS.reduce((sum, n) => sum + left(care, n.id, now), 0) / NEEDS.length;
  const score = average - Math.min(0.2, choresDue * 0.03);
  return score > 0.45 ? 'happy' : score > 0.2 ? 'ok' : 'low';
}

export function parseCare(raw) {
  const num = Number.isFinite;
  if (!raw || !raw.last || !NEEDS.every((n) => num(raw.last[n.id]))) return null;
  return {
    last: Object.fromEntries(NEEDS.map((n) => [n.id, raw.last[n.id]])),
    asleepAt: num(raw.asleepAt) ? raw.asleepAt : null,
    pausedAt: num(raw.pausedAt) ? raw.pausedAt : null,
  };
}
