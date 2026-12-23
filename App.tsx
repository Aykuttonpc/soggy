import AsyncStorage from '@react-native-async-storage/async-storage';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one/400Regular';
import { Canvas, useFrame } from '@react-three/fiber';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent, type TextStyle } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { covered, newDirt } from './src/room';
import { ROUND_S, passed, reached, roundOf, thingsOf, woke, wording, type Tally } from './src/rounds';
import { NATURAL, feel, newShake, rub, step, touch, type Feel, type Shake } from './src/shake';
import { play, setSound, startSound } from './src/sound';
import { makeWorld, type World } from './src/world';

const WEB_FONTS: Record<string, number> = Platform.OS === 'web' ? { LilitaOne_400Regular } : {};
const FONT = Platform.OS === 'ios' ? 'LilitaOne' : 'LilitaOne_400Regular';
const SAVE_KEY = 'progress', SOUND_KEY = 'sound';
const buzz = (kind: 'light' | 'heavy' | 'good' | 'bad') => {
  if (Platform.OS === 'web') return;
  const run = kind === 'good' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : kind === 'bad' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    : Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy);
  run.catch(() => {});
};

// Strokes are timed by the real clock, so a phone that drops frames still reads the rhythm right.
const seconds = () => Date.now() / 1000;

type Phase = 'ready' | 'play' | 'done';
type Hud = { rate: number; feel: Feel; charge: number; left: number; got: number; mess: number };
type Result = { mess: number; got: number; won: boolean; woken: boolean; best: boolean };
type Game = { phase: Phase; shake: Shake; tally: Tally; left: number; owed: number; pull: number; mid: number; down: boolean; tock: number; hud: number; ended: number };
const newGame = (): Game => ({ phase: 'ready', shake: newShake(), tally: { dirt: newDirt(), cake: 0, cat: 0, blasts: 0 }, left: ROUND_S, owed: 0, pull: 0, mid: 0, down: false, tock: 5, hud: 0, ended: 0 });

export default function App() {
  useFonts(WEB_FONTS);
  return <SafeAreaProvider><StatusBar style="dark" /><Play /></SafeAreaProvider>;
}

function Loop({ world, onFrame }: { world: World; onFrame: (dt: number) => void }) {
  useFrame(({ gl, scene, size }, dt) => {
    if (Math.abs(world.camera.aspect - size.width / size.height) > 0.001) world.fit(size.width / size.height);
    onFrame(Math.min(dt, 0.1));
    gl.render(scene, world.camera);
  }, 1);
  return <primitive object={world.root} />;
}

function Play() {
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [hud, setHud] = useState<Hud>({ rate: 0, feel: 'still', charge: 0, left: ROUND_S, got: 0, mess: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const [shout, setShout] = useState<{ text: string; id: number } | null>(null);
  const [sound, setSoundOn] = useState(true);
  const best = useRef(0);
  const g = useRef<Game>(newGame());
  const at = useRef(0);
  const round = roundOf(n);

  const world = useMemo(() => makeWorld({
    onLand(on, big) {
      const now = g.current;
      if (on === 'cake') {
        play('cake', 0.8);
        if (now.phase === 'play') now.tally.cake++;
      } else if (on === 'cat') {
        const r = roundOf(at.current);
        if (now.phase === 'play' && r.quiet && !woke(r, now.tally)) {
          now.tally.cat++;
          if (woke(r, now.tally)) { world.wake(true); play('meow'); buzz('bad'); say('THE CAT!'); now.left = Math.min(now.left, 1.4); now.tock = 0; }
        }
      } else if (on !== 'glass') play('splat', big ? 0.75 : 0.4);
    },
  }), []);

  const say = (text: string) => setShout({ text, id: Date.now() });
  const load = (i: number) => {
    at.current = i;
    g.current = newGame();
    world.begin(g.current.tally.dirt, thingsOf(roundOf(i)), roundOf(i).muck, i);
    setN(i); setPhase('ready'); setResult(null); setShout(null);
    setHud({ rate: 0, feel: 'still', charge: 0, left: ROUND_S, got: 0, mess: 0 });
  };
  useMemo(() => world.begin(g.current.tally.dirt, thingsOf(roundOf(0)), roundOf(0).muck, 0), []);

  useEffect(() => {
    AsyncStorage.getItem(SAVE_KEY).then((raw) => {
      const [i, b] = (raw ?? '').split(',').map(Number);
      if (b > 0) best.current = b;
      if (i > 0 && g.current.phase === 'ready') load(i);
    }).catch(() => {});
    AsyncStorage.getItem(SOUND_KEY).then((v) => { if (v === 'off') { setSoundOn(false); setSound(false); } }).catch(() => {});
    // Sound waits until the first picture is up, so it can't hold the launch.
    const timer = setTimeout(startSound, 900);
    return () => clearTimeout(timer);
  }, []);

  const end = () => {
    const now = g.current, r = roundOf(at.current), mess = Math.round(covered(now.tally.dirt) * 100), won = passed(r, now.tally);
    now.phase = 'done';
    now.down = false;
    world.leave();
    play('bark');
    const isBest = mess > best.current;
    if (isBest) best.current = mess;
    AsyncStorage.setItem(SAVE_KEY, `${won ? at.current + 1 : at.current},${best.current}`).catch(() => {});
    setPhase('done');
    const id = at.current;
    setTimeout(() => {
      if (g.current !== now || at.current !== id) return;
      play(won ? 'win' : 'lose');
      if (won) world.cheer();
      buzz(won ? 'good' : 'bad');
      setResult({ mess, got: reached(r, now.tally), won, woken: woke(r, now.tally), best: isBest });
    }, 1900);
  };

  const frame = (dt: number) => {
    const now = g.current, s = now.shake, playing = now.phase === 'play';
    if (playing) {
      if (step(s, dt, seconds())) {
        now.tally.blasts++;
        world.spray(70, s.aimX, s.aimY, true);
        world.mega();
        play('mega'); buzz('heavy');
        say(['MEGA SHAKE!', 'SPLOOOSH!', 'SO SOGGY!'][now.tally.blasts % 3]);
      }
      now.owed += s.power * s.power * 34 * dt;
      const whole = Math.floor(now.owed);
      if (whole) { now.owed -= whole; world.spray(whole, s.aimX, s.aimY, false); }
      now.left -= dt;
      if (now.left <= now.tock && now.tock > 0) { now.tock--; play('tick'); }
      if (now.left <= 0) end();
    }
    if (!now.down) now.pull *= Math.exp(-dt * 9);
    const wet = now.phase === 'done' ? 0 : Math.max(0.05, now.left / ROUND_S);
    world.update(dt, now.pull, playing ? s.power : 0, wet, playing && feel(s.rate) === 'fast' ? 1 : 0);
    now.hud += dt;
    if (playing && now.hud > 0.09) {
      now.hud = 0;
      setHud({ rate: s.rate, feel: feel(s.rate), charge: s.charge, left: Math.max(0, now.left), got: reached(roundOf(at.current), now.tally), mess: Math.round(covered(now.tally.dirt) * 100) });
    }
  };

  const aim = (e: GestureResponderEvent) => {
    const { pageX: x, pageY: y } = e.nativeEvent;
    return { x, ax: Math.max(-1, Math.min(1, (x / width - 0.5) * 2.6)), ay: Math.max(-1, Math.min(1, (0.55 - y / height) * 2.8)) };
  };
  const press = (e: GestureResponderEvent) => {
    const now = g.current, { x } = aim(e);
    now.down = true; now.mid = x;
    touch(now.shake, x);
  };
  const drag = (e: GestureResponderEvent) => {
    const now = g.current;
    if (now.phase === 'done') return;
    const { x, ax, ay } = aim(e);
    now.mid += (x - now.mid) * 0.06;
    now.pull = Math.max(-1, Math.min(1, (x - now.mid) / 55));
    if (!rub(now.shake, x, ax, ay, seconds())) return;
    if (now.phase === 'ready') { now.phase = 'play'; setPhase('play'); }
    play('flap', 0.3 + now.shake.power * 0.6);
    if (feel(now.shake.rate) === 'good') buzz('light');
  };
  const release = () => { g.current.down = false; };

  const flipSound = () => { const v = !sound; setSoundOn(v); setSound(v); AsyncStorage.setItem(SOUND_KEY, v ? 'on' : 'off').catch(() => {}); };
  const unit = round.goal.kind === 'mess' || round.goal.kind === 'side' ? '%' : '';
  const done = Math.min(1, hud.got / round.goal.need);

  return (
    <View style={s.root}>
      <View style={StyleSheet.absoluteFill}>
        <Canvas flat camera={world.camera}><Loop world={world} onFrame={frame} /></Canvas>
      </View>
      <View style={StyleSheet.absoluteFill} testID="pad" onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={press} onResponderMove={drag} onResponderRelease={release} onResponderTerminate={release} />

      <View pointerEvents="box-none" style={[s.top, { paddingTop: inset.top + 8 }]}>
        <View style={s.row} pointerEvents="box-none">
          <View style={s.pill}><Text style={s.pillText}>ROOM {n + 1}</Text></View>
          <View style={s.clock}><View style={[s.clockFill, { width: `${(hud.left / ROUND_S) * 100}%` }, hud.left < 5 && { backgroundColor: '#FF4D5E' }]} /></View>
          <Pressable onPress={flipSound} hitSlop={12} accessibilityRole="button" accessibilityLabel={sound ? 'Turn sound off' : 'Turn sound on'} style={s.round}>
            <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={sound ? 'M4 9v6h4l5 4V5L8 9H4zm12-1a5 5 0 010 8M18.5 5.5a9 9 0 010 13' : 'M4 9v6h4l5 4V5L8 9H4zm12 0l5 6m0-6l-5 6'} fill="none" stroke="#243056" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" /></Svg>
          </Pressable>
        </View>
        {phase !== 'done' && (
          <View pointerEvents="none" style={s.goal}>
            <Text style={s.goalText}>{wording(round)}</Text>
            <View style={s.bar}><View style={[s.barFill, { width: `${done * 100}%` }, done >= 1 && { backgroundColor: '#2FC46B' }]} /><Text style={s.barText}>{done >= 1 ? 'DONE!' : `${hud.got}${unit} / ${round.goal.need}${unit}`}</Text></View>
          </View>
        )}
      </View>

      {shout && phase === 'play' && <Shout key={shout.id} text={shout.text} />}
      {phase === 'ready' && <Hint bottom={inset.bottom + 40} />}
      {phase === 'play' && <Meter hud={hud} bottom={inset.bottom + 26} />}
      {result && <Card result={result} unit={unit} need={round.goal.need} bottom={inset.bottom + 22} onNext={() => load(result.won ? n + 1 : n)} onAgain={() => load(n)} />}
    </View>
  );
}

function Shout({ text }: { text: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(); }, []);
  return (
    <Animated.View pointerEvents="none" style={[s.shout, { opacity: v.interpolate({ inputRange: [0, 0.08, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ rotate: '-5deg' }, { scale: v.interpolate({ inputRange: [0, 0.18, 0.3, 1], outputRange: [0.3, 1.25, 1, 1.08] }) }] }]}>
      <Outlined text={text} style={s.shoutText} />
    </Animated.View>
  );
}

/** Text with a thick white edge, drawn as copies because phones have no stroke for text. */
function Outlined({ text, style }: { text: string; style: TextStyle }) {
  return (
    <View>
      {[[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]].map(([x, y], i) => <Text key={i} aria-hidden style={[style, { position: 'absolute', left: x, top: y, right: -x, color: '#fff' }]}>{text}</Text>)}
      <Text style={style}>{text}</Text>
    </View>
  );
}

function Hint({ bottom }: { bottom: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const swing = (to: number) => Animated.timing(v, { toValue: to, duration: 200, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([swing(1), swing(-1)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View pointerEvents="none" style={[s.hint, { bottom }]}>
      <Animated.View style={{ transform: [{ translateX: v.interpolate({ inputRange: [-1, 1], outputRange: [-52, 52] }) }] }}>
        <Svg width={58} height={66} viewBox="0 0 58 66"><Path d="M20 36V11a6 6 0 0112 0v18l13 3c5 1 8 5 7 10l-3 14c-1 5-5 7-9 7H26c-4 0-7-2-9-5L6 42c-2-4 3-8 7-5l7 6z" fill="#fff" stroke="#243056" strokeWidth={4} strokeLinejoin="round" /></Svg>
      </Animated.View>
      <Outlined text="RUB THE DOG LEFT AND RIGHT!" style={s.hintText} />
    </View>
  );
}

const TOP_RATE = 10;
const WORDS: Record<Feel, [string, string]> = { still: ['KEEP RUBBING!', '#243056'], slow: ['FASTER!', '#E08600'], good: ['PERFECT!', '#1FA657'], fast: ['TOO FAST!', '#E8384F'] };
function Meter({ hud, bottom }: { hud: Hud; bottom: number }) {
  const [word, color] = WORDS[hud.feel];
  return (
    <View pointerEvents="none" style={[s.meter, { bottom }]}>
      <Outlined text={word} style={{ ...s.meterWord, color }} />
      <View style={s.track}>
        <View style={[s.zone, { left: `${((NATURAL - 1.3) / TOP_RATE) * 100}%`, width: `${(2.6 / TOP_RATE) * 100}%` }]} />
        <View style={[s.needle, { left: `${Math.min(0.97, hud.rate / TOP_RATE) * 100}%`, backgroundColor: color }]} />
      </View>
      <View style={s.mega}><View style={[s.megaFill, { width: `${hud.charge * 100}%` }]} /><Text style={s.megaText}>MEGA SHAKE</Text></View>
    </View>
  );
}

const title = (r: Result) => (r.woken ? 'You woke the cat!' : r.won ? (r.mess >= 75 ? 'Totally ruined!' : r.mess >= 45 ? 'What a mess!' : 'Nice shaking!') : 'So close!');
function Card({ result: r, unit, need, bottom, onNext, onAgain }: { result: Result; unit: string; need: number; bottom: number; onNext: () => void; onAgain: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 6, tension: 70, useNativeDriver: Platform.OS !== 'web' }).start(); }, []);
  return (
    <Animated.View style={[s.card, { bottom, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [320, 0] }) }] }]}>
      <Text style={s.cardTitle}>{title(r)}</Text>
      <Text style={s.big}>{r.mess}%</Text>
      <Text style={s.small}>{r.best ? 'of the room is soggy. New best!' : 'of the room is soggy'}</Text>
      {!r.won && !r.woken && <Text style={s.small}>Goal: {r.got}{unit} of {need}{unit}</Text>}
      <Pressable accessibilityRole="button" onPress={onNext} style={({ pressed }) => [s.button, pressed && s.pressed]}><Text style={s.buttonText}>{r.won ? 'NEXT ROOM' : 'TRY AGAIN'}</Text></Pressable>
      {r.won && <Pressable accessibilityRole="button" onPress={onAgain} hitSlop={8}><Text style={s.link}>Shake this one again</Text></Pressable>}
    </Animated.View>
  );
}

const INK = '#243056';
const font: TextStyle = { fontFamily: FONT, color: INK };
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#EEF1F8', overflow: 'hidden' },
  top: { position: 'absolute', left: 14, right: 14, top: 0, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pill: { backgroundColor: '#FF4D8D', borderWidth: 3, borderColor: INK, borderRadius: 18, paddingHorizontal: 14, height: 36, justifyContent: 'center' },
  pillText: { ...font, color: '#fff', fontSize: 16 },
  clock: { flex: 1, height: 20, borderRadius: 10, backgroundColor: '#fff', borderWidth: 3, borderColor: INK, overflow: 'hidden' },
  clockFill: { height: '100%', backgroundColor: '#FFC22E' },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', borderWidth: 3, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  goal: { backgroundColor: '#fff', borderRadius: 18, borderWidth: 3, borderColor: INK, paddingHorizontal: 14, paddingVertical: 9, gap: 7 },
  goalText: { ...font, fontSize: 19, textAlign: 'center' },
  bar: { height: 22, borderRadius: 11, backgroundColor: '#DDE3F0', overflow: 'hidden', justifyContent: 'center' },
  barFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#FFC22E' },
  barText: { ...font, fontSize: 14, textAlign: 'center' },
  shout: { position: 'absolute', left: 0, right: 0, top: '27%', alignItems: 'center' },
  shoutText: { ...font, fontSize: 50, color: '#FF4D5E', textAlign: 'center' },
  hint: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 10 },
  hintText: { ...font, fontSize: 24, textAlign: 'center' },
  meter: { position: 'absolute', left: 26, right: 26, alignItems: 'center', gap: 8 },
  meterWord: { ...font, fontSize: 28, textAlign: 'center' },
  track: { alignSelf: 'stretch', height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 3, borderColor: INK, overflow: 'hidden' },
  zone: { position: 'absolute', top: 0, bottom: 0, backgroundColor: '#7BE3A4' },
  needle: { position: 'absolute', top: 0, bottom: 0, width: 9, borderRadius: 4 },
  mega: { alignSelf: 'stretch', height: 24, borderRadius: 12, backgroundColor: '#fff', borderWidth: 3, borderColor: INK, overflow: 'hidden', justifyContent: 'center' },
  megaFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#FF9DB5' },
  megaText: { ...font, fontSize: 12, textAlign: 'center' },
  card: { position: 'absolute', left: 22, right: 22, backgroundColor: '#fff', borderRadius: 28, borderWidth: 4, borderColor: INK, padding: 20, alignItems: 'center', gap: 4 },
  cardTitle: { ...font, fontSize: 26 },
  big: { ...font, fontSize: 68, lineHeight: 74, color: '#FF4D5E' },
  small: { ...font, fontSize: 16, color: '#5A6588' },
  button: { alignSelf: 'stretch', marginTop: 12, height: 58, borderRadius: 29, backgroundColor: '#2FC46B', borderWidth: 4, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.96 }] },
  buttonText: { ...font, color: '#fff', fontSize: 26 },
  link: { ...font, fontSize: 16, color: '#5A6588', paddingVertical: 8 },
});
