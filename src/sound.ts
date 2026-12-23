import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { AppState } from 'react-native';
import bark from '../assets/sounds/bark.m4a';
import cake from '../assets/sounds/cake.m4a';
import flap from '../assets/sounds/flap.m4a';
import lose from '../assets/sounds/lose.m4a';
import mega from '../assets/sounds/mega.m4a';
import meow from '../assets/sounds/meow.m4a';
import music from '../assets/sounds/music.wav';
import splat1 from '../assets/sounds/splat1.m4a';
import splat2 from '../assets/sounds/splat2.m4a';
import splat3 from '../assets/sounds/splat3.m4a';
import tick from '../assets/sounds/tick.m4a';
import win from '../assets/sounds/win.m4a';

// Sounds that follow each other quickly take turns between copies, so one doesn't cut the other off.
const EFFECTS = { bark: [bark], cake: [cake, cake], flap: [flap, flap, flap], lose: [lose], mega: [mega], meow: [meow], splat: [splat1, splat2, splat3, splat1, splat2], tick: [tick], win: [win] };
export type Effect = keyof typeof EFFECTS;
const GAP: Partial<Record<Effect, number>> = { splat: 70, cake: 110, flap: 60 };

const players: Partial<Record<Effect, AudioPlayer[]>> = {};
const turn: Partial<Record<Effect, number>> = {}, last: Partial<Record<Effect, number>> = {};
let tune: AudioPlayer | null = null;
let on = true, started = false;

/** A phone that refuses to play a sound must not stop the game. */
const quietly = (run: () => void) => { try { run(); } catch {} };

export function startSound() {
  // Most iPhones stay on silent, so the game's own switch decides; the player's own music keeps running.
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false })
    .catch(() => {})
    .then(() => {
      started = true;
      quietly(() => { for (const [name, list] of Object.entries(EFFECTS)) players[name as Effect] = list.map((s) => createAudioPlayer(s)); });
      refresh();
    });
}

export function play(name: Effect, volume = 1) {
  const now = Date.now(), list = players[name];
  if (!on || !started || !list || now - (last[name] ?? 0) < (GAP[name] ?? 0)) return;
  last[name] = now;
  const p = list[(turn[name] = ((turn[name] ?? -1) + 1) % list.length)];
  quietly(() => {
    p.volume = volume;
    if (!p.currentTime) { p.play(); return; }
    // Rewinding is asynchronous; playing before it lands leaves a finished effect silent.
    p.seekTo(0).then(() => { if (on) p.play(); }).catch(() => {});
  });
}

function refresh(active = AppState.currentState !== 'background') {
  if (!started) return;
  quietly(() => {
    if (!on || !active) { tune?.pause(); return; }
    tune ??= createAudioPlayer(music);
    tune.loop = true;
    tune.volume = 0.4;
    tune.play();
  });
}

export function setSound(value: boolean) { on = value; refresh(); }

AppState.addEventListener('change', (state) => refresh(state === 'active'));
