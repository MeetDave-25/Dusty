// Paints the room: fixed furniture, the messy spots, the cat, and the light.
import { SPOTS } from './spots.js';
import { drawMe, ME_W, ME_H } from './figure.js';

export const W = 240;
export const H = 160;
const WIPE = 0.75; // seconds

const CAT = {
  o: '#e39a4f', d: '#b96f2e', w: '#fff3dd', k: '#2b2a33', p: '#e88f8f',
};
const SIT = [
  '..o....o......',
  '.ooo..ooo.....',
  '.opoooopo.....',
  '.oooddooo.....',
  '.okooooko.....',
  '.owwppwwo.....',
  '..owwwwo......',
  '..oooooooo....',
  '..owwooddoo...',
  '..owwoooooo...',
  '..owwooddoo...',
  '..ooooooooo...',
  '..wwowwoooo...',
];
const WALK = [
  '.........o..o.',
  '.........oooo.',
  'd.......oopoko',
  'o.......oooowp',
  '.o.oooooooooo.',
  '.oodoodooooo..',
  '..odoodooooo..',
  '..owwwwwwwoo..',
];
const LEGS = [
  ['..oo.....oo...', '..w......w....'],
  ['...oo...oo....', '...w.....w....'],
];
const SLEEP = [
  '....oooooo....',
  '..oodoodoooo..',
  '.oodoodooo.o.o',
  'ooooooooooooo.',
  'oooooooooopooo',
  'ooooooooookkok',
  '.ddooooooowwp.',
  '..oooooooooo..',
];

export function createRoom(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;

  let shown = {};         // spot id -> level on screen
  const wipes = new Map(); // spot id -> { from, start }
  let sparkles = [];
  const cat = { x: 88, y: 131, tx: 88, ty: 131, dir: 1, idle: 12, love: 0 };
  let last = null;
  let hover = null;
  let scene = { photo: false, stand: [120, 146], place: {} };
  let person = null; // { me, mood, asleep, need }
  let act = null; // { kind, start }: start is null until they get there
  const body = { x: 120, y: 146, dir: 0, path: [], homeAt: null, roamAt: 8, dish: 0 };
  const LASTS = { food: 3.6, water: 2.8, wash: 3.6, fun: 3, dance: 2, wave: 2, move: 0 };

  const sleepSpot = () => {
    if (!scene.photo) return [205, 112];
    const at = scene.place.bed;
    return at ? [Math.max(12, Math.min(W - 24, at[0])), Math.max(ME_H, Math.min(H - 2, at[1] + 14))] : scene.stand;
  };
  /** Where they go to do something: a list of points to walk through. */
  function route(kind) {
    const [x, y] = scene.stand;
    if (kind === 'food' || kind === 'water') {
      if (!scene.photo) return [[kind === 'food' ? 66 : 50, 121]];
      const at = scene.place.dishes;
      return at ? [[Math.max(12, Math.min(W - 24, at[0] + (kind === 'food' ? 8 : -8))), y]] : [[x, y]];
    }
    if (kind === 'move') {
      const far = (dx) => [Math.max(14, Math.min(W - 26, x + dx)), y];
      return [far(-55), far(70), far(-55), [x, y]];
    }
    return kind === 'wash' || kind === 'fun' ? [[x, y]] : [];
  }

  function movePerson(dt, t, reduced) {
    if (!person) return;
    if (reduced && body.path.length) { [body.x, body.y] = body.path.at(-1); body.path = []; }
    let step = 52 * dt;
    while (body.path.length && step > 0) {
      const [tx, ty] = body.path[0], dx = tx - body.x, dy = ty - body.y, dist = Math.hypot(dx, dy);
      if (dist <= step) { body.x = tx; body.y = ty; body.path.shift(); step -= dist; } else {
        body.x += (dx / dist) * step; body.y += (dy / dist) * step; step = 0;
      }
      if (Math.abs(dx) > 1) body.dir = Math.sign(dx);
    }
    if (body.path.length) return;
    body.dir = 0;
    if (person.asleep) return;
    if (act) {
      act.start ??= t;
      if (t - act.start > LASTS[act.kind]) { act = null; body.homeAt = t + 0.8; }
    } else if (body.homeAt !== null && t > body.homeAt) {
      body.homeAt = null;
      body.path = [scene.stand];
      body.roamAt = t + 10;
    } else if (!reduced && body.homeAt === null && t > body.roamAt) { // a little stroll now and then
      const [x, y] = scene.stand;
      body.path = [[Math.max(12, Math.min(W - 24, x - 22 + Math.random() * 34)), y]];
      body.roamAt = t + 8 + Math.random() * 10;
    }
  }

  const paint = (c) => (color, x, y, w = 1, h = 1) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const solid = paint(ctx);
  // Soft floor shadows look wrong inside a sticker outline, so photos skip them.
  const p = (color, ...rest) => { if (!scene.photo || !color.startsWith('rgba(40,20,20')) solid(color, ...rest); };

  /** Where a spot is on screen: its box, and how far it moved from its usual place. */
  function placed(spot) {
    if (!scene.photo) return { box: spot.box, dx: 0, dy: 0 };
    const [x, y, w, h] = spot.bare;
    const [cx, cy] = scene.place[spot.id] ?? [x + w / 2, y + h / 2];
    const nx = Math.round(Math.max(0, Math.min(W - w, cx - w / 2)));
    const ny = Math.round(Math.max(0, Math.min(H - h, cy - h / 2)));
    return { box: [nx, ny, w, h], dx: nx - x, dy: ny - y };
  }

  function sprite(rows, x, y, flip) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = CAT[row[i]];
        if (c) p(c, x + (flip ? row.length - 1 - i : i), y + j);
      }
    });
  }

  function shell() {
    p('#7fa99b', 0, 0, W, 102);
    for (let x = 4; x < W; x += 16) p('#76a092', x, 0, 6, 102);
    p('#f0e3c8', 0, 101, W, 4); p('#cdbb97', 0, 105, W, 1);
    p('#bd7f50', 0, 106, W, 54);
    for (let y = 114, r = 0; y < H; y += 11, r++) {
      p('#a86c40', 0, y, W, 1);
      for (let x = (r * 37) % 60; x < W; x += 60) p('#a86c40', x, y - 10, 1, 10);
    }
    // rug
    p('#b5473c', 86, 126, 72, 24); p('#b5473c', 84, 129, 76, 18);
    p('#f0e3c8', 89, 129, 66, 1); p('#f0e3c8', 89, 146, 66, 1);
    for (let x = 94; x < 152; x += 10) { p('#eab54d', x, 137, 4, 2); p('#eab54d', x + 1, 136, 2, 4); }
    // kitchen counter
    p('rgba(40,20,20,.22)', 2, 113, 78, 2);
    p('#eab54d', 2, 76, 76, 37); p('#c98f30', 2, 109, 76, 4);
    for (const x of [5, 30, 55]) { p('#d9a23c', x, 80, 21, 27); p('#f3c869', x, 80, 21, 1); p('#7a4a30', x + 17, 91, 2, 5); }
    p('#fff8e8', 0, 73, 80, 4); p('#cdbb97', 0, 77, 80, 1);
    // hanging lamp
    p('#53321f', 78, 0, 1, 12); p('#d9694f', 74, 12, 9, 3); p('#d9694f', 71, 15, 15, 4); p('#fff0b0', 75, 19, 7, 2);
  }

  function drawSpot(spot, t, env) {
    const now = shown[spot.id] ?? 0;
    const wipe = wipes.get(spot.id);
    const { box: [x, y, w, h], dx, dy } = placed(spot);
    const show = (level) => {
      if (scene.photo && level === 0) return;
      ctx.save(); ctx.translate(dx, dy);
      spot.draw(p, level, t, { ...env, bare: scene.photo });
      ctx.restore();
    };
    if (!wipe) return show(now);
    const k = Math.min(1, (t - wipe.start) / WIPE);
    const edge = Math.round(w * k);
    const half = (level, cx, cw) => {
      if (cw <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(cx, y, cw, h); ctx.clip();
      show(level);
      ctx.restore();
    };
    half(now, x, edge);
    half(wipe.from, x + edge, w - edge);
    if (k < 1) {
      p('rgba(255,255,255,.75)', x + edge - 1, y, 2, h);
      sparkles.push({ x: x + edge, y: y + Math.random() * h, vx: 10 + Math.random() * 20, vy: -14 - Math.random() * 16, born: t });
    } else wipes.delete(spot.id);
  }

  function moveCat(dt, reduced) {
    const dx = cat.tx - cat.x, dy = cat.ty - cat.y, dist = Math.hypot(dx, dy);
    cat.love = Math.max(0, cat.love - dt);
    if (dist < 1 || reduced) { cat.x = cat.tx; cat.y = cat.ty; cat.idle += dt; return; }
    const step = Math.min(dist, 34 * dt);
    cat.x += (dx / dist) * step; cat.y += (dy / dist) * step;
    if (Math.abs(dx) > 1) cat.dir = Math.sign(dx);
    cat.idle = 0;
  }

  function drawCat(t, night) {
    const x = Math.round(cat.x), y = Math.round(cat.y);
    p('rgba(40,20,20,.25)', x + 1, y + 13, 12, 1);
    if (cat.idle === 0) {
      sprite([...WALK, ...LEGS[Math.floor(t * 7) % 2]], x, y + 3, cat.dir < 0);
    } else if (cat.idle > (night ? 5 : 14) && !cat.love) {
      sprite(SLEEP, x, y + 5 + (Math.sin(t * 1.6) > 0.5 ? 1 : 0));
      const z = (t * 0.6) % 1;
      const zx = x + 14 + Math.round(z * 4), zy = y - Math.round(z * 7);
      p('#fff8e8', zx, zy, 3, 1); p('#fff8e8', zx + 1, zy + 1); p('#fff8e8', zx, zy + 2, 3, 1);
    } else {
      sprite(SIT, x, y);
      if (t % 4 < 0.18 || cat.love) { p(CAT.o, x + 2, y + 4); p(CAT.o, x + 7, y + 4); p(CAT.d, x + 2, y + 5); p(CAT.d, x + 7, y + 5); }
      const s = Math.sin(t * 2) > 0 ? 0 : 1; // tail
      p(CAT.o, x + 11, y + 10, 2, 2); p(CAT.d, x + 12 + s, y + 7, 2, 4);
    }
    if (cat.love) {
      const up = Math.round((1.6 - cat.love) * 7);
      const hx = x + 2, hy = y - 5 - up;
      p('#e8504a', hx, hy, 2, 2); p('#e8504a', hx + 3, hy, 2, 2); p('#e8504a', hx, hy + 1, 5, 2); p('#e8504a', hx + 1, hy + 3, 3, 1); p('#e8504a', hx + 2, hy + 4);
    }
  }

  // White edge around everything drawn so far, so it reads as stickers on a photo.
  const edge = document.createElement('canvas');
  edge.width = W;
  edge.height = H;
  const edgeCtx = edge.getContext('2d');
  function outline() {
    edgeCtx.globalCompositeOperation = 'copy';
    edgeCtx.drawImage(canvas, 0, 0);
    edgeCtx.globalCompositeOperation = 'source-in';
    edgeCtx.fillStyle = '#fff';
    edgeCtx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.drawImage(edge, x, y);
    ctx.restore();
  }

  function drawPerson(t, still) {
    const walking = body.path.length > 0;
    const busy = act && act.start !== null;
    drawMe(p, person.me, Math.round(body.x), Math.round(body.y), {
      ...person, asleep: person.asleep && !walking, dir: body.dir, dish: body.dish, t: still,
      act: walking ? 'walk' : busy ? act.kind : null, age: busy ? t - act.start : 0,
    });
  }

  // The light is painted on its own layer, then multiplied over the room once.
  const shade = document.createElement('canvas');
  shade.width = W;
  shade.height = H;
  const shadeCtx = shade.getContext('2d');
  const s = paint(shadeCtx);

  function light(hour) {
    const night = hour < 5.5 || hour >= 20;
    const dusk = !night && (hour < 7 || hour >= 17.5);
    if (!night && !dusk) return;
    s(night ? '#6f74b8' : '#ffe2cc', 0, 0, W, H);
    if (night) { // stepped circles keep the lamp glow looking like pixels
      for (const [r, c] of [[150, '#8d86b4'], [112, '#b39dac'], [78, '#d9b89f'], [46, '#f6d9a4']]) {
        for (let y = -r; y <= r; y += 2) {
          const half = Math.round(Math.sqrt(r * r - y * y) / 2) * 2;
          s(c, 78 - half, 22 + y, half * 2, 2);
        }
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(shade, 0, 0);
    ctx.restore();
    if (night) p('#fff6cf', 75, 19, 7, 2);
  }

  return {
    /** { photo, stand: [x, y] of the character's feet, place: { spotId: [x, y] } } */
    setScene(next) {
      const [x, y] = next.stand;
      const moved = scene.photo !== next.photo || scene.stand[0] !== x || scene.stand[1] !== y;
      scene = next.photo
        ? { ...next, stand: [Math.max(12, Math.min(W - 24, Math.round(x))), Math.max(ME_H + 16, Math.min(H - 2, Math.round(y)))] }
        : { photo: false, stand: [120, 146], place: {} };
      if (moved) {
        cat.x = cat.tx = scene.photo ? Math.max(2, scene.stand[0] - 32) : 88;
        cat.y = cat.ty = scene.photo ? scene.stand[1] - 14 : 131;
        [body.x, body.y] = person?.asleep ? sleepSpot() : scene.stand;
        body.path = [];
        act = null;
      }
    },
    setPerson(next) {
      if (!person && next?.asleep) [body.x, body.y] = sleepSpot(); // already in bed when the page opens
      else if (next?.asleep && !person.asleep) { act = null; body.path = [sleepSpot()]; }
      else if (person?.asleep && next && !next.asleep) body.path = [scene.stand];
      person = next;
    },
    /** Walk to the right place, then do it. */
    act(kind) {
      act = { kind, start: null };
      body.path = kind === 'wave' && body.path.length ? body.path : route(kind);
      body.homeAt = null;
      if (kind === 'food') body.dish++;
    },
    /** Set mess levels. A spot that got cleaner is wiped, unless `instant`. */
    setLevels(levels, t, instant = false) {
      for (const s of SPOTS) {
        const next = levels[s.id] ?? 0, prev = shown[s.id] ?? 0;
        if (next < prev && !instant) wipes.set(s.id, { from: prev, start: t });
        shown[s.id] = next;
      }
    },
    sendCatTo(spotId) {
      const [x, , w] = placed(SPOTS.find((s) => s.id === spotId)).box;
      const [lo, hi] = scene.photo ? [2, W - 18] : [60, 200];
      cat.tx = Math.max(lo, Math.min(hi, Math.round(x + w / 2 - 7)));
      cat.ty = scene.photo ? scene.stand[1] - 14 : 124 + (cat.tx % 9);
    },
    petCat() { cat.love = 1.6; cat.idle = 0.01; },
    setHover(id) { hover = id; },
    /** What is at room pixel (x, y)? Returns 'cat', 'me', a spot id, or null. */
    hit(x, y) {
      if (x >= cat.x - 1 && x <= cat.x + 15 && y >= cat.y - 1 && y <= cat.y + 14) return 'cat';
      const { x: mx, y: my } = body;
      if (person && Math.abs(x - mx) <= ME_W / 2 && y > my - ME_H && y <= my) return 'me';
      const found = [...SPOTS].reverse().find((s) => {
        const [bx, by, bw, bh] = placed(s).box;
        return x >= bx && x < bx + bw && y >= by && y < by + bh;
      });
      if (!found && !scene.photo && x < 80 && y >= 73 && y < 113) return 'dishes'; // the kitchen cupboards
      return found?.id ?? null;
    },
    render(t, env) {
      const dt = last === null ? 0 : Math.min(0.2, Math.max(0, t - last));
      last = t;
      const still = env.reduced ? 0 : t;
      if (env.reduced) wipes.clear();
      moveCat(dt, env.reduced);
      movePerson(dt, t, env.reduced);
      const spots = (list) => { for (const s of list) drawSpot(s, wipes.has(s.id) ? t : still, env); };
      if (scene.photo) { ctx.clearRect(0, 0, W, H); spots(SPOTS.filter((s) => !s.soft)); } else { shell(); spots(SPOTS.filter((s) => !s.foot)); }
      const actors = [[cat.y + 14, () => drawCat(still, env.hour < 5.5 || env.hour >= 20)]];
      if (!scene.photo) for (const s of SPOTS) if (s.foot) actors.push([s.foot, () => spots([s])]);
      if (person) actors.push([body.y, () => drawPerson(t, still)]);
      actors.sort((a, b) => a[0] - b[0]).forEach(([, paintActor]) => paintActor());
      if (scene.photo) { outline(); spots(SPOTS.filter((s) => s.soft)); } else light(env.hour);
      sparkles = sparkles.filter((s) => t - s.born < 0.7);
      for (const s of sparkles) {
        const a = t - s.born, x = Math.round(s.x + s.vx * a), y = Math.round(s.y + s.vy * a + 40 * a * a);
        p('#fff6cf', x, y);
        if (a < 0.35) { p('#fff6cf', x - 1, y); p('#fff6cf', x + 1, y); p('#fff6cf', x, y - 1); p('#fff6cf', x, y + 1); }
      }
      if (hover) {
        const [x, y, w, h] = placed(SPOTS.find((s) => s.id === hover)).box, c = '#fff8e8';
        for (const [cx, dx] of [[x, 0], [x + w - 5, 4]]) for (const [cy, dy] of [[y, 0], [y + h - 5, 4]]) {
          p(c, cx, cy + dy, 5, 1); p(c, cx + dx, cy, 1, 5);
        }
      }
    },
  };
}
