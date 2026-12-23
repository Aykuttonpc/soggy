"""Music and effects of the game; everything is synthesized here, no outside recordings.
Usage: python3 scripts/sounds.py"""
import os
import subprocess
import wave

import numpy as np

RATE = 32000
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sounds")
rng = np.random.default_rng(11)


def note(n):
    return 440 * 2 ** ((n - 69) / 12)


def fade(n, attack, release):
    env = np.ones(n)
    a, r = max(1, int(attack * RATE)), max(1, int(release * RATE))
    env[:a] = np.linspace(0, 1, a)
    env[-r:] *= np.linspace(1, 0, r)
    return env


def pluck(freq, length, bright=0.5):
    size = int(RATE / freq)
    ring = rng.uniform(-1, 1, size)
    ring = bright * ring + (1 - bright) * np.convolve(ring, np.ones(5) / 5, "same")
    out = np.empty(int(length * RATE))
    for start in range(0, len(out), size):
        chunk = ring[: len(out) - start]
        out[start:start + size] = chunk
        ring = 0.994 * 0.5 * (ring + np.roll(ring, 1))
    return out * fade(len(out), 0.002, 0.05)


def tone(freq, length, decay=6.0, shape=(1, 0.3, 0.1)):
    t = np.arange(int(length * RATE)) / RATE
    return sum(v * np.sin(2 * np.pi * freq * (i + 1) * t) for i, v in enumerate(shape)) * np.exp(-decay * t) * fade(len(t), 0.004, 0.02)


def noise(length, decay, smooth=1):
    n = rng.uniform(-1, 1, int(length * RATE))
    if smooth > 1:
        n = np.convolve(n, np.ones(smooth) / smooth, "same") * smooth ** 0.5
    return n * np.exp(-decay * np.arange(len(n)) / RATE) * fade(len(n), 0.002, 0.02)


def slide(points, length, shape=(1,)):
    """A voice gliding through (time, pitch) points."""
    t = np.arange(int(length * RATE)) / RATE
    f = np.interp(t, [p[0] for p in points], [p[1] for p in points])
    phase = 2 * np.pi * np.cumsum(f) / RATE
    return sum(v * np.sin(phase * (i + 1)) for i, v in enumerate(shape)) * fade(len(t), 0.02, 0.06)


def put(track, sound, at, gain=1.0):
    """Tails wrap to the start, so the loop has no seam."""
    i = (int(at * RATE) + np.arange(len(sound))) % len(track)
    np.add.at(track, i, sound * gain)


def join(*parts):
    track = np.zeros(int(max(a + len(s) / RATE for a, s, _ in parts) * RATE) + 1)
    for at, s, gain in parts:
        i = int(at * RATE)
        track[i:i + len(s)] += s * gain
    return track


def save(name, track, peak):
    track = track / np.max(np.abs(track)) * peak
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes((track * 32767).astype("<i2").tobytes())


def bouncing():
    """A wet dog in a clean house: bouncy bass, off-beat chords, a silly tune."""
    b = 60 / 126
    track = np.zeros(int(round(16 * 4 * b * RATE)))
    roots = [48, 45, 41, 43, 48, 45, 41, 43, 41, 43, 40, 45, 41, 43, 48, 43]
    minor = {45, 40}
    tune = [[(0, 76), (.5, 79), (1, 76), (2, 72), (3, 74)], [(0, 76), (1, 72), (1.5, 69), (2.5, 72)],
            [(0, 69), (.5, 72), (1, 77), (2, 76), (3, 72)], [(0, 74), (1, 71), (1.5, 74), (2, 79), (3, 77)]]
    for bar, root in enumerate(roots):
        at = bar * 4 * b
        for beat, up in ((0, 0), (1.5, 0), (2, 7), (3, 12)):
            put(track, pluck(note(root + up - 12), .45, .2), at + beat * b, 1)
        for beat in (.5, 1.5, 2.5, 3.5):
            for n in (0, 3 if root in minor else 4, 7):
                put(track, pluck(note(root + 12 + n), .14, .5), at + beat * b, .24)
        for beat in range(4):
            put(track, noise(.04, 110) if beat % 2 else tone(95, .14, 24, (1,)), at + beat * b, .22 if beat % 2 else .7)
        for beat, n in tune[bar % 4]:
            put(track, tone(note(n), .26, 11, (1, .15, .3)), at + beat * b, .26)
    return track


def squelch(low, length):
    t = np.arange(int(length * RATE)) / RATE
    body = np.sin(2 * np.pi * np.cumsum(low * (1 + 2.2 * np.exp(-28 * t))) / RATE) * np.exp(-20 * t)
    return join((0, noise(length, 34, 5), .7), (0, body * fade(len(t), .002, .02), .9), (.03, noise(length * .7, 50, 2), .3))


def main():
    os.makedirs(OUT, exist_ok=True)
    save("music", bouncing(), .5)
    for i, low in enumerate((170, 230, 300)):
        save(f"splat{i + 1}", squelch(low, .2), .6)
    save("flap", join((0, noise(.09, 38, 9), 1), (.045, noise(.06, 60, 5), .5)), .5)
    save("mega", join((0, slide([(0, 90), (.35, 420)], .4, (1, .4, .2)), .5), (.3, noise(.9, 4, 7), 1), (.3, tone(55, .7, 6, (1, .5)), 1.1),
                      *[(.36 + i * .05, squelch(150 + 30 * (i * 7 % 5), .2), .6) for i in range(9)]), .85)
    save("cake", join((0, squelch(130, .25), 1), (.02, tone(note(88), .25, 14, (1, .4)), .25)), .65)
    meow = slide([(0, 520), (.12, 860), (.35, 780), (.62, 430)], .64, (1, .7, .5, .25))
    save("meow", meow * (1 + .15 * np.sin(np.arange(len(meow)) / RATE * 2 * np.pi * 22)), .6)
    save("bark", join(*[(i * .24, slide([(0, 300), (.04, 520), (.13, 210)], .14, (1, .8, .6, .4)) + noise(.14, 20, 4)[: int(.14 * RATE)] * .5, 1) for i in range(2)]), .6)
    save("win", join(*[(i * .11, tone(note(n), .5, 6, (1, .4, .2)), 1) for i, n in enumerate((72, 76, 79, 84))], (.44, tone(note(88), .8, 4, (1, .3)), .8)), .55)
    save("lose", join(*[(i * .2, slide([(0, note(n)), (.2, note(n - 1))], .24, (1, .5, .3)), 1) for i, n in enumerate((67, 65, 63, 60))]), .5)
    save("tick", tone(900, .05, 70, (1, .2)), .35)
    # AAC adds silence at the seams, so the loop stays as WAV and only effects are packed.
    for name in os.listdir(OUT):
        if name.endswith(".wav") and name != "music.wav":
            src = os.path.join(OUT, name)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-b:a", "96k", src[:-4] + ".m4a"], check=True)
            os.remove(src)


if __name__ == "__main__":
    main()
