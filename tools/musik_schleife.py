#!/usr/bin/env python3
"""Schneidet aus einem Musikstück eine nahtlose Schleife aus ganzen Takten.

    python3 tools/musik_schleife.py stueck.mp3 assets/sfx/music_name.mp3 [Takte=16] [Lautheit=-14.5]

1. Tempo messen, 2. die Stelle suchen, an der Anfang und Ende am ähnlichsten klingen, 3. auf dem Schlag überblenden,
4. Vor- und Nachlauf anhängen: MP3 verschiebt den Ton beim Entpacken um Sekundenbruchteile, darum liegt um die Schleife herum
   noch einmal dieselbe Musik. Die ausgegebenen Punkte (Sekunden) gehören in TRACK.music.loop der Strecke.
"""
import subprocess
import sys

import numpy as np

RATE, PAD = 44100, .25


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(RATE), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def spectrum(mono, hop, size=1024):
    return np.log1p(20 * np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(mono, size)[::hop] * np.hanning(size), axis=1)))


def attacks(mono, hop):
    """Wie stark an jeder Stelle neue Töne einsetzen."""
    rise = np.maximum(0, np.diff(spectrum(mono, hop), axis=0)).sum(1)
    return rise - np.convolve(rise, np.ones(80) / 80, 'same')


def tempo(rise, hop, low=100, high=170):
    t = np.arange(len(rise)) * hop / RATE
    return max((sum(abs((rise * np.exp(-2j * np.pi * k * t * bpm / 60)).sum()) / k for k in (1, 2)), bpm) for bpm in np.arange(low, high, .1))[1]


def best_cut(mono, rise, hop, length):
    """Beginn (Sekunden) der Schleife: auf einem Schlag und dort, wo die Umgebung von Anfang und Ende am besten zusammenpasst."""
    look = spectrum(mono, hop)[:, :200]
    step, around = int(round(length * RATE / hop)), int(.35 * RATE / hop)
    first, last = around, len(look) - step - around
    scores = []
    for a in range(first, max(first + 1, last)):
        x, y = look[a - around:a + around], look[a + step - around:a + step + around]
        n = min(len(x), len(y))
        x, y = x[:n] - x.mean(), y[:n] - y.mean()
        same = (x * y).sum() / np.sqrt((x * x).sum() * (y * y).sum())
        scores.append((same + .15 * min(1, rise[a - 1:a + 3].max() / (rise.max() * .5)), same, a))
    _, same, a = max(scores)
    return a * hop / RATE, same


def main():
    source, target = sys.argv[1:3]
    bars, loud = int(sys.argv[3]) if len(sys.argv) > 3 else 16, float(sys.argv[4]) if len(sys.argv) > 4 else -14.5
    sound, hop = load(source), 256
    mono = sound.mean(1)
    rise = attacks(mono, hop)
    bpm = tempo(rise, hop)
    length = bars * 4 * 60 / bpm
    if length > len(mono) / RATE - 1:
        sys.exit('Zu kurz für %d Takte bei %.1f Schlägen je Minute' % (bars, bpm))
    start, same = best_cut(mono, rise, hop, length)
    a, n, fade = int(start * RATE), int(length * RATE), int(.03 * RATE)
    loop = sound[a:a + n].copy()
    w = np.linspace(0, 1, fade)[:, None]
    loop[-fade:] = loop[-fade:] * np.cos(w * np.pi / 2) + sound[a - fade:a] * np.sin(w * np.pi / 2)   # das Ende läuft in das hinein, was vor dem Anfang klang
    pad = int(PAD * RATE)
    whole = np.concatenate([loop[-pad:], loop, loop[:pad]])
    whole *= 10 ** ((loud - 20 * np.log10(np.sqrt((loop ** 2).mean()))) / 20)
    whole = np.tanh(whole * .9) / .9   # Spitzen weich begrenzen
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(RATE), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', target], input=whole.astype(np.float32).tobytes(), check=True)
    print('%.1f Schläge je Minute, %d Takte ab %.2f s, Naht passt zu %.0f %%  ->  loop:[%.3f,%.3f]' % (bpm, bars, start, same * 100, PAD, PAD + n / RATE))


if __name__ == '__main__':
    main()
