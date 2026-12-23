// Everything in the room that can get messy.
//
// A spot is { id, label, box: [x, y, w, h], draw(p, level, t, env) }.
//   p      paint function: p(color, x, y, w = 1, h = 1), in room pixels (240 x 160)
//   level  0 clean, 1 starting to show, 2 due, 3 properly messy
//   t      seconds, for small animations
//   env    { hour, reduced, bare } hour is 0-24, reduced means no motion.
//          bare means "on a photo": draw only the mess, not the furniture.
// `bare: [x, y, w, h]` is the area the mess fills when env.bare is set.
// `soft: true` skips the white sticker outline on photos.
// Keep all drawing inside `box`: it is also the click target and the area
// that gets wiped clean. Spots are painted in array order, back to front.

const wave = (t, speed, size = 1) => Math.round(Math.sin(t * speed) * size);

function flies(p, t, x, y, n) {
  for (let i = 0; i < n; i++) {
    p('#2b2a33', Math.round(x + Math.sin(t * 2.1 + i * 2.4) * 8), Math.round(y + Math.cos(t * 3.3 + i * 1.7) * 3));
  }
}

function bunny(p, x, y, big) {
  const w = big ? 11 : 8, h = big ? 8 : 6;
  p('#8d8794', x + 1, y + 1, w - 2, h - 1);
  p('#a9a3b0', x, y + 2, w, h - 3);
  p('#a9a3b0', x + 2, y, w - 4, h - 1);
  p('#c4bfca', x + 2, y + 1, w - 6, 2);
  p('#a9a3b0', x - 1, y + 3); p('#a9a3b0', x + w, y + 2); p('#a9a3b0', x + 3, y - 1);
  p('#2b2a33', x + (big ? 3 : 2), y + 3, 1, 2);
  p('#2b2a33', x + (big ? 7 : 5), y + 3, 1, 2);
}

const floor = {
  id: 'floor', label: 'Dust bunnies', box: [58, 113, 118, 45], bare: [64, 115, 112, 42],
  draw(p, lv, t) {
    const spots = [[[66, 146, 0]], [[66, 146, 1], [128, 148, 0], [150, 128, 0]],
      [[66, 145, 1], [128, 147, 1], [150, 127, 1], [84, 118, 0], [108, 150, 0], [163, 147, 1]]][lv - 1] ?? [];
    spots.forEach(([x, y, big], i) => {
      const hop = Math.max(0, Math.sin(t * 2.5 + i * 1.9)) > 0.93 ? 1 : 0;
      p('rgba(40,20,20,.22)', x, y + (big ? 8 : 6), big ? 11 : 8, 1);
      bunny(p, x, y - hop, big);
    });
    if (lv > 1) [[76, 152], [118, 146], [146, 140], [98, 153], [140, 120]].forEach(([x, y]) => p('#8d8794', x, y, 2, 1));
  },
};

function sky(hour) {
  if (hour < 5.5 || hour >= 20) return ['#1b2145', '#262f5e', '#34407a'];
  if (hour < 8) return ['#7f8fc9', '#e8a7a1', '#f7d08a'];
  if (hour < 17) return ['#6fb7e0', '#93cdea', '#c0e4ef'];
  return ['#6a5a9e', '#e0786a', '#f6b565'];
}

const windowSpot = {
  id: 'window', label: 'Window', box: [92, 14, 54, 44], bare: [97, 19, 44, 32], soft: true,
  draw(p, lv, t, env) {
    if (!env.bare) this.view(p, t, env);
    this.grime(p, lv);
    if (env.bare) return;
    p('#f5ead2', 118, 19, 2, 32); p('#f5ead2', 97, 33, 44, 2);
    p('#fff8e8', 92, 53, 54, 3); p('#cdbb97', 92, 56, 54, 1);
  },
  view(p, t, env) {
    const [a, b, c] = sky(env.hour), night = env.hour < 5.5 || env.hour >= 20;
    p('#f5ead2', 94, 16, 50, 38);
    p(a, 97, 19, 44, 11); p(b, 97, 30, 44, 11); p(c, 97, 41, 44, 10);
    if (night) {
      [[102, 23], [111, 28], [125, 34], [136, 40], [106, 37]].forEach(([x, y], i) => {
        if (Math.sin(t * 1.3 + i * 2) > -0.7) p('#fdf6d8', x, y);
      });
      p('#fdf0c4', 128, 22, 6, 8); p('#fdf0c4', 127, 23, 8, 6); p(a, 127, 22, 4, 5);
    } else {
      const y = env.hour < 8 || env.hour >= 17 ? 35 : 22;
      p('#fff0b0', 127, y, 6, 8); p('#fff0b0', 126, y + 1, 8, 6);
      const x = 97 + Math.floor((t * 0.8) % 34);
      p('#fff9ec', x, 27, 9, 2); p('#fff9ec', x + 2, 25, 4, 2);
    }
    p(night ? '#1d3a3c' : '#5e9a6b', 97, 46, 44, 5);
    p(night ? '#1d3a3c' : '#5e9a6b', 103, 44, 12, 2);
    p(night ? '#16302f' : '#4a8259', 124, 42, 5, 5); p(night ? '#16302f' : '#4a8259', 122, 44, 9, 4);
  },
  grime(p, lv) {
    if (lv > 0) {
      const g = ['rgba(176,164,134,.45)', 'rgba(166,150,116,.6)', 'rgba(150,132,98,.78)'][lv - 1];
      p(g, 97, 19, 9, 5); p(g, 97, 24, 4, 5); p(g, 133, 46, 8, 5); p(g, 137, 41, 4, 5);
      if (lv > 1) {
        p(g, 106, 19, 14, 3); p(g, 122, 45, 11, 6); p(g, 97, 40, 7, 11); p(g, 132, 19, 9, 6);
        p(g, 108, 28, 8, 3); p(g, 126, 34, 5, 6);
      }
      if (lv > 2) {
        p('rgba(150,132,98,.5)', 97, 19, 44, 32);
        const k = 'rgba(235,246,240,.85)'; // a face drawn in the dirt
        p(k, 104, 29, 2, 3); p(k, 111, 29, 2, 3);
        p(k, 102, 37, 2, 1); p(k, 104, 36, 9, 1); p(k, 113, 37, 2, 1);
      }
    }
  },
};

const notes = {
  id: 'notes', label: 'Corkboard', box: [16, 8, 50, 38], bare: [21, 14, 39, 26],
  draw(p, lv, t, env) {
    if (!env.bare) { p('#7a4a30', 18, 11, 46, 32); p('#c99a63', 20, 13, 42, 28); }
    if (!env.bare) [[24, 17], [35, 35], [55, 20], [48, 37], [29, 28]].forEach(([x, y]) => p('#b38450', x, y, 2, 1));
    const all = [['#ffe07a', 24, 17], ['#ff9f8c', 44, 18], ['#a6dcc4', 34, 27], ['#ffe07a', 50, 28], ['#b9c5f5', 22, 29], ['#ff9f8c', 34, 15]];
    all.slice(0, [0, 1, 3, 6][lv]).forEach(([c, x, y], i) => {
      const flap = lv === 3 && Math.sin(t * 2 + i) > 0.8 ? 1 : 0;
      p('rgba(60,30,10,.3)', x + 1, y + 1, 9, 10); p(c, x, y, 9, 10 - flap);
      p('#5b4a4a', x + 2, y + 3, 5, 1); p('#5b4a4a', x + 2, y + 5, 4, 1); p('#c8443a', x + 4, y, 1, 1);
    });
  },
};

const dusting = {
  id: 'dusting', label: 'Shelf', box: [164, 0, 76, 50], bare: [209, 0, 31, 32], soft: true,
  draw(p, lv, t, env) {
    if (!env.bare) this.shelf(p, lv);
    if (lv) this.web(p, lv, t, env.bare ? '#77738a' : 'rgba(244,244,250,.72)');
  },
  shelf(p, lv) {
    p('#6e4530', 172, 42, 54, 3); p('#53321f', 176, 45, 2, 4); p('#53321f', 220, 45, 2, 4);
    [['#c8443a', 176, 4, 14], ['#33658a', 180, 5, 12], ['#eab54d', 185, 3, 15], ['#5e9a6b', 188, 4, 11], ['#f0e3c8', 192, 4, 13]]
      .forEach(([c, x, w, h]) => { p(c, x, 42 - h, w, h); p('rgba(255,255,255,.35)', x + 1, 42 - h + 2, w - 2, 1); });
    p('#f5ead2', 203, 32, 10, 10); p('#7fb3a8', 204, 33, 8, 8); p('#d9694f', 206, 37, 4, 4); // little picture
    p('#d58a5c', 217, 37, 6, 5); p('#5e9a6b', 218, 33, 4, 4); p('#7fbf7f', 219, 32, 2, 3);
    if (lv > 1) {
      const d = '#bdb6c2';
      p(d, 172, 41, 54, 1); p(d, 176, 27, 4, 1); p(d, 185, 26, 3, 1); p(d, 203, 31, 10, 1); p(d, 192, 28, 4, 1);
    }
    if (lv > 2) { p('#bdb6c2', 196, 40, 7, 2); p('#bdb6c2', 213, 40, 4, 2); }
  },
  web(p, lv, t, w) {
    const size = [0, 13, 21, 30][lv];
    for (let i = 0; i < size; i++) {
      p(w, 239 - i, 0); p(w, 239, i);
      if (i < size * 0.72) p(w, 239 - i, i);
      if (i < size * 0.9) { p(w, 239 - i, Math.floor(i * 0.42)); p(w, 239 - Math.floor(i * 0.42), i); }
    }
    for (let r = 6; r < size; r += 6) for (let i = 0; i <= r; i++) if (i + r < size * 1.5) p(w, 239 - i, r - Math.floor(i * 0.35));
    if (lv > 2) {
      const y = 20 + wave(t, 0.9, 5);
      p(w, 231, 5, 1, y - 5);
      p('#2b2a33', 229, y, 5, 4); p('#fff', 230, y + 1); p('#fff', 232, y + 1);
      p('#2b2a33', 227, y + 1, 9, 1); p('#2b2a33', 227, y + 3, 9, 1);
      p('#2b2a33', 227, y + 4); p('#2b2a33', 235, y + 4);
    }
  },
};

const plate = (p, x, y, c = '#f7f2e6') => { p(c, x, y, 16, 2); p('#b9c4c6', x + 2, y + 2, 12, 1); };

const dishes = {
  id: 'dishes', label: 'Dishes', box: [4, 47, 78, 27], bare: [4, 47, 74, 25],
  draw(p, lv, t, env) {
    if (!env.bare) {
      p('#a8b6ba', 22, 60, 2, 11); p('#a8b6ba', 22, 59, 9, 2); p('#a8b6ba', 29, 61, 2, 3); // tap
      p('#8b9a9f', 14, 71, 24, 2);
    }
    if (lv === 0) { // drying rack
      p('#8b9a9f', 50, 69, 24, 1); p('#8b9a9f', 50, 65, 1, 5); p('#8b9a9f', 73, 65, 1, 5);
      p('#f7f2e6', 54, 60, 3, 9); p('#d7e6e4', 60, 60, 3, 9); p('#f7f2e6', 66, 60, 3, 9);
      return;
    }
    const tilt = lv === 3 ? wave(t, 1.6) : 0;
    const n = [0, 2, 4, 6][lv];
    for (let i = 0; i < n; i++) plate(p, 45 + (i % 2) + (i > 3 ? tilt : 0), 69 - i * 3, i % 3 === 1 ? '#9ec4cf' : '#f7f2e6');
    p('#d9694f', 66, 65, 7, 7); p('#d9694f', 73, 67, 2, 3); p('#8f3b2c', 67, 65, 5, 1); // mug
    if (lv > 1) {
      p('#4b5560', 9, 64, 14, 7); p('#4b5560', 5, 65, 4, 2); p('#a6bf5a', 10, 63, 12, 2); p('#a6bf5a', 12, 65, 2, 3);
      p('#cfe3ea', 34, 62, 6, 9); p('#eab54d', 35, 66, 4, 4);
    }
    if (lv > 2) {
      p('#eab54d', 66, 58, 7, 7); p('#eab54d', 73, 60, 2, 3); // second mug on top
      p('#f7f2e6', 24, 66, 12, 3); p('#f7f2e6', 26, 69, 8, 2);
      p('#a6bf5a', 49 + tilt, 52, 6, 1); p('#c8443a', 54 + tilt, 51, 3, 2);
      flies(p, t, 58, 51, 3);
    }
  },
};

const trash = {
  id: 'trash', label: 'Trash', box: [82, 70, 36, 45], bare: [84, 86, 36, 28],
  draw(p, lv, t, env) {
    if (env.bare) { // bags and litter
      p('#f7f2e6', 88, 109, 5, 4); p('#eab54d', 95, 110, 5, 3);
      if (lv > 1) { p('#3c3f4d', 102, 101, 14, 12); p('#3c3f4d', 104, 98, 9, 3); p('#3c3f4d', 107, 95, 3, 3); p('#565a6b', 104, 102, 3, 6); p('#c8443a', 106, 97, 5, 1); }
      if (lv > 2) { p('#4d5163', 86, 103, 14, 10); p('#4d5163', 89, 100, 8, 3); p('#6a6f85', 88, 104, 3, 5); p('#eab54d', 91, 99, 4, 1); flies(p, t, 102, 91, 4); }
      return;
    }
    p('rgba(40,20,20,.22)', 84, 112, 17, 2);
    p('#5d7480', 85, 92, 15, 21); p('#6f8894', 85, 92, 4, 21); p('#4b5f6a', 97, 92, 3, 21);
    if (lv < 2) {
      const up = lv === 1 ? 3 : 0;
      if (up) { p('#f7f2e6', 88, 88, 5, 4); p('#eab54d', 93, 89, 4, 3); }
      p('#88a1ad', 84, 89 - up, 17, 3); p('#88a1ad', 90, 87 - up, 5, 2);
      return;
    }
    p('#f7f2e6', 86, 86, 6, 6); p('#d9694f', 91, 84, 5, 8); p('#a6bf5a', 95, 87, 4, 5); p('#33658a', 88, 83, 4, 4);
    p('#88a1ad', 99, 80, 3, 12); // lid, flipped open
    if (lv > 2) {
      p('#f7f2e6', 90, 79, 5, 5); p('#eab54d', 85, 80, 5, 3); p('#eab54d', 84, 82, 2, 5);
      p('rgba(40,20,20,.22)', 101, 112, 16, 2);
      p('#3c3f4d', 102, 101, 14, 12); p('#3c3f4d', 104, 98, 9, 3); p('#3c3f4d', 107, 95, 3, 3); // bag
      p('#565a6b', 104, 102, 3, 6); p('#c8443a', 106, 97, 5, 1);
      flies(p, t, 94, 76, 4);
    }
  },
};

const plant = {
  id: 'plant', label: 'Plant', box: [134, 62, 32, 52], bare: [134, 62, 32, 52],
  draw(p, lv, t) {
    p('rgba(40,20,20,.22)', 142, 112, 16, 2);
    const [a, b] = [['#4f9a5a', '#74bd6f'], ['#6a9a4f', '#93b45f'], ['#97994a', '#b9b05c'], ['#94703f', '#ad8a52']][lv];
    const droop = [0.35, 0.95, 1.9, 2.6][lv];
    const sway = lv < 2 ? Math.sin(t * 0.8) * 0.05 : 0;
    [-1.15, -0.62, -0.15, 0.3, 0.78, 1.25].forEach((ang, i) => {
      const len = 27 - Math.abs(ang) * 5;
      for (let s = 0; s <= len; s++) {
        const k = s / len;
        const x = 150 + Math.sin(ang + sway) * s * 0.62;
        const y = 100 - Math.cos(ang) * s * 1.15 + droop * k * k * 15;
        const w = s > len * 0.35 && s < len * 0.9 ? 4 : 2;
        p(i % 2 ? a : b, Math.round(Math.max(135, Math.min(161, x - w / 2))), Math.round(Math.max(63, Math.min(109, y))), w, 2);
      }
    });
    p('#d9694f', 143, 99, 14, 4); p('#c2563f', 144, 103, 12, 10); p('#d9694f', 144, 103, 3, 10);
    p(lv > 1 ? '#a98563' : '#53321f', 145, 99, 10, 1);
    if (lv > 1) { p(b, 137, 111, 4, 1); p(a, 159, 112, 4, 1); }
    if (lv > 2) { p(a, 138, 113, 4, 1); p('#8f3b2c', 150, 105, 1, 5); p('#8f3b2c', 151, 107, 2, 1); }
  },
};

const bed = {
  id: 'bed', label: 'Bed', box: [164, 72, 76, 52], bare: [167, 82, 52, 28],
  draw(p, lv, t, env) {
    if (env.bare) { // a crumpled blanket
      p('#3f7d9c', 172, 97, 30, 12); p('#5596b3', 175, 94, 18, 5); p('#336a86', 182, 100, 2, 8); p('#f0c95e', 188, 101, 2, 2);
      if (lv > 1) { p('#3f7d9c', 168, 100, 42, 9); p('#3f7d9c', 180, 90, 20, 12); p('#5596b3', 182, 87, 14, 5); p('#fffaf0', 198, 94, 5, 13); p('#336a86', 190, 93, 2, 13); }
      if (lv > 2) { p('#d9694f', 203, 101, 13, 6); p('#c2563f', 207, 99, 5, 3); p('#f7f2e6', 171, 93, 4, 7); p('#f7f2e6', 168, 98, 5, 2); p('#eab54d', 185, 84, 8, 3); p('#8f5a2c', 186, 83, 6, 1); }
      return;
    }
    p('rgba(40,20,20,.22)', 168, 119, 70, 2);
    p('#6e4530', 232, 74, 6, 46); p('#8a5a3e', 232, 74, 6, 3); // headboard
    p('#6e4530', 166, 96, 5, 24); p('#6e4530', 168, 109, 66, 6);
    p('#efe3cc', 170, 95, 62, 14); p('#d8c8a8', 170, 106, 62, 3);
    if (lv === 0) {
      p('#fffaf0', 214, 86, 17, 9); p('#e2d6bf', 214, 93, 17, 2);
      p('#3f7d9c', 168, 91, 43, 20); p('#5596b3', 168, 91, 43, 3); p('#fffaf0', 207, 91, 5, 19);
      [[174, 98], [184, 103], [194, 98], [201, 104], [179, 107]].forEach(([x, y]) => p('#f0c95e', x, y, 2, 2));
      return;
    }
    if (lv === 1) {
      p('#fffaf0', 213, 87, 17, 8); p('#e2d6bf', 215, 93, 15, 2);
      p('#3f7d9c', 168, 92, 38, 19); p('#5596b3', 168, 91, 14, 3); p('#5596b3', 186, 89, 17, 4);
      p('#fffaf0', 203, 90, 5, 14); p('#336a86', 178, 97, 2, 12); p('#336a86', 192, 95, 2, 11);
      return;
    }
    p('#d9c79d', 196, 97, 10, 4); p('#d9c79d', 218, 99, 6, 3); // stains
    p('#3f7d9c', 172, 85, 26, 14); p('#5596b3', 176, 82, 17, 5); p('#336a86', 184, 88, 2, 10);
    p('#3f7d9c', 167, 94, 20, 25); p('#336a86', 173, 100, 2, 17); p('#5596b3', 167, 94, 9, 3); p('#fffaf0', 196, 88, 4, 10);
    p('#f0c95e', 178, 92, 2, 2); p('#f0c95e', 170, 106, 2, 2);
    if (lv === 2) { p('#fffaf0', 210, 85, 15, 10); p('#e2d6bf', 222, 88, 3, 7); return; }
    p('#fffaf0', 208, 112, 18, 9); p('#e2d6bf', 208, 119, 18, 2); // pillow on the floor
    p('#d9694f', 205, 90, 13, 5); p('#c2563f', 209, 88, 5, 3); // shirt
    p('#f7f2e6', 222, 91, 4, 6); p('#f7f2e6', 219, 95, 5, 2); p('#c8443a', 222, 92, 4, 1); // sock
    p('#eab54d', 190, 80, 7, 3); p('#8f5a2c', 191, 79, 5, 1); // forgotten snack
  },
};

const laundry = {
  id: 'laundry', label: 'Laundry', box: [4, 110, 54, 48], bare: [10, 111, 36, 27],
  foot: 153, // stands on the floor in front, so people can walk behind it
  draw(p, lv, t, env) {
    p('rgba(40,20,20,.22)', 14, 153, 32, 2);
    if (lv === 0) { p('#8f683d', 15, 131, 28, 3); }
    if (lv >= 1) { p('#c8443a', 17, 128, 14, 6); p('#f7f2e6', 28, 127, 13, 7); p('#33658a', 22, 126, 10, 4); }
    if (lv >= 2) { p('#eab54d', 16, 122, 13, 7); p('#7fb3a8', 27, 120, 14, 8); p('#f7f2e6', 21, 118, 9, 5); p('#c8443a', 38, 126, 7, 11); }
    if (lv >= 3) {
      p('#33658a', 19, 114, 15, 6); p('#c8443a', 29, 112, 9, 9); p('#eab54d', 11, 124, 6, 13);
      const wag = wave(t, 1.4); // a sock waving for help
      p('#f7f2e6', 24 + wag, 111, 3, 4); p('#33658a', 24 + wag, 111, 3, 1);
    }
    if (env.bare) return; // no basket on a photo
    p('#d6a867', 14, 133, 30, 20); p('#b98a4d', 14, 151, 30, 2); p('#e6bf83', 13, 132, 32, 3);
    for (let y = 137; y < 150; y += 4) for (let x = 17 + (y % 8 === 1 ? 0 : 3); x < 42; x += 6) p('#b98a4d', x, y, 3, 2);
    if (lv >= 2) { p('#f7f2e6', 47, 150, 7, 3); p('#f7f2e6', 51, 146, 3, 5); p('#c8443a', 51, 147, 3, 1); }
    if (lv >= 3) { p('#7fb3a8', 5, 150, 13, 5); p('#5f958a', 8, 148, 6, 3); p('#33658a', 40, 153, 11, 4); }
  },
};

export const SPOTS = [windowSpot, notes, dusting, floor, dishes, trash, plant, bed, laundry];
