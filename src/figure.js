// Your character, drawn from the choices made in the character maker.

export const LOOKS = {
  skin: { label: 'Skin', colors: { '#fbdcc4': 'Porcelain', '#f0c09a': 'Light', '#d99f6c': 'Tan', '#b97a4b': 'Brown', '#8d5733': 'Deep brown', '#5f3a25': 'Dark' } },
  hair: { label: 'Hair', styles: { short: 'Short', long: 'Long', curly: 'Curly', bun: 'Bun', buzz: 'Buzz cut', bald: 'Bald', scarf: 'Headscarf', turban: 'Turban' } },
  hairColor: { label: 'Hair or headwear colour', colors: { '#2a2228': 'Black', '#5a3825': 'Brown', '#a35a2a': 'Ginger', '#e3b75c': 'Blond', '#b9b6bd': 'Grey', '#d86f9a': 'Pink', '#3f7fae': 'Blue' } },
  glasses: { label: 'Glasses', styles: { none: 'None', round: 'Glasses', shades: 'Sunglasses' } },
  beard: { label: 'Beard', styles: { none: 'None', moustache: 'Moustache', stubble: 'Stubble', full: 'Full beard' } },
  top: { label: 'Top', styles: { tee: 'T-shirt', shirt: 'Shirt', hoodie: 'Hoodie', kurta: 'Kurta', dress: 'Dress' } },
  topColor: { label: 'Top colour', colors: { '#d9694f': 'Red', '#eab54d': 'Yellow', '#5e9a6b': 'Green', '#3f7d9c': 'Blue', '#8a6bb0': 'Purple', '#f5ead2': 'Cream', '#3c3f4d': 'Charcoal' } },
  bottom: { label: 'Bottoms', styles: { trousers: 'Trousers', shorts: 'Shorts', skirt: 'Skirt' } },
  bottomColor: { label: 'Bottoms colour', colors: { '#33506e': 'Denim', '#2f3038': 'Black', '#a88a5e': 'Khaki', '#7a4a30': 'Brown', '#f5ead2': 'Cream', '#b5473c': 'Red' } },
};
const choices = (part) => Object.keys(part.colors ?? part.styles);

export const DEFAULT_ME = {
  name: 'Tiny me', skin: '#d99f6c', hair: 'short', hairColor: '#2a2228', glasses: 'none', beard: 'none',
  top: 'hoodie', topColor: '#eab54d', bottom: 'trousers', bottomColor: '#33506e',
};

export function randomLook(name) {
  const me = { name };
  for (const [key, part] of Object.entries(LOOKS)) {
    const all = choices(part);
    me[key] = all[Math.floor(Math.random() * all.length)];
  }
  return me;
}

export function parseMe(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const me = { ...DEFAULT_ME };
  if (typeof raw.name === 'string' && raw.name.trim()) me.name = raw.name.trim().slice(0, 20);
  for (const [key, part] of Object.entries(LOOKS)) if (choices(part).includes(raw[key])) me[key] = raw[key];
  return me;
}

/** 9 x 9 pictures for needs, used in thought bubbles and on buttons. */
export const ICONS = {
  food: (p, x, y) => { p('#d9694f', x, y + 4, 9, 2); p('#d9694f', x + 1, y + 6, 7, 2); p('#a8483a', x + 2, y + 8, 5, 1); p('#e0a92e', x + 1, y + 3, 7, 1); p('#93a3a6', x + 3, y); p('#93a3a6', x + 5, y + 1); p('#93a3a6', x + 3, y + 1); },
  water: (p, x, y) => { p('#3f8fc4', x + 4, y, 1, 2); p('#3f8fc4', x + 3, y + 2, 3, 2); p('#3f8fc4', x + 2, y + 4, 5, 4); p('#3f8fc4', x + 3, y + 8, 3, 1); p('#a9dcf2', x + 3, y + 5, 1, 2); },
  wash: (p, x, y) => { p('#5aa9cf', x + 1, y + 3, 5, 5); p('#5aa9cf', x, y + 4, 7, 3); p('#dff3fb', x + 1, y + 4, 2, 2); p('#86c4e0', x + 6, y, 3, 3); p('#86c4e0', x + 2, y, 2, 2); },
  move: (p, x, y) => { p('#c8443a', x, y + 2, 4, 5); p('#c8443a', x + 4, y + 4, 4, 3); p('#eebfb0', x + 4, y + 4, 2, 1); p('#4b5560', x, y + 7, 9, 1); },
  fun: (p, x, y) => { p('#e8504a', x + 1, y + 1, 3, 3); p('#e8504a', x + 5, y + 1, 3, 3); p('#e8504a', x, y + 2, 9, 2); p('#e8504a', x + 1, y + 4, 7, 1); p('#e8504a', x + 2, y + 5, 5, 1); p('#e8504a', x + 3, y + 6, 3, 1); p('#e8504a', x + 4, y + 7); },
  sleep: (p, x, y) => { p('#7f74bd', x + 2, y, 4, 9); p('#7f74bd', x + 1, y + 1, 3, 7); p('#7f74bd', x, y + 3, 3, 3); p('#7f74bd', x + 5, y + 7, 3, 1); p('#7f74bd', x + 5, y + 6, 2, 1); },
};

/** Things to eat, held up to the mouth at height `b`. */
const FOODS = [
  (q, b) => { q('#c8443a', 11, b, 6, 5); q('#e8776a', 12, b + 1, 1, 2); q('#5e9a6b', 14, b - 1, 2, 1); }, // apple
  (q, b, beat) => { q('#fff8e8', 8, b + 2, 9, 2); q('#3f7d9c', 8, b + 3, 9, 3); q('#336a86', 10, b + 6, 5, 1); q('#93a3a6', 14 - beat, b - 1, 1, 4); }, // rice bowl
  (q, b) => { q('#d9a05b', 9, b + 1, 8, 2); q('#5e9a6b', 9, b + 3, 8, 1); q('#d9694f', 9, b + 4, 8, 1); q('#d9a05b', 9, b + 5, 8, 2); }, // sandwich
  (q, b) => { q('#e0a92e', 10, b, 7, 2); q('#e0a92e', 11, b + 2, 5, 2); q('#e0a92e', 12, b + 4, 3, 2); q('#c8443a', 12, b + 1, 2, 1); q('#c8443a', 13, b + 3); }, // pizza
];

export const ME_W = 22;
export const ME_H = 42;

/**
 * Draw the character with its feet centred on (cx, feet).
 * opts: { mood, asleep, act, age, need, t }. `act` is what they are busy with,
 * `age` how many seconds ago it started, `dir` where they look (-1, 0, 1) and
 * `dish` which of the FOODS they are eating.
 */
export function drawMe(p, me, cx, feet, { mood = 'happy', asleep = false, act = null, age = 0, need = null, dir = 0, dish = 0, t = 0 } = {}) {
  const beat = Math.floor(t * 5) % 2;
  const lively = act === 'dance' || act === 'fun';
  const hop = lively ? beat * 2 : 0;
  const x = cx - 11, y = feet - ME_H - hop;
  const breath = !lively && Math.sin(t * 1.8) > 0.4 ? 1 : 0;
  const q = (c, a, b, w = 1, h = 1) => p(c, x + a, y + b, w, h);
  const headY = asleep ? 17 : breath;
  const hd = (c, a, b, w = 1, h = 1) => q(c, a, b + headY, w, h);
  const { skin, hairColor: hair, topColor: top, bottomColor: bottom } = me;
  const shade = 'rgba(30,15,30,.16)';

  p('rgba(40,20,20,.25)', cx - 9, feet - 1, 18, 2);

  // hair behind the head and shoulders
  if (me.hair === 'long') hd(hair, 2, 5, 18, 17);
  if (me.hair === 'scarf') { hd(hair, 3, 5, 16, 14); hd(hair, 14, 17, 5, 8); }

  if (asleep) {
    q('#3f7d9c', 0, 34, 22, 8); q('#3f7d9c', 2, 31, 18, 4); q('#5596b3', 2, 31, 18, 2);
    q('#f0c95e', 5, 37, 2, 2); q('#f0c95e', 13, 36, 2, 2); q('#f0c95e', 17, 39, 2, 2);
  } else {
    const walking = act === 'walk' || act === 'move';
    const step = walking ? beat * 2 : 0;
    // legs
    const bare = me.bottom !== 'trousers' || me.top === 'dress';
    if (act !== 'wash') [[6, step], [12, walking ? 2 - beat * 2 : 0]].forEach(([a, up]) => {
      q(bare ? skin : bottom, a, 29, 4, 10 - up);
      if (me.bottom === 'shorts' && me.top !== 'dress') q(bottom, a, 29, 4, 5);
      q('#3a3340', a - (a < 10 ? 1 : 0), 39 - up, 5, 3);
    });
    if (me.top !== 'dress') { q(bottom, 6, 28, 10, 3); if (me.bottom === 'skirt') { q(bottom, 5, 29, 12, 3); q(bottom, 4, 32, 14, 3); } }
    // torso
    q(skin, 9, 16, 4, 3);
    q(top, 5, 18, 12, 11); q(shade, 14, 18, 3, 11);
    if (me.top === 'tee') q(skin, 9, 18, 4, 1);
    if (me.top === 'shirt') { q('#fff8e8', 8, 18, 6, 1); q('#fff8e8', 9, 19, 4, 1); [21, 24, 27].forEach((b) => q('#fff8e8', 11, b)); }
    if (me.top === 'hoodie') { q(shade, 6, 17, 10, 2); q('#fff8e8', 9, 19, 1, 3); q('#fff8e8', 12, 19, 1, 3); q(shade, 7, 24, 8, 3); }
    if (me.top === 'kurta') { q(top, 5, 28, 12, 7); q(shade, 14, 28, 3, 7); q('#f0c95e', 10, 18, 2, 7); q('#f0c95e', 5, 34, 12, 1); }
    if (me.top === 'dress') { q(top, 4, 28, 14, 4); q(top, 3, 32, 16, 3); q(shade, 4, 28, 14, 1); }
    // arms
    const sleeve = me.top === 'tee' || me.top === 'dress' ? 4 : 8;
    const arm = (a, up) => {
      if (up) { q(skin, a, 9, 2, 3); q(sleeve > 4 ? top : skin, a, 12, 2, 4); q(top, a + (a < 10 ? 1 : -1), 16, 2, 4); } else { q(skin, a, 18, 2, 10); q(top, a, 18, 2, sleeve); }
    };
    q(shade, 5, 19, 1, 9); // keeps the arm apart from the body
    const waving = act === 'wave';
    arm(3 - (lively ? 2 : 0), lively);
    arm(17 + (lively || waving ? 2 : 0), lively || waving);
  }

  // head
  hd(skin, 4, 4, 14, 12); hd(skin, 3, 7, 16, 6);
  const dark = '#2b2028';
  const blink = asleep || t % 3.7 < 0.15;
  const chewing = act === 'food' && beat;
  if (blink || act === 'water' || act === 'fun') { hd(dark, 6, 11, 3, 1); hd(dark, 13, 11, 3, 1); } else { hd(dark, 7 + dir, 9, 2, 3); hd(dark, 13 + dir, 9, 2, 3); hd('#fff', 7 + dir, 9); hd('#fff', 13 + dir, 9); }
  if (mood === 'low' && !asleep && !act) { hd(dark, 6, 8, 2, 1); hd(dark, 14, 8, 2, 1); }
  hd('rgba(230,90,90,.4)', 5, 12, 2, 1); hd('rgba(230,90,90,.4)', 15, 12, 2, 1);

  if (me.beard === 'stubble') hd('rgba(40,25,30,.25)', 5, 13, 12, 3);
  if (me.beard === 'full') { hd(hair, 4, 12, 2, 4); hd(hair, 16, 12, 2, 4); hd(hair, 5, 14, 12, 4); hd(hair, 8, 12, 6, 2); }
  if (me.beard === 'moustache') hd(hair, 8, 12, 6, 1);
  const lip = me.beard === 'full' ? '#f0b0a0' : '#7a2f35';
  if (chewing) hd(lip, 10, 13, 2, 2);
  else if (asleep) hd(lip, 10, 14, 2, 1);
  else if (act || mood === 'happy') { hd(lip, 9, 13); hd(lip, 12, 13); hd(lip, 10, 14, 2, 1); } else if (mood === 'ok') hd(lip, 9, 14, 4, 1);
  else { hd(lip, 10, 13, 2, 1); hd(lip, 9, 14); hd(lip, 12, 14); }

  if (me.glasses === 'round' && !asleep) {
    for (const a of [5, 12]) { hd('#3a3340', a, 8, 5, 1); hd('#3a3340', a, 12, 5, 1); hd('#3a3340', a, 9, 1, 3); hd('#3a3340', a + 4, 9, 1, 3); }
    hd('#3a3340', 10, 9, 2, 1);
  }
  if (me.glasses === 'shades' && !asleep) { hd('#23202a', 5, 9, 5, 3); hd('#23202a', 12, 9, 5, 3); hd('#23202a', 4, 9, 14, 1); hd('#6d7a99', 6, 10); hd('#6d7a99', 13, 10); }

  // hair in front
  const cap = () => { hd(hair, 5, 1, 12, 2); hd(hair, 4, 2, 14, 4); hd(hair, 3, 4, 2, 6); hd(hair, 17, 4, 2, 6); };
  if (me.hair === 'short') { cap(); hd(hair, 6, 6, 5, 1); hd(hair, 13, 6, 3, 1); }
  if (me.hair === 'long') { cap(); hd(hair, 2, 5, 2, 15); hd(hair, 18, 5, 2, 15); hd(hair, 5, 6, 6, 1); }
  if (me.hair === 'bun') { cap(); hd(hair, 8, -3, 6, 4); hd(hair, 7, -2, 8, 2); }
  if (me.hair === 'buzz') { hd(hair, 5, 3, 12, 2); hd(hair, 4, 4, 14, 1); hd(hair, 3, 5, 1, 4); hd(hair, 18, 5, 1, 4); }
  if (me.hair === 'curly') { hd(hair, 3, 0, 16, 6); hd(hair, 5, -1, 4, 1); hd(hair, 12, -1, 4, 1); hd(hair, 1, 3, 3, 9); hd(hair, 18, 3, 3, 9); hd(hair, 5, 6, 2, 1); hd(hair, 9, 6, 3, 1); hd(hair, 14, 6, 2, 1); }
  if (me.hair === 'scarf') { hd(hair, 5, 1, 12, 2); hd(hair, 3, 2, 16, 4); hd(hair, 2, 4, 3, 13); hd(hair, 17, 4, 3, 13); hd(hair, 4, 16, 14, 3); hd(shade, 4, 6, 14, 1); }
  if (me.hair === 'turban') { hd(hair, 5, -2, 12, 2); hd(hair, 3, 0, 16, 6); hd(hair, 2, 2, 18, 3); for (let i = 0; i < 6; i++) { hd(shade, 5 + i * 2, 5 - i, 2, 1); hd(shade, 9 + i, i - 1, 2, 1); } }

  // props
  if (act === 'food') { q(skin, 15, 15, 4, 2); FOODS[dish % FOODS.length](q, 12 + headY, beat); }
  if (act === 'water') { q(skin, 15, 15, 4, 2); q('#cfeaf4', 12, 11 + headY, 5, 6); q('#5fb2dc', 12, 13 + headY, 5, Math.max(0, 4 - Math.floor(age * 1.5))); }
  if (act === 'wash') {
    q('#fff8e8', -4, 27, 30, 2); q('#f0e3c8', -3, 29, 28, 9); q('#fff8e8', -3, 29, 6, 9); q('#cdbb97', -1, 38, 3, 3); q('#cdbb97', 20, 38, 3, 3);
    q('#dff3fb', -1, 25, 7, 2); q('#fff', 4, 24, 6, 3); q('#dff3fb', 13, 25, 9, 2);
    for (let i = 0; i < 12; i++) {
      const a = (i * 7.3) % 24 - 1, b = 38 - ((age * 14 + i * 9) % 42), s = 2 + (i % 3);
      q('#bfe6f5', Math.round(a), Math.round(b), s, s); q('#fff', Math.round(a), Math.round(b));
    }
  }
  if (act === 'fun') for (let i = 0; i < 3; i++) { const b = -3 - ((age * 10 + i * 6) % 16); q('#e8504a', 1 + i * 8, Math.round(b), 3, 2); q('#e8504a', 2 + i * 8, Math.round(b) + 2); }
  if (asleep) {
    const z = (t * 0.5) % 1, a = 18 + Math.round(z * 4), b = 14 - Math.round(z * 9);
    q('#fff8e8', a, b, 4, 1); q('#fff8e8', a + 2, b + 1); q('#fff8e8', a + 1, b + 2); q('#fff8e8', a, b + 3, 4, 1);
  }
  if (need && !asleep && !act) {
    const b = -14 + (Math.sin(t * 2) > 0 ? 1 : 0);
    q('#fff', 18, b, 13, 15); q('#fff', 17, b + 1, 15, 13); q('#fff', 17, b + 15, 3, 2); q('#fff', 15, b + 18, 2, 2);
    ICONS[need](p, x + 20, y + b + 3);
  }
}
