#!/usr/bin/env python3
"""Lofi-loops voor de ijssalon, volledig zelf opgewekt (geen samples, rechtenvrij).

Drie varianten die naadloos loopen (dag, avond, regen): Rhodes-achtige akkoorden (7e/9e),
warme bas, rustige boom-bap-beat met swing, vinylgekraak, tape-wobble en een zachte laagdoorlaat.
Uitvoer: public/music/lofi-<naam>.mp3 (mono, 48 kbps).

Gebruik: python3 scripts/make_lofi.py
"""
import os
import subprocess
import wave

import numpy as np

SR = 32000
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'music')
rng = np.random.default_rng(7)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def env_adsr(n, a, d, s, r, sr=SR):
    """Zachte omhullende (attack, decay naar sustain, release aan het eind)."""
    t = np.arange(n) / sr
    e = np.minimum(1, t / max(a, 1e-4))
    e = np.where(t > a, s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)), e)
    rel = int(r * sr)
    if rel > 0 and rel < n:
        e[-rel:] *= np.linspace(1, 0, rel)
    return e


def rhodes(freq, dur, vel=1.0):
    """Electric-piano-achtig: sinus + zachte FM-belletjes die snel uitsterven, met tremolo."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    mod = np.sin(2 * np.pi * freq * 1.0 * t) * (1.6 * np.exp(-t * 6) + 0.25)
    tone = np.sin(2 * np.pi * freq * t + mod)
    bell = 0.18 * np.sin(2 * np.pi * freq * 4.0 * t) * np.exp(-t * 9)
    trem = 1 + 0.08 * np.sin(2 * np.pi * 4.2 * t)
    return (tone + bell) * trem * env_adsr(n, 0.008, 1.4, 0.25, 0.25) * vel


def bass(freq, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t * 4)
    return tone * env_adsr(n, 0.01, 0.6, 0.55, 0.08)


def kick():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 48 + 70 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) * 0.95


def snare():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # band: grof gefilterd (verschil van twee laagdoorlaten)
    lo = lowpass(noise, 3200)
    hi = lowpass(noise, 600)
    body = (lo - hi) * np.exp(-t * 16) * 0.55
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 22) * 0.35
    return body + tone


def hat():
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    return (noise - lowpass(noise, 5000)) * np.exp(-t * 60) * 0.12


def lowpass(x, fc, passes=1):
    a = 1 - np.exp(-2 * np.pi * fc / SR)
    y = np.asarray(x, dtype=np.float64)
    for _ in range(passes):
        out = np.empty_like(y)
        acc = 0.0
        # eenpolig filter (lineair, dus via lfilter-achtige recursie in numpy-chunks)
        for i in range(0, len(y), 4096):
            seg = y[i : i + 4096]
            res = np.empty_like(seg)
            for k in range(len(seg)):
                acc += a * (seg[k] - acc)
                res[k] = acc
            out[i : i + 4096] = res
        y = out
    return y


def reverb(x, mix=0.22):
    """Kleine galm: vier comb-filters op een gedownsamplede kopie (snel genoeg in Python)."""
    ds = 4
    small = x[::ds]
    sr = SR / ds
    out = np.zeros_like(small)
    for dl, fb in [(0.0297, 0.78), (0.0371, 0.76), (0.0411, 0.74), (0.0437, 0.72)]:
        d = int(dl * sr * 3)
        buf = small.copy()
        for i in range(d, len(buf)):
            buf[i] += fb * buf[i - d]
        out += buf - small
    out /= 4
    wet = np.repeat(out, ds)[: len(x)]
    wet = np.pad(wet, (0, len(x) - len(wet)))
    return x + mix * lowpass(wet, 2500) * 0.35


def place(buf, sig, start):
    s = int(start)
    if s >= len(buf):
        return
    e = min(len(buf), s + len(sig))
    buf[s:e] += sig[: e - s]


# akkoorden (midi): jazzy septiemen en nonen, laag-midden ligging
CH = {
    'Fmaj9': [53, 57, 60, 64, 67],
    'Em7': [52, 55, 59, 62],
    'Dm9': [50, 53, 57, 60, 64],
    'G13': [55, 59, 64, 65, 69],
    'Cmaj7': [48, 52, 55, 59],
    'Am9': [45, 48, 52, 55, 59],
    'Ebmaj7': [51, 55, 58, 62],
    'Bbmaj9': [46, 50, 53, 57, 60],
    'Gm9': [43, 46, 50, 53, 57],
    'C9': [48, 52, 55, 58, 62],
    'Abmaj7': [44, 48, 51, 55],
    'Db9': [49, 53, 56, 59, 63],
}
ROOT = {k: v[0] - 12 for k, v in CH.items()}

VARIANTS = {
    'dag': {'bpm': 80, 'bars': 24, 'prog': ['Fmaj9', 'Em7', 'Dm9', 'G13', 'Cmaj7', 'Am9', 'Dm9', 'G13'], 'rain': 0.0, 'bright': 4800, 'mel': True},
    'avond': {'bpm': 72, 'bars': 22, 'prog': ['Ebmaj7', 'Dm9', 'Gm9', 'C9', 'Abmaj7', 'Gm9', 'Fmaj9', 'Bbmaj9'], 'rain': 0.0, 'bright': 3800, 'mel': True},
    'regen': {'bpm': 76, 'bars': 23, 'prog': ['Am9', 'Fmaj9', 'Dm9', 'Em7', 'Am9', 'Db9', 'Cmaj7', 'G13'], 'rain': 1.0, 'bright': 3600, 'mel': False},
}


def render(name, v):
    beat = 60 / v['bpm']
    bar = 4 * beat
    L = int(v['bars'] * bar * SR)
    tail = int(3 * SR)
    mix = np.zeros(L + tail)
    keys = np.zeros(L + tail)
    drums = np.zeros(L + tail)
    swing = 0.12 * beat  # tweede achtste iets later
    for b in range(v['bars']):
        ch = v['prog'][b % len(v['prog'])]
        t0 = b * bar
        notes = CH[ch]
        # akkoord op 1 en een zacht naslagje op de "en" van 2 (lichte strum)
        for k, n in enumerate(notes):
            place(keys, rhodes(midi(n), bar * 0.95, 0.16), (t0 + k * 0.012) * SR)
        if b % 2 == 1:
            for k, n in enumerate(notes[1:]):
                place(keys, rhodes(midi(n), beat * 1.6, 0.08), (t0 + 2.5 * beat + swing + k * 0.01) * SR)
        # af en toe een melodietje bovenin (spaarzaam: niet irritant bij herhaling)
        if v['mel'] and b % 4 in (1, 3):
            top = notes[-1] + 12
            for i, (off, dn) in enumerate([(0.5, 0), (1.5, 2), (2.0, -1), (3.0, -3)][: 2 + (b % 3)]):
                place(keys, rhodes(midi(top + dn), beat * 1.2, 0.09), (t0 + off * beat + (swing if off % 1 else 0)) * SR)
        # bas: grondtoon op 1, terug op de "en" van 2, kwint op 3
        r = ROOT[ch]
        place(mix, bass(midi(r), beat * 1.4) * 0.5, t0 * SR)
        place(mix, bass(midi(r), beat * 0.6) * 0.32, (t0 + 1.5 * beat + swing) * SR)
        place(mix, bass(midi(r + 7), beat * 1.2) * 0.38, (t0 + 2 * beat) * SR)
        # drums: boom-bap met swing
        k = kick()
        place(drums, k, t0 * SR)
        place(drums, k * 0.7, (t0 + 2.5 * beat + swing) * SR)
        if b % 4 == 3:
            place(drums, k * 0.5, (t0 + 3.5 * beat + swing) * SR)
        sn = snare()
        place(drums, sn * 0.55, (t0 + beat) * SR)
        place(drums, sn * 0.55, (t0 + 3 * beat) * SR)
        for e in range(8):
            off = e * beat / 2 + (swing if e % 2 else 0)
            place(drums, hat() * (0.9 if e % 2 == 0 else 0.55), (t0 + off) * SR)
    keys = reverb(keys, 0.3)
    mix += keys * 0.9 + drums * 0.55
    # naadloos: de uitklank na het einde over het begin vouwen
    mix[:tail] += mix[L : L + tail]
    mix = mix[:L]
    # vinylgekraak en zacht ruisje
    crackle = np.zeros(L)
    idx = rng.integers(0, L, size=int(L / SR * 14))
    crackle[idx] = rng.uniform(-0.25, 0.25, size=len(idx))
    hiss = rng.standard_normal(L) * 0.006
    mix += lowpass(crackle, 3000) * 0.5 + hiss
    # regen: gefilterde ruis met trage golving
    if v['rain']:
        rain = lowpass(rng.standard_normal(L), 2200) - lowpass(rng.standard_normal(L), 300) * 0.5
        sw = 0.7 + 0.3 * np.sin(2 * np.pi * np.arange(L) / L * 3)
        mix += rain * 0.09 * sw
    # tape-wobble: traag wisselende toonhoogte (naadloos: hele aantallen perioden in de loop)
    t = np.arange(L)
    wob = 0.0016 * np.sin(2 * np.pi * t / L * 9) + 0.0006 * np.sin(2 * np.pi * t / L * 41)
    pos = t + np.cumsum(wob) * 1.0
    pos = np.mod(pos, L)
    mix = np.interp(pos, t, mix)
    # warm: laagdoorlaat, zachte verzadiging, normaliseren
    mix = lowpass(mix, v['bright'], passes=1)
    mix = np.tanh(mix * 1.4) / 1.4
    mix *= 0.7 / max(1e-6, np.max(np.abs(mix)))
    # minieme fade aan de randen tegen een klikje bij het herhalen
    f = int(0.004 * SR)
    mix[:f] *= np.linspace(0.6, 1, f)
    mix[-f:] *= np.linspace(1, 0.6, f)
    return mix


def save(name, x):
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, f'lofi-{name}.wav')
    mp3 = os.path.join(OUT, f'lofi-{name}.mp3')
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-ar', '32000', '-b:a', '48k', mp3], check=True)
    os.remove(wav)
    print(name, f'{len(x) / SR:.1f}s', f'{os.path.getsize(mp3) // 1024} KB')


if __name__ == '__main__':
    for name, v in VARIANTS.items():
        save(name, render(name, v))
