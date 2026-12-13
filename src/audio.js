// Geluid: alle effecten en het deuntje worden in code opgewekt (geen bestanden nodig) en via Howler afgespeeld.
import { Howl, Howler } from 'howler';

const RATE = 22050;

function toWavUrl(samples) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  // data-URI: Howler decodeert die zelf, zonder netwerk/XHR (werkt ook offline en in strikte omgevingen)
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return 'data:audio/wav;base64,' + btoa(bin);
}

function render(dur, fn) {
  const n = Math.floor(dur * RATE);
  const s = new Float32Array(n);
  for (let i = 0; i < n; i++) s[i] = fn(i / RATE);
  return s;
}

const TAU = Math.PI * 2;
const sin = (f, t) => Math.sin(TAU * f * t);
const tri = (f, t) => 2 * Math.abs(2 * ((t * f) % 1) - 1) - 1;
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) * d));
const note = (t, start, f, d = 12, vol = 1, shape = sin) => (t < start ? 0 : shape(f, t - start) * env(t - start, 0.004, d) * vol);

const SOUNDS = {
  pop: () => render(0.18, (t) => sin(380 + 900 * Math.exp(-t * 30), t) * env(t, 0.003, 22) * 0.7),
  tap: () => render(0.08, (t) => tri(880, t) * env(t, 0.002, 60) * 0.35),
  order: () => render(0.2, (t) => sin(620 + 500 * Math.min(1, t * 10), t) * env(t, 0.01, 18) * 0.25),
  coin: () => render(0.35, (t) => (t < 0.07 ? tri(1318, t) * 0.4 : tri(1760, t) * env(t - 0.07, 0.002, 9) * 0.45)),
  cash: () =>
    render(0.6, (t) => (note(t, 0, 1046, 8, 0.35) + note(t, 0.05, 1318, 8, 0.3) + note(t, 0.1, 1568, 7, 0.3)) * 0.8),
  upgrade: () =>
    render(0.9, (t) => [523, 659, 784, 1046, 1318].reduce((a, f, i) => a + note(t, i * 0.075, f, 7, 0.28, tri), 0) + note(t, 0.38, 2093, 5, 0.12)),
  hire: () => render(0.8, (t) => [392, 523, 659, 784, 659, 784].reduce((a, f, i) => a + note(t, i * 0.09, f, 10, 0.3, tri), 0)),
  giggle: () =>
    render(0.7, (t) => {
      const k = Math.floor(t / 0.11);
      const lt = t - k * 0.11;
      return k < 5 ? sin(760 + k * 40 + Math.sin(lt * 90) * 60, t) * env(lt, 0.01, 30) * 0.4 : 0;
    }),
  // zacht applausje: losse handklapjes (ruis-tikjes)
  clap: () =>
    render(1.1, (t) => {
      let a = 0;
      for (let k = 0; k < 14; k++) {
        const st = (k * 0.071 + ((k * 37) % 11) * 0.006) % 0.95;
        if (t >= st) a += (Math.random() * 2 - 1) * env(t - st, 0.001, 70) * 0.22;
      }
      return a * env(t, 0.05, 1.6);
    }),
  tick: () => render(0.06, (t) => tri(1500 + Math.random() * 300, t) * env(t, 0.002, 70) * 0.18),
  nope: () => render(0.22, (t) => tri(220 - t * 200, t) * env(t, 0.005, 14) * 0.3),
};

// vrolijk marimba-deuntje (pentatonisch), naadloos te herhalen
function music() {
  const bpm = 104;
  const beat = 60 / bpm;
  const bars = 4;
  const dur = bars * 4 * beat;
  const C = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
  const mel = [0, 2, 4, 5, 4, 2, 3, -1, 2, 4, 5, 7, 6, 4, 5, -1, 4, 5, 7, 5, 4, 2, 3, 2, 0, 2, 4, 2, 1, 0, 0, -1];
  const bass = [130.8, 130.8, 110, 110, 87.3, 87.3, 98, 98];
  const marimba = (f, lt) => (Math.sin(TAU * f * lt) + 0.35 * Math.sin(TAU * f * 4 * lt) * Math.exp(-lt * 30)) * Math.exp(-lt * 7);
  return render(dur, (t) => {
    const i = Math.floor(t / (beat / 2));
    const lt = t - i * (beat / 2);
    let s = 0;
    const m = mel[i % mel.length];
    if (m >= 0) s += marimba(C[m], lt) * 0.22;
    const bi = Math.floor(t / (beat * 2));
    const blt = t - bi * beat * 2;
    s += Math.sin(TAU * bass[bi % bass.length] * blt) * Math.exp(-blt * 2.2) * 0.16;
    // zachte shaker
    const hi = Math.floor(t / (beat / 2));
    const hlt = t - hi * (beat / 2);
    s += (Math.random() * 2 - 1) * Math.exp(-hlt * 60) * (hi % 2 ? 0.03 : 0.015);
    // zachte fade aan de randen tegen klikjes
    const edge = Math.min(1, t / 0.02, (dur - t) / 0.02);
    return s * edge;
  });
}

export function createAudio(state) {
  const howls = {};
  for (const [name, gen] of Object.entries(SOUNDS)) {
    howls[name] = new Howl({ src: [toWavUrl(gen())], format: ['wav'], volume: 0.8 });
  }
  let musicHowl = null;
  let musicStarted = false;
  Howler.mute(!!state.muted);

  function startMusic() {
    if (musicStarted) return;
    musicStarted = true;
    musicHowl = new Howl({ src: [toWavUrl(music())], format: ['wav'], loop: true, volume: 0.3 });
    musicHowl.play();
  }
  // muziek pas na de eerste aanraking (browsers blokkeren autoplay)
  const kick = () => {
    startMusic();
    removeEventListener('pointerdown', kick);
  };
  addEventListener('pointerdown', kick);

  const last = {};
  return {
    play(name, rate) {
      const h = howls[name];
      if (!h) return;
      const now = performance.now();
      if (last[name] && now - last[name] < 45) return; // niet stapelen
      last[name] = now;
      const id = h.play();
      h.rate(rate ?? 0.94 + Math.random() * 0.12, id);
    },
    setMuted(m) {
      state.muted = m;
      Howler.mute(m);
    },
  };
}
