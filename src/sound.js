// Small synthesised sounds, so there are no audio files to load.
let audio;

function context() {
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function tone(ac, freq, at, length, type = 'triangle', volume = 0.12) {
  const osc = ac.createOscillator(), gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(at);
  osc.stop(at + length);
}

export function playClean() {
  const ac = context(), t = ac.currentTime, length = 0.6;
  const buffer = ac.createBuffer(1, ac.sampleRate * length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const s = i / data.length;
    data[i] = (Math.random() * 2 - 1) * Math.abs(Math.sin(s * Math.PI * 3)) * (1 - s);
  }
  const noise = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
  noise.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, t);
  filter.frequency.linearRampToValueAtTime(4200, t + length);
  gain.gain.value = 0.16;
  noise.connect(filter).connect(gain).connect(ac.destination);
  noise.start(t);
  [659, 784, 988, 1319].forEach((f, i) => tone(ac, f, t + 0.42 + i * 0.075, 0.35));
}

/** A short cheerful tune for looking after yourself. */
export function playCare() {
  const ac = context(), t = ac.currentTime;
  [523, 659, 784].forEach((f, i) => tone(ac, f, t + i * 0.09, 0.25));
}

export function playPurr() {
  const ac = context(), t = ac.currentTime;
  for (let i = 0; i < 16; i++) tone(ac, i % 8 < 4 ? 62 : 54, t + i * 0.06, 0.055, 'sawtooth', 0.09);
}
