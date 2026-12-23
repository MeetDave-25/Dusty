// Turns a photo of your room into the background, and lets you place things on it.
// The photo is redrawn at 960 x 640 before saving, which also drops its location data.
import { SPOTS } from './spots.js';
import { createRoom, W, H } from './room.js';

const KEY = 'dusty-photo';
const PW = 960, PH = 640;
const THINGS = { dishes: 'Kitchen', trash: 'Trash', laundry: 'Laundry', plant: 'Plant', floor: 'Floor dust', bed: 'Bed', dusting: 'Cobweb', window: 'Window', notes: 'Notes' };
const $ = (sel) => document.querySelector(sel);

/** Fill the canvas with the picture. `slide` (0-1) picks which part shows. */
function cover(ctx, img, slide) {
  const scale = Math.max(PW / img.width, PH / img.height);
  const w = img.width * scale, h = img.height * scale;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (PW - w) * slide, (PH - h) * slide, w, h);
}

/** Shrink to room pixels and limit the colours, with a dither pattern. */
function pixelate(ctx) {
  const small = document.createElement('canvas');
  small.width = W;
  small.height = H;
  const s = small.getContext('2d', { willReadFrequently: true });
  s.imageSmoothingQuality = 'high';
  s.drawImage(ctx.canvas, 0, 0, W, H);
  const data = s.getImageData(0, 0, W, H), d = data.data, step = 255 / 7;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let i = 0; i < d.length; i += 4) {
    const n = i / 4, nudge = (bayer[(n % W) % 4 + (Math.floor(n / W) % 4) * 4] / 16 - 0.47) * step * 0.6;
    for (let k = 0; k < 3; k++) d[i + k] = Math.round((d[i + k] + nudge) / step) * step;
  }
  s.putImageData(data, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, PW, PH);
}

export function initPhoto({ canvas, storage, getState, onSave, onError }) {
  const dialog = $('#photo-dialog'), setup = $('#setup-room'), setupCtx = $('#setup-photo').getContext('2d');
  const room = createRoom(setup);
  let memory = null; // used when there is no storage, as in the demo
  let source = null, draft = null, picked = 'me', opening = 0;

  const saved = () => { try { return storage ? storage.getItem(KEY) : memory; } catch { return memory; } };

  async function loadSaved() {
    const url = saved();
    if (!url) return null;
    const img = new Image();
    img.src = url;
    try { await img.decode(); return img; } catch { return null; }
  }

  async function show(view) {
    canvas.hidden = !view.photo;
    if (!view.photo) return;
    const img = await loadSaved();
    if (!img) { canvas.hidden = true; onSave({ ...view, photo: false }); onError('Your room photo is missing, so here is the pixel room.'); return; }
    const ctx = canvas.getContext('2d');
    cover(ctx, img, 0);
    if (view.look === 'retro') pixelate(ctx);
  }

  function redraw() {
    if (!source) return;
    cover(setupCtx, source, $('#slide').value / 100);
    if (draft.look === 'retro') pixelate(setupCtx);
    room.setScene(draft);
    room.setHover(picked === 'me' ? null : picked);
    room.render(performance.now() / 1000, { hour: 12, reduced: true });
  }

  function pick(id) {
    picked = id;
    for (const b of $('#things').children) b.setAttribute('aria-pressed', b.dataset.id === id);
    redraw();
  }

  function put(x, y) {
    if (picked === 'me') draft.stand = [x, y];
    else draft.place = { ...draft.place, [picked]: [x, y] };
  }

  function begin(img) {
    source = img;
    $('#photo-setup').hidden = false;
    $('#photo-save').hidden = false;
    const ratio = img.width / img.height;
    $('#slide-label').hidden = Math.abs(ratio - PW / PH) < 0.01;
    pick('me');
  }

  $('#photo-file').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const turn = opening;
    $('#photo-error').textContent = '';
    try {
      const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
      if (turn !== opening) return;
      $('#slide').value = 50;
      begin(img);
    } catch {
      $('#photo-error').textContent = 'This browser can’t open that picture. Try a JPG or PNG.';
    }
  };
  $('#slide').oninput = redraw;
  $('#look').onchange = (e) => { draft.look = e.target.value; redraw(); };

  setup.addEventListener('click', (e) => {
    const box = setup.getBoundingClientRect();
    put(((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H);
    // Move on to the next thing, so setup is just tap, tap, tap.
    const all = [...$('#things').children].map((b) => b.dataset.id);
    pick(all[Math.min(all.indexOf(picked) + 1, all.length - 1)]);
  });
  setup.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
    if (!move) return;
    e.preventDefault();
    let [x, y] = draft.stand;
    if (picked !== 'me') {
      const [bx, by, w, h] = SPOTS.find((s) => s.id === picked).bare;
      [x, y] = draft.place[picked] ?? [bx + w / 2, by + h / 2];
    }
    put(Math.max(0, Math.min(W, x + move[0])), Math.max(0, Math.min(H, y + move[1])));
    redraw();
  });

  $('#photo-cancel').onclick = () => dialog.close('');
  $('#photo-remove').onclick = () => {
    memory = null;
    try { storage?.removeItem(KEY); } catch { /* nothing stored */ }
    dialog.close('');
    const view = { ...getState().view, photo: false };
    onSave(view);
    show(view);
  };
  dialog.addEventListener('close', () => {
    opening++;
    if (dialog.returnValue === 'save' && source) {
      const flat = document.createElement('canvas');
      flat.width = PW;
      flat.height = PH;
      cover(flat.getContext('2d'), source, $('#slide').value / 100);
      const url = flat.toDataURL('image/jpeg', 0.85);
      let ok = true;
      if (storage) try { storage.setItem(KEY, url); } catch { ok = false; } else memory = url;
      if (ok) { onSave(draft); show(draft); } else onError('There was no space to save the photo in this browser.');
    }
    source = null;
  });

  async function open() {
    const { view, chores, me } = getState();
    const turn = ++opening;
    draft = { ...view, photo: true, place: { ...view.place } };
    source = null;
    dialog.returnValue = '';
    $('#photo-file').value = '';
    $('#photo-error').textContent = '';
    $('#look').value = draft.look;
    $('#photo-setup').hidden = true;
    $('#photo-save').hidden = true;
    $('#photo-remove').hidden = !view.photo;
    $('#photo-cancel').textContent = view.photo ? 'Cancel' : 'Keep the pixel room';
    const used = SPOTS.map((s) => s.id).filter((id) => id === 'dishes' || id === 'bed' || chores.some((c) => c.spot === id)); // they eat and sleep there
    room.setPerson(me && { me, mood: 'happy', asleep: false, need: null });
    room.setLevels(Object.fromEntries(used.map((id) => [id, 2])), 0, true);
    $('#things').replaceChildren(...['me', ...used].map((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = id;
      b.textContent = id === 'me' ? me?.name ?? 'You' : THINGS[id] ?? id;
      b.onclick = () => pick(id);
      return b;
    }));
    dialog.showModal();
    if (view.photo) {
      const img = await loadSaved();
      if (img && turn === opening && !source) begin(img);
    }
  }

  return { open, show };
}
