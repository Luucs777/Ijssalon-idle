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
  // meeuw: twee schreeuwtjes met vibrato
  gull: () =>
    render(0.9, (t) => {
      const k = t < 0.42 ? t : t - 0.45;
      if (k < 0) return 0;
      const f = 1700 - k * 1600 + Math.sin(t * 90) * 60;
      return Math.sin(TAU * f * k) * env(k, 0.02, 7) * 0.12 * (0.6 + 0.4 * Math.sin(TAU * 3 * f * k));
    }),
  // fietsbel: tring-tring
  bell: () =>
    render(0.6, (t) => {
      const k = t % 0.16;
      const ring = Math.sin(TAU * 2350 * k) + 0.6 * Math.sin(TAU * 3320 * k) + 0.3 * Math.sin(TAU * 4700 * k);
      return t < 0.32 ? ring * env(k, 0.001, 22) * 0.1 : 0;
    }),
  // bootje: putt-putt van een motortje
  boat: () =>
    render(1.4, (t) => {
      const ph = (t * 7) % 1;
      return Math.sin(TAU * 58 * t) * Math.exp(-ph * 9) * 0.22 * env(t, 0.2, 1.4);
    }),
  // schep door het ijs
  scoop: () =>
    render(0.32, (t) => {
      const n = Math.random() * 2 - 1;
      return n * Math.sin(TAU * (300 + t * 900) * t) * env(t, 0.02, 9) * 0.12;
    }),
  tick: () => render(0.06, (t) => tri(1500 + Math.random() * 300, t) * env(t, 0.002, 70) * 0.18),
  nope: () => render(0.22, (t) => tri(220 - t * 200, t) * env(t, 0.005, 14) * 0.3),
};

// Muziek per seizoen (eigen composities, in code opgewekt), 8 maten, naadloos te herhalen.
//  lente: marimba, opgewekt · zomer: getokkelde 'ukelele', luchtig · herfst: zachte piano, rustig · winter: speeldoos en belletjes
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880];
const MINOR = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
const SONGS = {
  lente: { bpm: 104, scale: SCALE, mel: [0, 2, 4, 5, 4, 2, 3, -1, 2, 4, 5, 7, 6, 4, 5, -1, 4, 5, 7, 5, 4, 2, 3, 2, 0, 2, 4, 2, 1, 0, 0, -1, 4, 4, 5, 7, 8, 7, 5, -1, 5, 4, 2, 4, 5, 4, 2, -1, 0, 2, 4, 5, 7, 5, 4, 2, 3, 2, 1, 2, 0, -1, 0, -1], bass: [130.8, 130.8, 110, 110, 87.3, 87.3, 98, 98], voice: 'marimba', shaker: 1 },
  zomer: { bpm: 112, scale: SCALE, mel: [4, -1, 4, 5, 7, -1, 5, 4, 2, -1, 2, 4, 5, 4, 2, -1, 4, -1, 4, 5, 7, 8, 7, 5, 4, 5, 4, 2, 0, -1, -1, -1, 7, -1, 7, 8, 9, 8, 7, 5, 4, -1, 4, 5, 7, 5, 4, 2, 4, 5, 4, 2, 0, 2, 4, 5, 4, 2, 1, 2, 0, -1, -1, -1], bass: [130.8, 98, 110, 87.3, 130.8, 98, 87.3, 98], voice: 'pluck', shaker: 1.4 },
  herfst: { bpm: 84, scale: MINOR, mel: [5, -1, 4, 3, 1, -1, 2, 3, 4, -1, 3, 1, 0, -1, -1, -1, 3, -1, 4, 5, 6, 5, 4, -1, 3, 4, 3, 1, 2, -1, -1, -1, 5, -1, 6, 7, 6, -1, 5, 4, 3, -1, 4, 5, 4, 3, 1, -1, 0, 1, 3, 4, 3, -1, 1, 0, 1, -1, 0, -1, -1, -1, -1, -1], bass: [110, 110, 87.3, 87.3, 98, 98, 82.4, 82.4], voice: 'piano', shaker: 0.4 },
  winter: { bpm: 92, scale: SCALE.map((f) => f * 2), mel: [4, 7, 5, 4, 2, 4, 0, -1, 2, 4, 5, 4, 2, 1, 2, -1, 4, 7, 8, 7, 5, 4, 5, -1, 4, 5, 4, 2, 1, 2, 0, -1, 7, -1, 8, 7, 5, -1, 4, 5, 4, -1, 2, 4, 5, 4, 2, -1, 0, 2, 4, 2, 4, 5, 7, 5, 4, 2, 1, 2, 0, -1, -1, -1], bass: [130.8, 130.8, 110, 110, 87.3, 87.3, 98, 98], voice: 'musicbox', shaker: 0.8, bells: true },
};
const VOICES = {
  marimba: (f, lt) => (Math.sin(TAU * f * lt) + 0.35 * Math.sin(TAU * f * 4 * lt) * Math.exp(-lt * 30)) * Math.exp(-lt * 7) * 0.22,
  pluck: (f, lt) => (Math.sin(TAU * f * lt) + 0.5 * Math.sin(TAU * f * 2 * lt) + 0.25 * Math.sin(TAU * f * 3 * lt)) * Math.exp(-lt * 9) * 0.13,
  piano: (f, lt) => (Math.sin(TAU * f * lt) + 0.4 * Math.sin(TAU * f * 2 * lt) * Math.exp(-lt * 4) + 0.15 * Math.sin(TAU * f * 3 * lt)) * Math.exp(-lt * 3.2) * 0.14,
  musicbox: (f, lt) => (Math.sin(TAU * f * lt) + 0.3 * Math.sin(TAU * f * 3.01 * lt) * Math.exp(-lt * 12)) * Math.exp(-lt * 5) * 0.12,
};
function music(seasonId = 'lente') {
  const S = SONGS[seasonId] || SONGS.lente;
  const beat = 60 / S.bpm;
  const dur = 8 * 4 * beat;
  const voice = VOICES[S.voice];
  return render(dur, (t) => {
    const i = Math.floor(t / (beat / 2));
    const lt = t - i * (beat / 2);
    let s = 0;
    const m = S.mel[i % S.mel.length];
    if (m >= 0) s += voice(S.scale[m], lt);
    // naklinkende vorige noot (legato)
    const pm = S.mel[(i - 1 + S.mel.length) % S.mel.length];
    if (pm >= 0 && S.voice !== 'pluck') s += voice(S.scale[pm], lt + beat / 2) * 0.6;
    const bi = Math.floor(t / (beat * 2));
    const blt = t - bi * beat * 2;
    s += Math.sin(TAU * S.bass[bi % S.bass.length] * blt) * Math.exp(-blt * 2.2) * 0.15;
    // zachte shaker
    const hlt = lt;
    s += (Math.random() * 2 - 1) * Math.exp(-hlt * 60) * (i % 2 ? 0.03 : 0.015) * S.shaker;
    // winter: sleebelletjes op de tel
    if (S.bells && i % 4 === 0) s += (Math.sin(TAU * 2637 * lt) + Math.sin(TAU * 3520 * lt)) * Math.exp(-lt * 25) * 0.025;
    const edge = Math.min(1, t / 0.02, (dur - t) / 0.02);
    return s * edge;
  });
}

// Grachtgeluid: zacht kabbelend water (gefilterde ruis met golfjes)
function waterLoop() {
  let lp = 0;
  const dur = 8;
  return render(dur, (t) => {
    lp += ((Math.random() * 2 - 1) - lp) * 0.06;
    const swell = 0.55 + 0.45 * Math.sin(TAU * 0.25 * t) * Math.sin(TAU * 0.125 * t + 1);
    const edge = Math.min(1, t / 0.3, (dur - t) / 0.3);
    return lp * swell * 0.5 * edge;
  });
}

export function createAudio(state, { season = 'lente' } = {}) {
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
    // even wachten met opwekken zodat het eerste tikje niet hapert
    setTimeout(() => {
      musicHowl = new Howl({ src: [toWavUrl(music(season))], format: ['wav'], loop: true, volume: musicOn() ? 0.28 : 0 });
      musicHowl.play();
      waterHowl = new Howl({ src: [toWavUrl(waterLoop())], format: ['wav'], loop: true, volume: 0.22 });
      waterHowl.play();
    }, 120);
  }
  let waterHowl = null;
  const musicOn = () => state.G?.settings?.music !== false;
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
    /** Muziek aan/uit (geluiden blijven). */
    setMusic(on) {
      musicHowl?.volume(on ? 0.28 : 0);
    },
  };
}
