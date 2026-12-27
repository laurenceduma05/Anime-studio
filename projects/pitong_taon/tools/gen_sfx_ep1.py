#!/usr/bin/env python3
"""Pitong Taon Ep1: synthesize subtle procedural SFX bed (rain noise + phone vibration) as a full-length stereo 48k WAV.
Windows ffmpeg mixes it under the voice; no music (user adds BGM)."""
import json, wave
import numpy as np
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
EP = BASE
AW = BASE / 'audio' / 'work'
timing = json.loads((EP / 'timing.json').read_text(encoding='utf-8'))
layout = json.loads((AW / 'audio_layout.json').read_text(encoding='utf-8'))
SR = 48000
total = float(layout['total'])
N = int(round(total * SR))
rng = np.random.default_rng(20261227)

def fade_env(t, a, b, fin=0.8, fout=0.9):
    return np.clip((t - a) / fin, 0, 1) * np.clip((b - t) / fout, 0, 1)

t = np.arange(N, dtype=np.float64) / SR
mix = np.zeros((N, 2), dtype=np.float64)

# ---- rain: filtered noise, stereo decorrelated, gusting ----
def rain_layer(seed, cutoff):
    r = np.random.default_rng(seed)
    w = r.standard_normal(N)
    # one-pole lowpass for soft hiss + first difference highpass to remove rumble
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty(N)
    acc = 0.0
    # vectorized IIR via lfilter-like loop in chunks would be slow in pure python; use FFT band shaping instead
    f = np.fft.rfftfreq(N, 1 / SR)
    H = 1.0 / np.sqrt(1 + (f / cutoff) ** 4)          # lowpass
    H *= (f ** 2) / (f ** 2 + 90.0 ** 2)              # gentle highpass
    Y = np.fft.irfft(np.fft.rfft(w) * H, n=N)
    return Y / (np.std(Y) + 1e-12)

rainL = rain_layer(11, 5200.0)
rainR = rain_layer(29, 5200.0)
gust = 0.82 + 0.18 * np.sin(2 * np.pi * 0.13 * t + 0.7) * np.sin(2 * np.pi * 0.071 * t + 1.9)
rain = np.stack([rainL * gust, rainR * gust], axis=1)

P = timing['paras']
wins = []
def add_rain(a, b, level, fin=0.8, fout=0.9):
    env = fade_env(t, a, b, fin, fout) * level
    global mix
    mix += rain * env[:, None]

# P11 (idx 10) outside ER at night, light rain
add_rain(P[10]['start'], P[10]['end'], 0.045, 0.8, 0.6)
# P15 (idx 14) + P16 (idx 15) heavy rain at cafe / street
add_rain(P[14]['start'], P[15]['end'], 0.14, 1.0, 1.2)
# P18 (idx 17) rain at window during end card
add_rain(P[17]['start'], total, 0.11, 0.8, 0.2)
# P13 (idx 12) very faint garden breeze-hiss? skip - keep rain only

# ---- phone vibration during cliffhanger (P17) ----
p17 = P[16]
words = p17['words']
wtimes = {w['w'].lower().strip('.,?...'): w for w in words}
tPhone = None
for w in words:
    if 'cellphone' in w['w'].lower():
        tPhone = w['t0']; break
if tPhone is None:
    tPhone = p17['end'] - 6.0
b0 = tPhone - 0.5
b1 = p17['end'] - 0.08
buzz_f = 168.0
env = np.zeros(N)
tt = b0
while tt < b1 - 0.2:
    seg_a = int(tt * SR); seg_b = int(min(b1, tt + 0.46) * SR)
    n = seg_b - seg_a
    if n > 0:
        x = np.arange(n) / SR
        pulse = np.clip(x / 0.025, 0, 1) * np.clip((0.46 - x) / 0.05, 0, 1)
        env[seg_a:seg_b] = np.maximum(env[seg_a:seg_b], pulse)
    tt += 0.78  # 0.46 on, 0.32 off
carrier = (np.sin(2 * np.pi * buzz_f * t) * 0.55 + np.sin(2 * np.pi * buzz_f * 2 * t + 0.4) * 0.28 + np.sin(2 * np.pi * buzz_f * 3 * t + 1.1) * 0.16)
carrier *= 1.0 + 0.35 * np.sin(2 * np.pi * 31.0 * t)   # motor wobble
buzz = carrier * env * 0.085
mix[:, 0] += buzz
mix[:, 1] += buzz

peak = np.max(np.abs(mix))
print(f'sfx peak {peak:.3f} ({20*np.log10(peak+1e-12):.1f} dBFS)  phone buzz at {b0:.2f}-{b1:.2f}')
# keep headroom
if peak > 0.5:
    mix *= 0.5 / peak
pcm = np.clip(mix, -1, 1)
pcm16 = (pcm * 32767.0).astype('<i2')
out = AW / 'sfx_ep1.wav'
with wave.open(str(out), 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes(pcm16.tobytes())
print('wrote', out, out.stat().st_size, 'bytes', f'{total:.3f}s')
