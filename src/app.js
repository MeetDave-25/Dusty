import * as C from './chores.js';
import * as Care from './care.js';
import { SPOTS } from './spots.js';
import { createRoom, W, H } from './room.js';
import { DEFAULT_ME, ICONS } from './figure.js';
import { openMaker } from './maker.js';
import { initPhoto } from './photo.js';
import { calendar, shouldNotify } from './remind.js';
import { playCare, playClean, playPurr } from './sound.js';

const $ = (sel) => document.querySelector(sel);
const KEY = 'dusty';
const SPOT_NAMES = {
  dishes: 'Dirty dishes', trash: 'Trash bin', laundry: 'Laundry basket', plant: 'Plant', floor: 'Dust bunnies',
  bed: 'Bed', dusting: 'Shelf and cobwebs', window: 'Window', notes: 'Sticky notes (for anything else)',
};
const AGES = [['Just did it', 0], ['Getting there', 0.7], ['It’s time', 1.1], ['Way overdue', 1.8]];

// ?demo: one day passes every 3 seconds and nothing is saved.
const demo = new URLSearchParams(location.search).has('demo');
const opened = Date.now();
const now = () => (demo ? opened + (Date.now() - opened) * (C.DAY / 3000) : Date.now());
// Needs last hours, not days, so the demo runs them on a slower clock.
const careNow = () => (demo ? opened + (Date.now() - opened) * 1500 : Date.now());
const seconds = () => performance.now() / 1000;
const motion = matchMedia('(prefers-reduced-motion: reduce)');

const room = createRoom($('#room'));
let state = C.emptyState();
let hovered = null;

// ---- saving ----

function load() {
  if (demo) {
    state.me = DEFAULT_ME;
    state.care = Care.newCare(careNow());
    state.chores = C.PRESETS.map((p, i) => C.newChore({ ...p, lastDone: now() - p.every * C.DAY * [1.7, 1.2, 1.7, 1.1, 1.7, 1.2, 1.7, 1.1][i] }));
    return true;
  }
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked: keep going in memory */ }
  const parsed = saved && C.parseState(saved);
  if (parsed) state = parsed;
  return Boolean(parsed);
}

function save() {
  if (demo) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('Could not save. Your browser is blocking storage.'); }
}

function commit(next, { instant = false, rebuild = false } = {}) {
  state = next;
  save();
  if (rebuild) buildList();
  refresh(instant);
}

// ---- chores ----

function finish(chore) {
  const before = state;
  commit(C.complete(state, chore.id, now()));
  room.sendCatTo(chore.spot);
  if (state.me && state.care.asleepAt === null) room.act('dance');
  if (!state.muted) playClean();
  toast(`${chore.name}: done`, () => commit({ ...state, chores: before.chores, log: before.log }, { instant: true, rebuild: true }));
}

let toastTimer;
function toast(text, undo) {
  const el = $('#toast'), button = el.querySelector('button');
  el.querySelector('span').textContent = text;
  button.hidden = !undo;
  button.onclick = () => { el.classList.remove('show'); undo(); };
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 6000);
}

const rows = new Map();

function buildList() {
  rows.clear();
  const t = C.clock(state, now());
  const sorted = [...state.chores].sort((a, b) => C.ratio(b, t) - C.ratio(a, t));
  $('#chores').replaceChildren(...sorted.map(({ id }) => {
    const li = document.createElement('li');
    li.innerHTML = '<button type="button" class="edit"><span class="name"></span><span class="status"></span></button><button type="button" class="done">Done</button><div class="meter"><i></i></div>';
    const get = () => state.chores.find((c) => c.id === id);
    li.querySelector('.edit').onclick = () => openEditor(get());
    li.querySelector('.done').onclick = () => finish(get());
    rows.set(id, li);
    return li;
  }));
  if (!sorted.length) {
    const li = document.createElement('p');
    li.className = 'empty';
    li.textContent = 'No chores yet. Add one and your home will start to need you.';
    $('#chores').append(li);
  }
}

// ---- your character ----

function icon(id) {
  const el = document.createElement('canvas');
  el.width = el.height = 9;
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d');
  ICONS[id]((c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, 0, 0);
  return el;
}

const needButtons = new Map(Care.NEEDS.map((n) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = '<span></span><div class="meter"><i></i></div>';
  button.prepend(icon(n.id));
  button.onclick = () => lookAfter(n);
  $('#needs').append(button);
  return [n.id, button];
}));

let speech = null; // { text, until }
function say(text) {
  speech = { text, until: Date.now() + 5000 };
  caption();
  setTimeout(caption, 5100);
}

function lookAfter(n) {
  const before = state, t = careNow();
  const undo = () => commit({ ...state, care: before.care });
  if (n.id === 'sleep') {
    const waking = state.care.asleepAt !== null;
    commit({ ...state, care: waking ? Care.wake(state.care, t) : Care.sleep(state.care, t) });
    if (waking) room.act('wave');
    say(waking ? 'Good morning! Did you sleep well?' : n.thanks);
    toast(waking ? 'Good morning' : 'Good night', undo);
  } else {
    commit({ ...state, care: Care.look(state.care, n.id, t) });
    room.act(n.id);
    say(n.thanks);
    toast(n.done, undo);
  }
  if (!state.muted) playCare();
}

const MOODS = { happy: 'Feeling happy', ok: 'Doing okay', low: 'Could use some care' };
let notifiedAt = 0;

function refreshMe() {
  const has = Boolean(state.me);
  $('#needs').hidden = !has;
  if (!has) { room.setPerson(null); return; }
  const t = careNow(), settled = Care.settle(state.care, t);
  if (settled !== state.care) { state = { ...state, care: settled }; save(); }
  const { me, care } = state;
  const asleep = care.asleepAt !== null, paused = care.pausedAt !== null;
  const mood = Care.mood(care, t, C.dueCount(state, now()));
  const wants = Care.wants(care, t);
  room.setPerson({ me, mood, asleep, need: wants[0]?.id ?? null });
  $('#me-name').textContent = me.name;
  $('#me-mood').textContent = asleep ? 'Sleeping' : paused ? 'Resting while you’re away' : MOODS[mood];
  for (const n of Care.NEEDS) {
    const button = needButtons.get(n.id), left = Care.left(care, n.id, t);
    button.classList.toggle('due', left === 0);
    button.disabled = paused;
    const label = n.id === 'sleep' && asleep ? 'Wake' : n.name;
    button.querySelector('span').textContent = label;
    button.setAttribute('aria-label', `${label}, ${left === 0 ? 'needed now' : left < 0.35 ? 'needed soon' : 'all good'}`);
    button.querySelector('.meter i').style.transform = `scaleX(${left})`;
  }
  document.title = wants.length ? `${me.name} needs you` : 'Dusty';
  if (demo) return;
  if (wants.length) navigator.setAppBadge?.(wants.length).catch(() => {});
  else navigator.clearAppBadge?.().catch(() => {});
  if (shouldNotify({ enabled: state.notify, wanting: wants.length > 0, hidden: document.hidden, hour: new Date().getHours(), lastAt: notifiedAt, now: Date.now() })) {
    notifiedAt = Date.now();
    notify(`${me.name} is looking for you`, wants[0].ask);
  }
}

async function notify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const worker = await navigator.serviceWorker?.getRegistration();
  worker?.showNotification(title, { body, tag: 'dusty', icon: 'icon.svg' }).catch(() => {});
}

function refresh(instant = false) {
  refreshMe();
  room.setScene(state.view);
  const real = now(), t = C.clock(state, real);
  room.setLevels(C.spotLevels(state, real), seconds(), instant);
  for (const c of state.chores) {
    const li = rows.get(c.id);
    if (!li) continue;
    const r = C.ratio(c, t);
    li.classList.toggle('due', r >= 1);
    li.querySelector('.name').textContent = c.name;
    li.querySelector('.status').textContent = `${C.statusText(c, t)}, ${C.everyText(c.every)}`;
    li.querySelector('.edit').setAttribute('aria-label', `Edit ${c.name}. ${C.statusText(c, t)}`);
    li.querySelector('.done').setAttribute('aria-label', `Mark done: ${c.name}`);
    li.querySelector('.meter i').style.transform = `scaleX(${Math.min(1, r)})`;
  }
  const due = C.dueCount(state, real), done = C.doneThisWeek(state, real);
  const dueText = due ? `${due} ${due === 1 ? 'chore' : 'chores'} due` : 'Nothing due';
  $('#chores-open').textContent = due ? `Chores: ${due} due` : 'Chores';
  $('#chores-open').classList.toggle('due', due > 0);
  $('#list-title').textContent = done ? `${done} done this week` : 'Chores';
  $('#room').setAttribute('aria-label', `A pixel art room with a cat. ${dueText}. Use the Chores button to mark chores done.`);
  const paused = state.pausedAt !== null;
  $('#pause').setAttribute('aria-pressed', paused);
  $('#pause').textContent = paused ? 'I’m back' : 'Going away';
  $('#mute').setAttribute('aria-pressed', state.muted);
  caption();
}

function caption() {
  const el = $('#caption');
  if (speech && Date.now() < speech.until) { el.textContent = `${state.me.name}: “${speech.text}”`; return; }
  if (hovered === 'me') { el.textContent = `${state.me.name}. Tap to look after them.`; return; }
  if (hovered === 'cat') { el.textContent = 'The cat. Does no chores.'; return; }
  const chore = hovered && C.messiestAt(state, hovered, now());
  if (PLACES[hovered] && state.me) el.textContent = PLACES[hovered].hint;
  else if (chore) {
    const t = C.clock(state, now());
    el.textContent = `${chore.name}: ${C.statusText(chore, t).toLowerCase()}${C.level(chore, t) ? '. Tap when it’s done' : ''}`;
  } else if (state.pausedAt === null && state.me && Care.wants(state.care, careNow()).length) {
    el.textContent = `${state.me.name}: “${Care.wants(state.care, careNow())[0].ask}”`;
  } else if (state.pausedAt !== null) el.textContent = 'You’re away, so nothing gets dusty.';
  else el.textContent = C.dueCount(state, now()) ? 'Did a real chore? Tap its mess to clean it up.' : 'All tidy. The cat approves.';
}

// ---- room input ----

// Places where there is more than one thing to do. Tapping them asks which.
const PLACES = {
  dishes: { needs: ['food', 'water'], hint: 'The kitchen. Tap to eat or drink.' },
  bed: { needs: ['sleep'], hint: 'The bed. Tap to go to sleep.' },
  me: { needs: ['wash', 'move', 'fun'] },
};

function closeChoices() { $('#choices').hidden = true; }

/** Show what can be done at this place, right next to the tap. */
function offer(id, event) {
  const asleep = state.care.asleepAt !== null, box = $('#choices');
  const chore = id !== 'me' && C.messiestAt(state, id, now());
  const button = (text, picture, run) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (picture) b.prepend(icon(picture));
    b.onclick = () => { closeChoices(); run(); };
    return b;
  };
  const ids = state.care.pausedAt !== null ? [] : asleep ? ['sleep'] : PLACES[id].needs;
  const buttons = ids.map((need) => {
    const n = Care.NEEDS.find((x) => x.id === need);
    return button(need === 'sleep' && asleep ? 'Wake' : n.name, need, () => lookAfter(n));
  });
  if (chore && C.level(chore, C.clock(state, now())) > 0) buttons.push(button(`Done: ${chore.name}`, null, () => finish(C.messiestAt(state, id, now()))));
  if (!buttons.length) { say('I’m resting until you’re back.'); return; }
  if (id === 'me' && !asleep) {
    room.act('wave');
    say(Care.wants(state.care, careNow())[0]?.ask ?? 'Hi! I’m glad you’re here.');
  }
  box.replaceChildren(...buttons);
  box.hidden = false;
  const stage = $('.stage').getBoundingClientRect();
  const fit = (at, size, room) => Math.max(6, Math.min(room - size - 6, at));
  box.style.left = `${fit(event.clientX - stage.left - box.offsetWidth / 2, box.offsetWidth, stage.width)}px`;
  box.style.top = `${fit(event.clientY - stage.top - box.offsetHeight - 14, box.offsetHeight, stage.height)}px`;
}

// ---- menu and chore list ----

function toggle(button, panel, open) {
  $(panel).hidden = !open;
  $(button).setAttribute('aria-expanded', open);
  if (panel === '#sheet') document.body.classList.toggle('sheet-open', open);
}
$('#menu-open').onclick = () => toggle('#menu-open', '#menu', $('#menu').hidden);
$('#menu').addEventListener('click', () => toggle('#menu-open', '#menu', false));
$('#chores-open').onclick = () => toggle('#chores-open', '#sheet', $('#sheet').hidden);
$('#sheet-close').onclick = () => { toggle('#chores-open', '#sheet', false); $('#chores-open').focus(); };
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#choices')) closeChoices();
  if (!e.target.closest('#menu, #menu-open')) toggle('#menu-open', '#menu', false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  closeChoices();
  if (!$('#menu').hidden) { toggle('#menu-open', '#menu', false); $('#menu-open').focus(); }
  else if (!$('#sheet').hidden) $('#sheet-close').click();
});

function at(event) {
  const el = $('#room'), box = el.getBoundingClientRect();
  return room.hit(
    ((event.clientX - box.left - el.clientLeft) / el.clientWidth) * W,
    ((event.clientY - box.top - el.clientTop) / el.clientHeight) * H,
  );
}

function setHover(id) {
  hovered = id === 'cat' || id === 'me' || (PLACES[id] && state.me) || (id && C.messiestAt(state, id, now())) ? id : null;
  room.setHover(hovered === 'cat' || hovered === 'me' ? null : hovered);
  $('#room').style.cursor = hovered ? 'pointer' : '';
  caption();
}

$('#room').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') setHover(at(e)); });
$('#room').addEventListener('pointerleave', () => setHover(null));
$('#room').addEventListener('click', (e) => {
  const id = at(e);
  setHover(id);
  if (id === 'cat') {
    room.petCat();
    if (!state.muted) playPurr();
    return;
  }
  if (id === 'me' || (PLACES[id] && state.me)) { offer(id, e); return; }
  const chore = id && C.messiestAt(state, id, now());
  // A clean spot only shows its status, so a stray tap can't reset it.
  if (chore && C.level(chore, C.clock(state, now())) > 0) finish(chore);
});

// ---- header buttons ----

$('#pause').onclick = () => {
  const leaving = state.pausedAt === null, t = careNow();
  const care = state.care && (leaving ? Care.pause(state.care, t) : Care.resume(state.care, t));
  commit({ ...(leaving ? C.pause(state, now()) : C.resume(state, now())), care });
};
$('#mute').onclick = () => commit({ ...state, muted: !state.muted });

$('#share').onclick = async () => {
  const scale = 5, bar = 22;
  const out = document.createElement('canvas');
  out.width = W * scale;
  out.height = (H + bar) * scale;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  room.setHover(null);
  draw();
  ctx.fillStyle = '#22302f';
  ctx.fillRect(0, 0, out.width, out.height);
  if (state.view.photo) ctx.drawImage($('#photo'), 0, 0, W * scale, H * scale);
  ctx.drawImage($('#room'), 0, 0, W * scale, H * scale);
  ctx.fillStyle = '#f6faf7';
  ctx.textBaseline = 'middle';
  ctx.font = '700 48px ui-monospace, Consolas, monospace';
  const y = (H + bar / 2) * scale;
  ctx.fillText('Dusty', 36, y);
  ctx.textAlign = 'right';
  ctx.font = '32px ui-monospace, Consolas, monospace';
  const due = C.dueCount(state, now());
  ctx.fillText(due ? `${due} ${due === 1 ? 'chore' : 'chores'} due` : 'All tidy', out.width - 36, y);
  const blob = await new Promise((done) => out.toBlob(done, 'image/png'));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'dusty.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  toast('Picture saved to your downloads');
};

// ---- character, room photo, reminders ----

function makeMe(then) {
  openMaker(state.me ?? DEFAULT_ME, !state.me, (me) => {
    commit({ ...state, me, care: state.care ?? Care.newCare(careNow()) });
    room.act('dance');
    then?.();
  });
}
$('#dress').onclick = () => makeMe();

const photo = initPhoto({
  canvas: $('#photo'),
  storage: demo ? null : localStorageOrNull(),
  getState: () => state,
  onSave: (view) => { commit({ ...state, view }, { instant: true }); },
  onError: (text) => toast(text),
});
$('#room-open').onclick = () => photo.open();

function localStorageOrNull() {
  try { return window.localStorage; } catch { return null; }
}

function showNotify() {
  const on = state.notify && 'Notification' in window && Notification.permission === 'granted';
  $('#notify').setAttribute('aria-pressed', on);
  $('#notify').textContent = on ? 'Notifications are on' : 'Turn on notifications';
  return on;
}
$('#remind-open').onclick = () => { showNotify(); $('#remind-message').textContent = ''; $('#reminders').showModal(); };
$('#notify').onclick = async () => {
  const message = $('#remind-message');
  if (showNotify()) { commit({ ...state, notify: false }); showNotify(); return; }
  if (!('Notification' in window)) { message.textContent = 'This browser can’t show notifications. The calendar reminder will still work.'; return; }
  const answer = await Notification.requestPermission();
  commit({ ...state, notify: answer === 'granted' });
  if (!showNotify()) message.textContent = 'Notifications are blocked for this site. You can allow them in your browser settings.';
};
$('#calendar').onclick = () => {
  const times = [...new Set([...document.querySelectorAll('.times input')].map((i) => i.value).filter(Boolean))];
  if (!times.length) { $('#remind-message').textContent = 'Pick at least one time first.'; return; }
  const text = calendar({ name: state.me?.name ?? 'Your home', times, url: location.origin + location.pathname, now: Date.now() });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  link.download = 'dusty-reminders.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  $('#remind-message').textContent = 'Saved to your downloads. Open the file to add it to your calendar.';
};

// ---- dialogs ----

const editor = $('#editor'), form = editor.querySelector('form');
let editing = null;
form.elements.spot.append(...SPOTS.map((s) => new Option(SPOT_NAMES[s.id] ?? s.label, s.id)));

function openEditor(chore) {
  editing = chore ?? null;
  $('#editor-title').textContent = chore ? 'Edit chore' : 'Add a chore';
  $('#delete').hidden = !chore;
  form.elements.name.value = chore?.name ?? '';
  form.elements.every.value = chore?.every ?? 7;
  form.elements.spot.value = chore?.spot ?? 'notes';
  editor.returnValue = '';
  editor.showModal();
}

$('#add').onclick = () => openEditor();
$('#cancel').onclick = () => editor.close('');
$('#delete').onclick = () => {
  const before = state, gone = editing;
  editor.close('');
  commit({ ...state, chores: state.chores.filter((c) => c.id !== gone.id) }, { instant: true, rebuild: true });
  toast(`Deleted ${gone.name}`, () => commit({ ...state, chores: before.chores, log: before.log }, { instant: true, rebuild: true }));
};
form.addEventListener('submit', (e) => {
  const name = form.elements.name.value.trim();
  if (!name) { e.preventDefault(); form.elements.name.value = ''; form.reportValidity(); return; }
  const fields = { name, every: Number(form.elements.every.value), spot: form.elements.spot.value };
  const chores = editing
    ? state.chores.map((c) => (c.id === editing.id ? { ...c, ...fields } : c))
    : [...state.chores, C.newChore({ ...fields, lastDone: C.clock(state, now()) })];
  commit({ ...state, chores }, { instant: true, rebuild: true });
});

function welcome() {
  const picks = C.PRESETS.map((preset, i) => {
    const li = document.createElement('li');
    const label = document.createElement('label'), check = document.createElement('input');
    const text = document.createElement('span'), small = document.createElement('small'), age = document.createElement('select');
    check.type = 'checkbox';
    check.checked = true;
    small.textContent = C.everyText(preset.every);
    text.append(preset.name, small);
    label.append(check, text);
    age.setAttribute('aria-label', `${preset.name}: how is it now?`);
    age.append(...AGES.map(([name, value]) => new Option(name, value)));
    age.selectedIndex = [2, 1, 3, 0, 2, 1, 2, 0][i];
    check.onchange = () => { age.disabled = !check.checked; };
    li.append(label, age);
    $('#presets').append(li);
    return { preset, check, age };
  });
  const dialog = $('#welcome');
  dialog.addEventListener('close', () => {
    const chores = picks.filter((p) => p.check.checked).map(({ preset, age }) =>
      C.newChore({ ...preset, lastDone: now() - Number(age.value) * preset.every * C.DAY }));
    commit({ ...state, chores }, { instant: true, rebuild: true });
    makeMe(() => photo.open());
  }, { once: true });
  dialog.showModal();
}

// ---- go ----

function draw() {
  const d = new Date(now());
  // The demo keeps your real time of day, so the light doesn't strobe.
  const c = demo ? new Date() : d;
  room.render(seconds(), { hour: c.getHours() + c.getMinutes() / 60, reduced: motion.matches });
}

let lastFrame = 0;
function loop(ms) {
  if (ms - lastFrame > 48) { lastFrame = ms; draw(); } // about 20 fps suits pixel art
  requestAnimationFrame(loop);
}

const known = load();
photo.show(state.view);
buildList();
refresh(true);
requestAnimationFrame(loop);
setInterval(() => refresh(), demo ? 500 : 30_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
// Keep two open tabs in step, so one can't overwrite the other's chores.
addEventListener('storage', (e) => {
  const other = !demo && e.key === KEY && e.newValue && C.parseState(e.newValue);
  if (other) { state = other; photo.show(state.view); buildList(); refresh(); }
});
if (!known) welcome();
else if (!state.me) makeMe();
else if (!demo && state.pausedAt === null) {
  if (state.seenAt && Date.now() - state.seenAt > 12 * C.HOUR && state.care.asleepAt === null) {
    room.act('wave');
    say('You’re back! I was looking for you.');
  }
}
function seen() { if (state.me && !demo) { state = { ...state, seenAt: Date.now() }; save(); } }
seen();
document.addEventListener('visibilitychange', () => { if (document.hidden) seen(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
