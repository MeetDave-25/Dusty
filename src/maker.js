// The character maker dialog.
import { LOOKS, drawMe, randomLook, parseMe } from './figure.js';

const dialog = document.querySelector('#maker');
const form = dialog.querySelector('form');
const ctx = dialog.querySelector('canvas').getContext('2d');
let onDone = null;

for (const [key, part] of Object.entries(LOOKS)) {
  if (part.styles) {
    const label = document.createElement('label'), select = document.createElement('select');
    select.name = key;
    select.append(...Object.entries(part.styles).map(([value, text]) => new Option(text, value)));
    label.append(part.label, ' ', select);
    form.querySelector('#looks').append(label);
  } else {
    const set = document.createElement('fieldset'), legend = document.createElement('legend'), row = document.createElement('div');
    legend.textContent = part.label;
    row.className = 'swatches';
    for (const [value, text] of Object.entries(part.colors)) {
      const label = document.createElement('label'), radio = document.createElement('input');
      Object.assign(radio, { type: 'radio', name: key, value, title: text });
      radio.setAttribute('aria-label', text);
      radio.style.setProperty('--c', value);
      label.append(radio);
      row.append(label);
    }
    set.append(legend, row);
    form.querySelector('#looks').append(set);
  }
}

const read = () => parseMe(Object.fromEntries(new FormData(form)));

function fill(me) {
  for (const [key, value] of Object.entries(me)) form.elements[key].value = value;
  preview();
}

function preview() {
  ctx.clearRect(0, 0, 44, 56);
  drawMe((c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, read(), 22, 51, { t: 1 });
}

form.addEventListener('input', preview);
form.querySelector('#shuffle').onclick = () => fill(randomLook(form.elements.name.value || 'Tiny me'));
dialog.addEventListener('close', () => {
  const done = onDone;
  onDone = null;
  if (dialog.returnValue === 'save') done?.(read());
});
// The first time, there is no character to go back to.
let first = false;
dialog.addEventListener('cancel', (e) => { if (first) e.preventDefault(); });

export function openMaker(me, isFirst, done) {
  first = isFirst;
  onDone = done;
  dialog.returnValue = '';
  dialog.querySelector('h2').textContent = isFirst ? 'Make a tiny you' : 'Change clothes and looks';
  dialog.querySelector('.primary').textContent = isFirst ? 'Looks like me' : 'Save';
  fill(me);
  dialog.showModal();
}
