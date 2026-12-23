import AsyncStorage from '@react-native-async-storage/async-storage';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one/400Regular';
import { Canvas, useFrame } from '@react-three/fiber';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { AdBreak, SHEET, SaleBox, ShopSheet, type Sale, type Tab } from './src/Shop';
import { covered, newDirt } from './src/room';
import { course, extraOf, jump, newRun, runBefore, steer, stepRun, type Bit, type Run } from './src/run';
import { ROUND_S, passed, reached, roundOf, thingsOf, woke, wording, type Tally } from './src/rounds';
import { NATURAL, feel, newShake, rub, step, touch, type Feel, type Shake } from './src/shake';
import { CLUB, EXTRA_S, FREE_TREATS, NO_ADS, adDue, buyWithTreats, itemOf, newWallet, payFor, readWallet, unlock, watchFor, wear, type Look, type Shelf, type Wallet } from './src/shop';
import { play, setSound, startSound } from './src/sound';
import { Bone, Btn, Film, INK, Outlined, font } from './src/ui';
import { drew, due, hurry, newPace, shouldWait } from './src/pace';
import { makeWorld, type World } from './src/world';

const WEB_FONTS: Record<string, number> = Platform.OS === 'web' ? { LilitaOne_400Regular } : {};
const SAVE_KEY = 'progress', SOUND_KEY = 'sound', WALLET_KEY = 'wallet';
const buzz = (kind: 'light' | 'heavy' | 'good' | 'bad') => {
  if (Platform.OS === 'web') return;
  const run = kind === 'good' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : kind === 'bad' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    : Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy);
  run.catch(() => {});
};

// Strokes are timed by the real clock, so a phone that drops frames still reads the rhythm right.
const seconds = () => Date.now() / 1000;

type Phase = 'ready' | 'play' | 'done' | 'run' | 'home';
type Hud = { rate: number; feel: Feel; charge: number; left: number; got: number; mess: number };
type Result = { mess: number; got: number; won: boolean; near: boolean; woken: boolean; best: boolean; pay: number };
type RunHud = { far: number; mud: number; bones: number };
type Home = { mud: number; bones: number; extra: number };
type Ad = { reward: string | null; then: () => void };
type Game = { phase: Phase; shake: Shake; tally: Tally; left: number; owed: number; pull: number; mid: number; down: boolean; tock: number; hud: number; total: number; more: boolean; show: number; shop: boolean; muddy: boolean; run: Run | null; bits: Bit[]; from: { x: number; y: number } };
const newGame = (extra = 0): Game => ({ phase: 'ready', shake: newShake(), tally: { dirt: newDirt(), cake: 0, cat: 0, blasts: 0 }, left: ROUND_S + extra, total: ROUND_S + extra, owed: 0, pull: 0, mid: 0, down: false, tock: 5, hud: 0, more: false, show: 0, shop: false, muddy: false, run: null, bits: [], from: { x: 0, y: 0 } });

export default function App() {
  useFonts(WEB_FONTS);
  return <SafeAreaProvider><StatusBar style="dark" /><Play /></SafeAreaProvider>;
}

function Loop({ world, onFrame }: { world: World; onFrame: (dt: number) => void }) {
  const pace = useRef(newPace()), place = useRef(world.inside);
  useFrame(({ gl, scene, size }, dt) => {
    if (Math.abs(world.camera.aspect - size.width / size.height) > 0.001) world.fit(size.width / size.height);
    onFrame(Math.min(dt, 0.1));
    const began = performance.now(), p = pace.current;
    if (place.current !== world.inside) { place.current = world.inside; hurry(p); }
    if (!due(p, began)) return;
    const wait = shouldWait(p);
    gl.render(scene, world.camera);
    if (wait) {
      const context = gl.getContext();
      context.finish();
      context.getError();
    }
    const now = performance.now();
    drew(p, now, wait ? now - began : null);
    // Shows up in the device log, where a slow picture and a broken one look the same.
    if (p.drawn <= 3) console.log(`picture ${p.drawn}: ${Math.round(now - began)} ms`);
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
  const [wallet, setWallet] = useState<Wallet>(newWallet);
  const [shop, setShop] = useState<Tab | null>(null);
  const [sale, setSale] = useState<Sale | null>(null);
  const [ad, setAd] = useState<Ad | null>(null);
  const [runHud, setRunHud] = useState<RunHud>({ far: 0, mud: 0, bones: 0 });
  const [home, setHome] = useState<Home | null>(null);
  const [doubled, setDoubled] = useState(false);
  const purse = useRef(wallet);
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
  const keep = (w: Wallet) => { purse.current = w; setWallet(w); AsyncStorage.setItem(WALLET_KEY, JSON.stringify(w)).catch(() => {}); };
  const earn = (treats: number) => keep({ ...purse.current, treats: purse.current.treats + treats });
  /** Club members get the reward without the video. */
  const reward = (text: string, then: () => void) => { if (purse.current.club) then(); else setAd({ reward: text, then }); };
  const load = (i: number, extra = 0) => {
    at.current = i;
    g.current = newGame(extra);
    world.begin(g.current.tally.dirt, thingsOf(roundOf(i)), roundOf(i).muck, i, purse.current.look);
    setN(i); setPhase('ready'); setResult(null); setShout(null); setHome(null); setDoubled(false);
    setHud({ rate: 0, feel: 'still', charge: 0, left: g.current.total, got: 0, mess: 0 });
  };
  const startRun = (i: number) => {
    at.current = i;
    const run = newRun(i);
    g.current = { ...newGame(), phase: 'run', run, bits: course(i, run.long) };
    world.startRun(roundOf(i).muck, purse.current.look);
    setN(i); setPhase('run'); setResult(null); setShout(null); setHome(null); setDoubled(false);
    setRunHud({ far: 0, mud: 0, bones: 0 });
    play('bark');
  };
  const next = () => {
    const i = at.current + 1, go = () => (runBefore(i) ? startRun(i) : load(i));
    if (adDue(purse.current)) setAd({ reward: null, then: go }); else go();
  };
  /** The shop shows an empty room with nothing in the way of the muck. */
  const tryOn = (shelf: Shelf, id: string) => {
    const look: Look = { ...purse.current.look, [shelf]: id };
    g.current = { ...newGame(), shop: true, muddy: shelf === 'muck', show: 1 };
    world.begin(g.current.tally.dirt, {}, roundOf(at.current).muck, at.current, look);
    if (shelf === 'muck') { world.spray(90, 0, 0.3, true); play('splat'); } else play('flap', 0.5);
  };
  const openShop = (tab: Tab) => {
    if (g.current.phase === 'done') load(result?.won ? at.current + 1 : at.current);
    world.lift(SHEET / height / 2.3);
    setShop(tab);
    tryOn(tab === 'more' ? 'dog' : tab, purse.current.look[tab === 'more' ? 'dog' : tab]);
  };
  const closeShop = () => { setShop(null); world.lift(0); load(at.current); };
  const got = (w: Wallet, shelf: Shelf, id: string) => { keep(w); tryOn(shelf, id); play('win'); buzz('good'); world.cheer(); };
  const sell = (name: string, usd: string, what: string, give: () => void) => setSale({ name, usd, what, give: () => { setSale(null); give(); } });
  useMemo(() => world.begin(g.current.tally.dirt, thingsOf(roundOf(0)), roundOf(0).muck, 0, purse.current.look), []);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(SAVE_KEY), AsyncStorage.getItem(WALLET_KEY)]).then(([raw, money]) => {
      const [i, b] = (raw ?? '').split(',').map(Number);
      if (b > 0) best.current = b;
      // Treats earned before the save arrived must not be lost.
      const saved = readWallet(money);
      purse.current = { ...saved, treats: saved.treats + purse.current.treats };
      setWallet(purse.current);
      if (g.current.phase === 'ready' && !g.current.shop) load(i > 0 ? i : 0);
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
    const pay = payFor(won, mess);
    keep({ ...purse.current, treats: purse.current.treats + pay, rooms: purse.current.rooms + (won ? 1 : 0) });
    setPhase('done');
    const id = at.current;
    setTimeout(() => {
      if (g.current !== now || at.current !== id || now.phase !== 'done') return;
      play(won ? 'win' : 'lose');
      if (won) world.cheer();
      buzz(won ? 'good' : 'bad');
      setResult({ mess, got: reached(r, now.tally), won, near: reached(r, now.tally) >= r.goal.need * 0.6, woken: woke(r, now.tally), best: isBest, pay });
    }, 1900);
  };

  /** One more chance per room: the same mess, a few more seconds. */
  const more = () => {
    const now = g.current;
    now.phase = 'play'; now.left = EXTRA_S; now.total = Math.max(now.total, EXTRA_S); now.tock = 5; now.more = true; now.shake.power = 0;
    world.stay();
    setResult(null); setPhase('play');
  };

  const running = (now: Game, run: Run, dt: number) => {
    // Small steps, so a dropped frame can't carry the dog through a hurdle.
    for (let left = dt; left > 0; left -= 1 / 60) for (const { hit } of stepRun(run, now.bits, Math.min(left, 1 / 60))) {
      world.splash(hit, run);
      play(hit === 'mud' ? 'splat' : hit === 'bone' ? 'tick' : hit === 'wash' ? 'cake' : 'lose', hit === 'bone' ? 0.7 : 0.8);
      buzz(hit === 'mud' || hit === 'bone' ? 'light' : 'bad');
      if (hit === 'wash') say('TOO CLEAN!'); else if (hit === 'bump') say('OUCH!'); else if (hit === 'mud' && run.mud >= 100) say('FILTHY!');
    }
    world.running(dt, run, now.bits);
    now.hud += dt;
    if (now.hud > 0.08) { now.hud = 0; setRunHud({ far: Math.min(1, run.z / run.long), mud: run.mud, bones: run.bones }); }
    if (run.over && now.phase === 'run') {
      now.phase = 'home';
      if (run.bones) earn(run.bones);
      play('win'); buzz('good');
      setHome({ mud: Math.round(run.mud), bones: run.bones, extra: extraOf(run.mud) });
      setPhase('home');
    }
  };

  const frame = (dt: number) => {
    if (g.current.run) { running(g.current, g.current.run, dt); return; }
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
    const wet = now.phase === 'done' ? 0 : now.shop ? (now.muddy ? 0.9 : 0.12) : Math.max(0.05, now.left / now.total);
    now.show = Math.max(0, now.show - dt * 0.8);
    world.update(dt, now.pull, playing ? s.power : now.show * 0.8, wet, playing && feel(s.rate) === 'fast' ? 1 : 0);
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
    now.from = { x, y: e.nativeEvent.pageY };
    touch(now.shake, x);
  };
  const drag = (e: GestureResponderEvent) => {
    const now = g.current;
    if (now.run) {
      const dx = e.nativeEvent.pageX - now.from.x, dy = e.nativeEvent.pageY - now.from.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      if (Math.abs(dx) > Math.abs(dy)) { steer(now.run, dx > 0 ? 1 : -1); play('flap', 0.4); } else if (dy < 0) { jump(now.run); play('flap', 0.7); }
      now.from = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      return;
    }
    if (now.phase === 'done') return;
    const { x, ax, ay } = aim(e);
    now.mid += (x - now.mid) * 0.06;
    now.pull = Math.max(-1, Math.min(1, (x - now.mid) / 55));
    if (now.shop) return;
    if (!rub(now.shake, x, ax, ay, seconds())) return;
    if (now.phase === 'ready') { now.phase = 'play'; setPhase('play'); }
    play('flap', 0.3 + now.shake.power * 0.6);
    if (feel(now.shake.rate) === 'good') buzz('light');
  };
  const release = () => { g.current.down = false; };

  const flipSound = () => { const v = !sound; setSoundOn(v); setSound(v); AsyncStorage.setItem(SOUND_KEY, v ? 'on' : 'off').catch(() => {}); };
  const unit = round.goal.kind === 'mess' || round.goal.kind === 'side' ? '%' : '';
  const outside = phase === 'run' || phase === 'home';
  const done = Math.min(1, hud.got / round.goal.need);

  return (
    <View style={s.root}>
      <View style={StyleSheet.absoluteFill}>
        <Canvas flat camera={world.camera}><Loop world={world} onFrame={frame} /></Canvas>
      </View>
      <View style={StyleSheet.absoluteFill} testID="pad" onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={press} onResponderMove={drag} onResponderRelease={release} onResponderTerminate={release} />

      {!shop && (
        <View pointerEvents="box-none" style={[s.top, { paddingTop: inset.top + 8 }]}>
          <View style={s.row} pointerEvents="box-none">
            <View style={[s.pill, outside && { backgroundColor: '#FF8A2B' }]}><Text style={s.pillText}>{outside ? 'MUD RUN' : `ROOM ${n + 1}`}</Text></View>
            {phase === 'ready' || phase === 'done'
              ? <View style={{ flex: 1, alignItems: 'flex-end' }}><Purse treats={wallet.treats} onPress={() => openShop('more')} /></View>
              : <View style={s.clock}><View style={[s.clockFill, { width: `${(outside ? runHud.far : hud.left / g.current.total) * 100}%` }, !outside && hud.left < 5 && { backgroundColor: '#FF4D5E' }]} /></View>}
            <Pressable onPress={flipSound} hitSlop={12} accessibilityRole="button" accessibilityLabel={sound ? 'Turn sound off' : 'Turn sound on'} style={s.round}>
              <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={sound ? 'M4 9v6h4l5 4V5L8 9H4zm12-1a5 5 0 010 8M18.5 5.5a9 9 0 010 13' : 'M4 9v6h4l5 4V5L8 9H4zm12 0l5 6m0-6l-5 6'} fill="none" stroke="#243056" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" /></Svg>
            </Pressable>
          </View>
          {(phase === 'ready' || phase === 'play') && (
            <View pointerEvents="none" style={s.goal}>
              <Text style={s.goalText}>{wording(round)}</Text>
              <View style={s.bar}><View style={[s.barFill, { width: `${done * 100}%` }, done >= 1 && { backgroundColor: '#2FC46B' }]} /><Text style={s.barText}>{done >= 1 ? 'DONE!' : `${hud.got}${unit} / ${round.goal.need}${unit}`}</Text></View>
            </View>
          )}
          {phase === 'ready' && (
            <View style={s.doors} pointerEvents="box-none">
              <Btn small label="SHOP" color="#FF4D8D" onPress={() => openShop('dog')} />
              <Btn small label="MUD RUN" color="#FF8A2B" onPress={() => startRun(at.current)} />
            </View>
          )}
          {phase === 'run' && (
            <View pointerEvents="none" style={s.row}>
              <View style={[s.bar, s.mud]}><View style={[s.barFill, { width: `${runHud.mud}%`, backgroundColor: '#B5743F' }]} /><Text style={s.barText}>{`MUD ${Math.round(runHud.mud)}%   +${extraOf(runHud.mud)} SEC`}</Text></View>
              <View style={s.purse}><Bone /><Text style={s.purseText}>{runHud.bones}</Text></View>
            </View>
          )}
        </View>
      )}

      {shout && (phase === 'play' || phase === 'run') && <Shout key={shout.id} text={shout.text} />}
      {phase === 'ready' && !shop && <Hint bottom={inset.bottom + 40} />}
      {phase === 'run' && runHud.far < 0.12 && <View pointerEvents="none" style={[s.hint, { bottom: inset.bottom + 40 }]}><Outlined text={'SWIPE TO CHANGE LANES\nSWIPE UP TO JUMP'} style={s.hintText} /></View>}
      {phase === 'play' && <Meter hud={hud} bottom={inset.bottom + 26} />}
      {result && (
        <Card result={result} unit={unit} need={round.goal.need} bottom={inset.bottom + 22} onNext={() => (result.won ? next() : load(n))} onAgain={() => load(n)}
          onDouble={doubled ? null : () => reward(`+${result.pay} treats`, () => { earn(result.pay); setDoubled(true); play('win'); })}
          onMore={result.won || result.woken || g.current.more ? null : () => reward(`+${EXTRA_S} seconds`, more)} onShop={() => openShop('dog')} />
      )}
      {home && (
        <Sheet bottom={inset.bottom + 22}>
          <Text style={s.cardTitle}>{home.mud >= 75 ? 'Filthy!' : home.mud >= 35 ? 'Nice and muddy!' : 'Way too clean!'}</Text>
          <Text style={s.big}>+{home.extra} s</Text>
          <Text style={s.small}>more time to shake in the next room</Text>
          <Pay treats={doubled ? home.bones * 2 : home.bones} />
          <Btn label="GO SHAKE!" onPress={() => load(at.current, home.extra)} style={s.wide} />
          {!doubled && home.bones > 0 && <Btn small label="DOUBLE TREATS" color="#7C5CFF" icon={<Film />} onPress={() => reward(`+${home.bones} treats`, () => { earn(home.bones); setDoubled(true); play('win'); })} style={s.wide} />}
        </Sheet>
      )}

      {shop && (
        <>
          <View pointerEvents="box-none" style={[s.top, { paddingTop: inset.top + 8 }]}><View style={{ alignItems: 'flex-end' }}><Purse treats={wallet.treats} /></View></View>
          <ShopSheet wallet={wallet} bottom={inset.bottom} start={shop} onClose={closeShop} onTry={tryOn}
            onWear={(shelf, id) => { keep(wear(purse.current, shelf, id)); tryOn(shelf, id); }}
            onTreats={(shelf, id) => { const w = buyWithTreats(purse.current, shelf, id); if (w) got(w, shelf, id); }}
            onVideo={(shelf, id) => reward(itemOf(shelf, id).name, () => { const w = watchFor(purse.current, shelf, id); if (w.look[shelf] === id) got(w, shelf, id); else keep(w); })}
            onSale={(shelf, id) => { const i = itemOf(shelf, id); if (i.price && 'usd' in i.price) sell(i.name, i.price.usd, 'Yours forever.', () => got(unlock(purse.current, shelf, id), shelf, id)); }}
            onClub={() => sell(CLUB.name, `${CLUB.usd} a ${CLUB.per}`, 'Every dog, muck and room. No ads.', () => { keep({ ...purse.current, club: true }); play('win'); world.cheer(); })}
            onNoAds={() => sell(NO_ADS.name, NO_ADS.usd, 'No more ads between rooms.', () => { keep({ ...purse.current, noAds: true }); play('win'); })}
            onFree={() => reward(`+${FREE_TREATS} treats`, () => { earn(FREE_TREATS); play('win'); })} />
        </>
      )}
      {sale && <SaleBox sale={sale} onNo={() => setSale(null)} />}
      {ad && <AdBreak reward={ad.reward} onDone={() => { setAd(null); ad.then(); }} />}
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

const title = (r: Result) => (r.woken ? 'You woke the cat!' : r.won ? (r.mess >= 75 ? 'Totally ruined!' : r.mess >= 45 ? 'What a mess!' : 'Nice shaking!') : r.near ? 'So close!' : "Time's up!");
function Sheet({ bottom, children }: { bottom: number; children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 6, tension: 70, useNativeDriver: Platform.OS !== 'web' }).start(); }, []);
  return <Animated.View style={[s.card, { bottom, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }] }]}>{children}</Animated.View>;
}

const Purse = ({ treats, onPress }: { treats: number; onPress?: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={`${treats} treats`} disabled={!onPress} onPress={onPress} hitSlop={8} style={s.purse}><Bone /><Text style={s.purseText}>{treats}</Text></Pressable>
);
const Pay = ({ treats }: { treats: number }) => <View style={s.pay}><Bone size={26} /><Text style={s.payText}>+{treats}</Text></View>;

type CardProps = { result: Result; unit: string; need: number; bottom: number; onNext: () => void; onAgain: () => void; onDouble: (() => void) | null; onMore: (() => void) | null; onShop: () => void };
function Card({ result: r, unit, need, bottom, onNext, onAgain, onDouble, onMore, onShop }: CardProps) {
  return (
    <Sheet bottom={bottom}>
      <Text style={s.cardTitle}>{title(r)}</Text>
      <Text style={s.big}>{r.mess}%</Text>
      <Text style={s.small}>{r.best ? 'of the room is soggy. New best!' : 'of the room is soggy'}</Text>
      {!r.won && !r.woken && <Text style={s.small}>Goal: {r.got}{unit} of {need}{unit}</Text>}
      <Pay treats={onDouble ? r.pay : r.pay * 2} />
      <Btn label={r.won ? 'NEXT ROOM' : 'TRY AGAIN'} onPress={onNext} style={s.wide} />
      {onMore ? <Btn small label={`${EXTRA_S} MORE SECONDS`} color="#7C5CFF" icon={<Film />} onPress={onMore} style={s.wide} />
        : onDouble && r.won ? <Btn small label="DOUBLE TREATS" color="#7C5CFF" icon={<Film />} onPress={onDouble} style={s.wide} /> : null}
      <View style={s.links}>
        {r.won && <Pressable accessibilityRole="button" onPress={onAgain} hitSlop={8}><Text style={s.link}>Shake again</Text></Pressable>}
        <Pressable accessibilityRole="button" onPress={onShop} hitSlop={8}><Text style={[s.link, { color: '#E0307A' }]}>Shop</Text></Pressable>
      </View>
    </Sheet>
  );
}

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
  wide: { alignSelf: 'stretch', marginTop: 8 },
  links: { flexDirection: 'row', gap: 28 },
  doors: { flexDirection: 'row', justifyContent: 'space-between' },
  mud: { flex: 1, height: 30, borderRadius: 15, borderWidth: 3, borderColor: INK, backgroundColor: '#fff' },
  purse: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 36, borderRadius: 18, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 11 },
  purseText: { ...font, fontSize: 18 },
  pay: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  payText: { ...font, fontSize: 24, color: '#C98200' },
  link: { ...font, fontSize: 16, color: '#5A6588', paddingVertical: 8 },
});
