import AsyncStorage from '@react-native-async-storage/async-storage';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one/400Regular';
import { Canvas, useFrame } from '@react-three/fiber';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, AppState, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, Dimensions, type GestureResponderEvent } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { SHEET, SaleBox, ShopSheet, type Sale, type Tab } from './src/Shop';
import { Earnings, PlusOne, SALON_SHEET, SalonSheet, canGrow, type Plus } from './src/SalonSheet';
import { AskNudge, DailyCard, MedalDog, Toast, Todo, type Note } from './src/Extras';
import { MEDAL_PAY, dayOf, giftOf, goldAt, guestOf, medalOf, scoreOf, shareText, visit, type Guest, type Medal } from './src/daily';
import { Badges, Count, Near } from './src/Badges';
import { nearOf, readyIn, rowsOf, takeBadge } from './src/badges';
import { AWAY_S, GOLD, HOURS, FREE_RUSH_S, WIN_RUSH_S, addRush, rushLeft, scrubPay, settle, short } from './src/idle';
import { plan } from './src/nudge';
import { askNudges, setNudges } from './src/remind';
import { addUp, payOf, progress, sayOf, type Tally as Did } from './src/tasks';
import { covered, newDirt } from './src/room';
import { course, extraOf, jump, newRun, runBefore, steer, stepRun, type Bit, type Run } from './src/run';
import { ROUND_S, passed, reached, roundOf, thingsOf, woke, wording, type Tally } from './src/rounds';
import { NATURAL, feel, newShake, rub, step, touch, type Feel, type Shake } from './src/shake';
import { owns, CLUB, EXTRA_S, buyWithTreats, crew, growStation, hireHelp, income, itemOf, newWallet, payFor, readWallet, wear, type Look, type Shelf, type Wallet } from './src/shop';
import { play, setSound, startSound } from './src/sound';
import { STARTER, TREATS, goodsOf, grant, nameOf, skuOf, treatsIn, untried } from './src/store';
import { Offer } from './src/Offer';
import { freeTry } from './src/deal';
import { Bone, Btn, INK, Outlined, font } from './src/ui';
import { useTill } from './src/useTill';
import { brag, More } from './src/More';
import { goodMoment } from './src/review';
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
type Result = { mess: number; got: number; won: boolean; near: boolean; woken: boolean; best: boolean; pay: number; guest?: { score: number; medal: Medal; fresh: boolean } };
type RunHud = { far: number; mud: number; bones: number };
type Home = { mud: number; bones: number; extra: number; rush: number };
type Game = { phase: Phase; shake: Shake; tally: Tally; left: number; owed: number; pull: number; mid: number; down: boolean; tock: number; hud: number; total: number; more: boolean; show: number; shop: boolean; salon: boolean; muddy: boolean; guest: Guest | null; counted: { blasts: number; cake: number }; run: Run | null; bits: Bit[]; from: { x: number; y: number } };
const newGame = (extra = 0): Game => ({ phase: 'ready', guest: null, counted: { blasts: 0, cake: 0 }, shake: newShake(), tally: { dirt: newDirt(), cake: 0, cat: 0, blasts: 0 }, left: ROUND_S + extra, total: ROUND_S + extra, owed: 0, pull: 0, mid: 0, down: false, tock: 5, hud: 0, more: false, show: 0, shop: false, salon: false, muddy: false, run: null, bits: [], from: { x: 0, y: 0 } });

export default function App() {
  useFonts(WEB_FONTS);
  return <SafeAreaProvider><StatusBar style="dark" /><Play /></SafeAreaProvider>;
}

function Loop({ world, onFrame }: { world: World; onFrame: (dt: number) => void }) {
  const pace = useRef(newPace()), place = useRef(world.place);
  useFrame(({ gl, scene, size }, dt) => {
    if (Math.abs(world.camera.aspect - size.width / size.height) > 0.001) world.fit(size.width / size.height);
    onFrame(Math.min(dt, 0.1));
    const began = performance.now(), p = pace.current;
    if (place.current !== world.place) { place.current = world.place; hurry(p); }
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
  const [lent, setLent] = useState<string | null>(null);
  const [hud, setHud] = useState<Hud>({ rate: 0, feel: 'still', charge: 0, left: ROUND_S, got: 0, mess: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const [shout, setShout] = useState<{ text: string; id: number } | null>(null);
  const [sound, setSoundOn] = useState(true);
  const [wallet, setWallet] = useState<Wallet>(newWallet);
  const [shop, setShop] = useState<Tab | null>(null);
  const [sale, setSale] = useState<Sale | null>(null);
  const [ready, setReady] = useState(false);
  const [runHud, setRunHud] = useState<RunHud>({ far: 0, mud: 0, bones: 0 });
  const [home, setHome] = useState<Home | null>(null);
  const [salon, setSalon] = useState(false);
  const [plus, setPlus] = useState<Plus[]>([]);
  const [rubbed, setRubbed] = useState(false);
  const combo = useRef({ n: 0, at: 0 });
  const [back, setBack] = useState(0);
  const [today, setToday] = useState(() => dayOf(new Date()));
  const [guest, setGuest] = useState<Guest | null>(null);
  const [todo, setTodo] = useState(false);
  const [medals, setMedals] = useState(false);
  const [front, setFront] = useState(true);
  const inFront = useRef(true);
  const [notes, setNotes] = useState<Note[]>([]);
  const purse = useRef(wallet), saved = useRef(false), spare = useRef(0);
  const best = useRef(0);
  const g = useRef<Game>(newGame());
  const at = useRef(0);
  const round = guest?.round ?? roundOf(n);
  const roundNow = () => g.current.guest?.round ?? roundOf(at.current);

  const world = useMemo(() => makeWorld({
    onLand(on, big) {
      const now = g.current;
      if (on === 'cake') {
        play('cake', 0.8);
        if (now.phase === 'play') now.tally.cake++;
      } else if (on === 'cat') {
        const r = roundNow();
        if (now.phase === 'play' && r.quiet && !woke(r, now.tally)) {
          now.tally.cat++;
          if (woke(r, now.tally)) { world.wake(true); play('meow'); buzz('bad'); say('THE CAT!'); now.left = Math.min(now.left, 1.4); now.tock = 0; }
        }
      } else if (on !== 'glass') play('splat', big ? 0.75 : 0.4);
    },
    onClean(i, taps) {
      if (taps < 3) return;
      const w = purse.current, n = scrubPay(w.salon, i, crew(w)), spot = world.above(i), { width: across, height: tall } = Dimensions.get('window');
      hold({ ...w, treats: w.treats + n });
      play('tick', 0.8); buzz('light');
      did({ washed: 1 });
      setPlus((list) => [...list.slice(-5), { id: Date.now() + i, x: ((spot.x + 1) / 2) * across, y: ((1 - spot.y) / 2) * tall, n }]);
    },
  }), []);

  const say = (text: string) => setShout({ text, id: Date.now() });
  const hold = (w: Wallet) => { purse.current = w; setWallet(w); };
  const keep = (w: Wallet) => { hold(w); AsyncStorage.setItem(WALLET_KEY, JSON.stringify(w)).catch(() => {}); };
  const tell = (title: string, text: string, pay: number) => setNotes((list) => [...list, { id: Date.now() + Math.random(), title, text, pay }]);
  /** Adds what the player just did to the open jobs, and pays the finished ones. */
  const did = (what: Did) => {
    const w = { ...purse.current, totals: addUp(purse.current.totals, what) }, p = progress(w.tasks, w.nextTask, what), rate = income(w);
    if (p.open.every((t, i) => t.k === w.tasks[i].k && t.at === w.tasks[i].at)) {
      // Washing comes in many times a second, and the salon saves on its own.
      if (what.washed || what.combo) hold(w); else keep(w);
      return;
    }
    const pays = p.done.map((k) => payOf(k, rate));
    keep({ ...w, tasks: p.open, nextTask: p.next, treats: w.treats + pays.reduce((a, b) => a + b, 0) });
    p.done.forEach((k, i) => tell('DONE!', sayOf(k), pays[i]));
    if (p.done.length) { play('win'); buzz('good'); }
  };
  const remind = () => {
    const w = purse.current;
    if (w.nudge === 'new' || !saved.current) return;
    const now = Date.now(), closes = now + HOURS[w.salon.help] * 36e5, rate = income(w);
    setNudges(w.nudge === 'on' ? plan(new Date(now), dayOf(new Date(now)), w.streak, { closes, made: short(settle({ ...w.salon, at: now }, closes, crew(w)).earned), rate }, nearOf(w)) : []).catch(() => {});
  };
  /** The first finished room or run of the day keeps the streak going. */
  const attend = () => {
    const w = purse.current, streak = visit(w.streak, dayOf(new Date()));
    if (streak.days && w.streak.days && streak.last === w.streak.last) return;
    const gift = giftOf(streak.days, income(w));
    keep({ ...w, streak, treats: w.treats + gift, totals: addUp(w.totals, { days: streak.days }) });
    tell(streak.days > 1 ? `DAY ${streak.days} IN A ROW!` : 'DAY 1!', 'Come back tomorrow for more', gift);
  };
  const answer = async (yes: boolean) => {
    const ok = yes && (await askNudges().catch(() => false));
    keep({ ...purse.current, nudge: ok ? 'on' : 'off' }); play('tick'); remind();
  };
  const earn = (treats: number) => keep({ ...purse.current, treats: purse.current.treats + treats });
  const take = (id: string) => {
    const got = takeBadge(purse.current, id);
    if (!got) return;
    keep(got.wallet); tell('BADGE!', got.row.name, got.row.pay); play('win'); buzz('good');
  };
  const goFront = (on: boolean) => { inFront.current = on; setFront(on); };
  const load = (i: number, extra = 0, visitor: Guest | null = null, sku: string | null = null) => {
    const loan = sku ? goodsOf(sku) : null;
    if (sku) keep({ ...purse.current, tried: [...purse.current.tried, sku] });
    setLent(sku);
    // Seconds won in a run wait for the next normal room; the dog of the day is the same try for everybody.
    at.current = i; if (!visitor) spare.current = extra;
    g.current = newGame(visitor ? visitor.secs - ROUND_S : extra);
    g.current.guest = visitor;
    const r = roundNow();
    world.begin(g.current.tally.dirt, thingsOf(r), r.muck, visitor ? dayOf(new Date()) : i, visitor ? { dog: visitor.dog.id, muck: 'mixed', room: 'mixed' } : loan ? { ...purse.current.look, [loan[0]]: loan[1] } : purse.current.look);
    setGuest(visitor); setN(i); setPhase('ready'); setResult(null); setShout(null); setHome(null);
    setHud({ rate: 0, feel: 'still', charge: 0, left: g.current.total, got: 0, mess: 0 });
  };
  const startRun = (i: number) => {
    goFront(false);
    at.current = i;
    const run = newRun(i);
    g.current = { ...newGame(), phase: 'run', run, bits: course(i, run.long) };
    world.startRun(roundOf(i).muck, purse.current.look);
    setN(i); setPhase('run'); setResult(null); setShout(null); setHome(null);
    setRunHud({ far: 0, mud: 0, bones: 0 });
    play('bark');
  };
  const share = (day: number, score: number) => { brag(shareText(day, score)); };
  const openDaily = () => {
    const d = purse.current.daily, day = dayOf(new Date());
    setToday(day);
    if (d.day === day) { share(day, d.score); return; }
    goFront(false); load(at.current, 0, guestOf(day)); play('bark');
  };
  const next = () => {
    const i = at.current + 1;
    if (runBefore(i)) startRun(i); else load(i);
  };
  /** The shop shows an empty room with nothing in the way of the muck. */
  const tryOn = (shelf: Shelf, id: string) => {
    const look: Look = { ...purse.current.look, [shelf]: id };
    g.current = { ...newGame(), shop: true, muddy: shelf === 'muck', show: 1 };
    world.begin(g.current.tally.dirt, {}, roundOf(at.current).muck, at.current, look);
    if (shelf === 'muck') { world.spray(90, 0, 0.3, true); play('splat'); } else play('flap', 0.5);
  };
  const openShop = (tab: Tab) => {
    till.look();
    if (g.current.phase === 'done') load(result?.won ? at.current + 1 : at.current);
    world.lift(SHEET / height / 2.3);
    setShop(tab);
    tryOn(tab === 'more' ? 'dog' : tab, purse.current.look[tab === 'more' ? 'dog' : tab]);
  };
  const closeShop = () => { setShop(null); world.lift(0); load(at.current, spare.current); };
  const syncSalon = () => { const w = purse.current.salon; world.syncSalon(w.levels, w.help, rushLeft(w, Date.now()) > 0); };
  const openSalon = () => {
    if (g.current.phase === 'done') load(result?.won ? at.current + 1 : at.current);
    g.current = { ...newGame(), salon: true };
    // The dogs stand halfway between the top row and the sheet.
    world.lift((SALON_SHEET + inset.bottom - inset.top - 120) / 2 / height);
    world.openSalon(); syncSalon();
    setSalon(true); setPlus([]); setShout(null);
    play('bark');
  };
  const closeSalon = () => { setSalon(false); world.lift(0); load(at.current, spare.current); };
  const grow = (i: number) => {
    const w = growStation(purse.current, i);
    if (!w) return false;
    const first = !purse.current.salon.levels[i];
    keep(w); did({ grow: 1 }); syncSalon();
    if (first) { play('win'); buzz('good'); } else { play('cake', 0.7); buzz('light'); }
    return true;
  };
  const gold = () => sell(GOLD.sku, GOLD.usd, 'The salon earns double, forever.');
  const hire = () => { const w = hireHelp(purse.current); if (!w) return; keep(w); syncSalon(); play('meow'); buzz('good'); };
  const rush = (sec: number) => keep({ ...purse.current, salon: addRush(purse.current.salon, Date.now(), sec) });
  const got = (w: Wallet, shelf: Shelf, id: string) => { keep(w); tryOn(shelf, id); play('win'); buzz('good'); world.cheer(); };
  const till = useTill(ready, async (sku, asked, id) => {
    const w = grant(purse.current, sku, id), goods = goodsOf(sku);
    if (w !== purse.current) keep(w);
    // keep() swallows a failed write; the receipt may only be finished once the goods are really saved.
    await AsyncStorage.setItem(WALLET_KEY, JSON.stringify(purse.current));
    if (!asked) return;
    setSale(null);
    if (goods && g.current.shop) got(wear(purse.current, ...goods), ...goods); else { if (goods) keep(wear(purse.current, ...goods)); play('win'); buzz('good'); }
  });
  const treats = (sku: string) => {
    const pack = TREATS.find((x) => x.sku === sku), w = purse.current;
    if (pack) sell(sku, pack.usd, `${short(treatsIn(w, pack.hours))} treats. That is ${pack.hours} hours of salon work.`);
    else sell(sku, STARTER.usd, `Coco the poodle and ${short(treatsIn(w, STARTER.hours))} treats, together for less.`);
  };
  const lentTo = lent ? goodsOf(lent) : null, deal = !result || result.guest ? null : lent && lentTo ? (owns(wallet, ...lentTo) ? null : lent) : freeTry(wallet.rooms, untried(wallet));
  // The sound-off web run opens the result card without washing a whole room.
  if (Platform.OS === 'web') Object.assign((globalThis as any).__soggy ??= {}, { setResult, setPhase, goFront });
  const tryOut = (sku: string) => { goFront(false); load(result?.won ? at.current + 1 : at.current, 0, null, sku); play('bark'); };
  const sell = (sku: string, usd: string, what: string) => { play('tick'); till.hush(); setSale({ sku, name: nameOf(sku), usd, what }); };
  useMemo(() => world.begin(g.current.tally.dirt, thingsOf(roundOf(0)), roundOf(0).muck, 0, purse.current.look), []);

  useEffect(() => {
    if (!notes[0]) return;
    const t = setTimeout(() => setNotes((list) => list.slice(1)), 2300);
    return () => clearTimeout(t);
  }, [notes[0]?.id]);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(SAVE_KEY), AsyncStorage.getItem(WALLET_KEY)]).then(([raw, money]) => {
      const [i, b] = (raw ?? '').split(',').map(Number);
      if (b > 0) best.current = b;
      // Treats earned before the save arrived must not be lost.
      const stored = readWallet(money);
      purse.current = { ...stored, treats: stored.treats + purse.current.treats };
      setWallet(purse.current);
      saved.current = true;
      setReady(true);
      remind();
      if (g.current.phase === 'ready' && !g.current.shop && !g.current.salon) load(i > 0 ? i : 0);
    }).catch(() => {});
    AsyncStorage.getItem(SOUND_KEY).then((v) => { if (v === 'off') { setSoundOn(false); setSound(false); } }).catch(() => {});
    // Until the save arrives there is no telling how long the salon was left alone.
    let beat = 0;
    const work = setInterval(() => {
      if (!saved.current) return;
      const w = purse.current, r = settle(w.salon, Date.now(), crew(w)), next = { ...w, treats: w.treats + r.earned, salon: r.salon }, long = r.away >= AWAY_S;
      if (++beat % 10 === 0 || long) keep(next); else hold(next);
      if (long && r.earned) setBack((n) => n + r.earned);
      if (g.current.salon) syncSalon();
    }, 1000);
    // Sound waits until the first picture is up, so it can't hold the launch.
    const timer = setTimeout(startSound, 900);
    const away = AppState.addEventListener('change', (to) => { if (to === 'active') setToday(dayOf(new Date())); if (to !== 'inactive') remind(); });
    return () => { clearTimeout(timer); clearInterval(work); away.remove(); };
  }, []);

  const end = () => {
    const now = g.current, r = roundNow(), mess = Math.round(covered(now.tally.dirt) * 100), won = !now.guest && passed(r, now.tally), day = dayOf(new Date());
    now.phase = 'done';
    now.down = false;
    world.leave();
    play('bark');
    const isBest = !now.guest && mess > best.current;
    if (isBest) best.current = mess;
    if (!now.guest) AsyncStorage.setItem(SAVE_KEY, `${won ? at.current + 1 : at.current},${best.current}`).catch(() => {});
    const score = now.guest ? scoreOf(now.guest, now.tally) : 0, medal = now.guest ? medalOf(now.guest, score) : 'bronze', fresh = !!now.guest && !purse.current.friends.includes(now.guest.dog.id);
    const pay = now.guest ? Math.max(MEDAL_PAY[medal], Math.round(income(purse.current) * (MEDAL_PAY[medal] / 40))) : payFor(won, mess);
    keep({ ...purse.current, treats: purse.current.treats + pay, rooms: purse.current.rooms + (won ? 1 : 0) });
    if (now.guest) keep({ ...purse.current, daily: { day, score }, friends: fresh ? [...purse.current.friends, now.guest.dog.id] : purse.current.friends });
    if (won) rush(WIN_RUSH_S);
    setPhase('done');
    const id = at.current;
    setTimeout(() => {
      if (g.current !== now || at.current !== id || now.phase !== 'done') return;
      // A second chance counts the same room again, so only what is new goes to the jobs.
      const t = now.tally, c = now.counted;
      const good = won || !!now.guest;
      play(good ? 'win' : 'lose');
      if (good) world.cheer();
      buzz(good ? 'good' : 'bad');
      attend();
      did({ rooms: won ? 1 : 0, mess, blast: t.blasts - c.blasts, cake: t.cake - c.cake, daily: now.guest ? 1 : 0 });
      now.counted = { blasts: t.blasts, cake: t.cake };
      remind();
      setResult({ mess, got: reached(r, now.tally), won, near: reached(r, now.tally) >= r.goal.need * 0.6, woken: woke(r, now.tally), best: isBest, pay, ...(now.guest && { guest: { score, medal, fresh } }) });
      if (won || medal === 'gold') goodMoment(() => g.current === now && at.current === id && now.phase === 'done' && !now.shop && !now.salon);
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
      const more = Math.round(run.mud * 1.8);
      if (run.bones) earn(run.bones);
      if (more) rush(more);
      attend();
      did({ runs: 1, bones: run.bones, mud: Math.round(run.mud) });
      remind();
      play('win'); buzz('good');
      setHome({ mud: Math.round(run.mud), bones: run.bones, extra: extraOf(run.mud), rush: more });
      setPhase('home');
    }
  };

  const frame = (dt: number) => {
    if (g.current.run) { running(g.current, g.current.run, dt); return; }
    if (g.current.salon) { world.tending(dt); return; }
    const now = g.current, s = now.shake, playing = now.phase === 'play';
    if (playing) {
      if (step(s, dt, seconds())) {
        now.tally.blasts++;
        world.spray(Math.round(90 * (now.guest?.blast ?? 1)), s.aimX, s.aimY, true, 0.8);
        world.mega();
        play('mega'); buzz('heavy');
        say(['MEGA SHAKE!', 'SPLOOOSH!', 'SO SOGGY!'][now.tally.blasts % 3]);
      }
      now.owed += s.power * s.power * 34 * (now.guest?.wet ?? 1) * dt;
      const whole = Math.floor(now.owed);
      if (whole) { now.owed -= whole; world.spray(whole, s.aimX, s.aimY, false, feel(s.rate) === 'good' ? 0.45 : 0); }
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
      setHud({ rate: s.rate, feel: feel(s.rate), charge: s.charge, left: Math.max(0, now.left), got: now.guest ? scoreOf(now.guest, now.tally) : reached(roundNow(), now.tally), mess: Math.round(covered(now.tally.dirt) * 100) });
    }
  };

  const aim = (e: GestureResponderEvent) => {
    const { pageX: x, pageY: y } = e.nativeEvent;
    return { x, ax: Math.max(-1, Math.min(1, (x / width - 0.5) * 2.6)), ay: Math.max(-1, Math.min(1, (0.55 - y / height) * 2.8)) };
  };
  /** A tap washes a little; so does every stretch of rubbing. */
  const scrub = (e: GestureResponderEvent) => {
    const { pageX: x, pageY: y } = e.nativeEvent, i = world.stationAt((x / width) * 2 - 1, 1 - (y / height) * 2);
    g.current.from = { x, y };
    if (i < 0 || !world.scrub(i)) return;
    setRubbed(true); play('flap', 0.6); buzz('light');
    const c = combo.current, now = Date.now();
    c.n = now - c.at < 1200 ? c.n + 1 : 1; c.at = now;
    did({ combo: c.n });
    if (c.n % 5 === 0) { world.party(i); say(`COMBO x${c.n}`); play('cake', 0.7); buzz('good'); }
  };
  const press = (e: GestureResponderEvent) => {
    if (g.current.salon) { scrub(e); return; }
    const now = g.current, { x } = aim(e);
    now.down = true; now.mid = x;
    now.from = { x, y: e.nativeEvent.pageY };
    touch(now.shake, x);
  };
  const drag = (e: GestureResponderEvent) => {
    const now = g.current;
    if (now.salon) { if (Math.hypot(e.nativeEvent.pageX - now.from.x, e.nativeEvent.pageY - now.from.y) > 45) scrub(e); return; }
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
    if (now.shop || inFront.current) return;
    if (!rub(now.shake, x, ax, ay, seconds())) return;
    if (now.phase === 'ready') { now.phase = 'play'; setPhase('play'); }
    play('flap', 0.3 + now.shake.power * 0.6);
    if (feel(now.shake.rate) === 'good') buzz('light');
  };
  const release = () => { g.current.down = false; };

  const flipSound = () => { const v = !sound; setSoundOn(v); setSound(v); AsyncStorage.setItem(SOUND_KEY, v ? 'on' : 'off').catch(() => {}); };
  const need = guest ? goldAt(guest) : round.goal.need;
  const unit = guest ? '' : round.goal.kind === 'mess' || round.goal.kind === 'side' ? '%' : '';
  const outside = phase === 'run' || phase === 'home';
  const done = Math.min(1, hud.got / need);

  return (
    <View style={s.root}>
      <View style={StyleSheet.absoluteFill}>
        <Canvas flat camera={world.camera}><Loop world={world} onFrame={frame} /></Canvas>
      </View>
      <View style={StyleSheet.absoluteFill} testID="pad" onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={press} onResponderMove={drag} onResponderRelease={release} onResponderTerminate={release} />

      {!shop && !salon && (
        <View pointerEvents="box-none" style={[s.top, { paddingTop: inset.top + 8 }]}>
          <View style={s.row} pointerEvents="box-none">
            {phase === 'ready' && !front && !guest && (
              <Pressable onPress={() => { goFront(true); play('tick'); }} hitSlop={10} accessibilityRole="button" accessibilityLabel="Menu" style={s.round}>
                <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M3 12l9-8 9 8M6 10v10h4v-6h4v6h4V10" fill="none" stroke="#243056" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" /></Svg>
              </Pressable>
            )}
            {!front && <View style={[s.pill, outside && { backgroundColor: '#FF8A2B' }]}><Text style={s.pillText}>{outside ? 'MUD RUN' : guest ? 'TODAY' : `ROOM ${n + 1}`}</Text></View>}
            {phase === 'ready' || phase === 'done'
              ? <View style={{ flex: 1, alignItems: 'flex-end' }}><Purse treats={wallet.treats} onPress={() => openShop('more')} /></View>
              : <View style={s.clock}><View style={[s.clockFill, { width: `${(outside ? runHud.far : hud.left / g.current.total) * 100}%` }, !outside && hud.left < 5 && { backgroundColor: '#FF4D5E' }]} /></View>}
            {front && phase === 'ready' && <More font={font} ink={INK} look={s.round} onTap={() => play('tick')} />}
            <Pressable onPress={flipSound} hitSlop={12} accessibilityRole="button" accessibilityLabel={sound ? 'Turn sound off' : 'Turn sound on'} style={s.round}>
              <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={sound ? 'M4 9v6h4l5 4V5L8 9H4zm12-1a5 5 0 010 8M18.5 5.5a9 9 0 010 13' : 'M4 9v6h4l5 4V5L8 9H4zm12 0l5 6m0-6l-5 6'} fill="none" stroke="#243056" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" /></Svg>
            </Pressable>
          </View>
          {front && phase === 'ready' && <View pointerEvents="none" style={{ alignItems: 'center' }}><Outlined text="SOGGY" style={s.logo} /></View>}
          {((phase === 'ready' && !front) || phase === 'play') && (
            <View pointerEvents="none" style={s.goal}>
              <Text style={s.goalText}>{guest ? `${guest.dog.name}\n${guest.what}` : wording(round)}</Text>
              <View style={s.bar}><View style={[s.barFill, { width: `${done * 100}%` }, done >= 1 && { backgroundColor: '#2FC46B' }]} /><Text style={s.barText}>{guest ? (done >= 1 ? `${hud.got}  GOLD!` : `${hud.got} / ${need} FOR GOLD`) : done >= 1 ? 'DONE!' : `${hud.got}${unit} / ${need}${unit}`}</Text></View>
            </View>
          )}
          {phase === 'ready' && guest && <Btn small label="MAYBE LATER" color="#7C5CFF" onPress={() => { goFront(true); load(at.current, spare.current); }} style={{ alignSelf: 'center', height: 40 }} />}
          {front && phase === 'ready' && (
            <View style={s.doors} pointerEvents="box-none">
              <Btn small label="SHOP" color="#FF4D8D" onPress={() => openShop('dog')} style={s.door} />
              <View style={{ flex: 1 }}>
                <Btn small label="SALON" color="#7C5CFF" onPress={openSalon} style={{ paddingHorizontal: 8 }} />
                {canGrow(wallet) && <View pointerEvents="none" style={s.dot}><Text style={s.dotText}>!</Text></View>}
              </View>
              <Btn small label="MUD RUN" color="#FF8A2B" onPress={() => startRun(at.current)} style={s.door} />
            </View>
          )}
          {front && phase === 'ready' && (
            <>
              <View style={s.doors} pointerEvents="box-none"><DailyCard day={today} score={wallet.daily.day === today ? wallet.daily.score : null} onPress={openDaily} /></View>
              <View style={s.doors} pointerEvents="box-none">
                <Btn small label="TO-DO" color="#12B85A" onPress={() => { setTodo(true); play('tick'); }} style={s.door} />
                <View style={{ flex: 1 }}>
                  <Btn small label="BADGES" color="#1E8BFF" onPress={() => { setMedals(true); play('tick'); }} style={{ paddingHorizontal: 8 }} />
                  <Count n={readyIn(wallet)} />
                </View>
              </View>
            </>
          )}
          {phase === 'run' && (
            <View pointerEvents="none" style={s.row}>
              <View style={[s.bar, s.mud]}><View style={[s.barFill, { width: `${runHud.mud}%`, backgroundColor: '#B5743F' }]} /><Text style={s.barText}>{`MUD ${Math.round(runHud.mud)}%   +${extraOf(runHud.mud)} SEC`}</Text></View>
              <View style={s.purse}><Bone /><Text style={s.purseText}>{runHud.bones}</Text></View>
            </View>
          )}
        </View>
      )}

      {shout && (phase === 'play' || phase === 'run' || salon) && <Shout key={shout.id} text={shout.text} hue={shout.id} low={salon} />}
      {front && phase === 'ready' && !shop && !salon && <PlayBtn room={n + 1} bottom={inset.bottom + 26} onPress={() => { goFront(false); play('bark'); }} />}
      {phase === 'ready' && !front && !shop && !salon && !medals && <Hint bottom={inset.bottom + 40} />}
      {phase === 'run' && runHud.far < 0.12 && <View pointerEvents="none" style={[s.hint, { bottom: inset.bottom + 40 }]}><Outlined text={'SWIPE TO CHANGE LANES\nSWIPE UP TO JUMP'} style={s.hintText} /></View>}
      {phase === 'play' && <Meter hud={hud} bottom={inset.bottom + 26} />}
      {result?.guest && (
        <Sheet bottom={inset.bottom + 22}>
          <Text style={s.cardTitle}>{result.woken ? 'You woke the cat!' : `${g.current.guest?.dog.name} loved it!`}</Text>
          <MedalDog day={wallet.daily.day} medal={result.guest.medal} />
          <Text style={[s.big, { fontSize: 54, lineHeight: 60 }]}>{result.guest.score}</Text>
          <Text style={s.small}>{result.guest.fresh ? 'New friend! Your salon makes 10% more.' : 'Good to see an old friend again.'}</Text>
          <Pay treats={result.pay} />
          <Btn label="SHARE" color="#1E8BFF" onPress={() => share(wallet.daily.day, result.guest!.score)} style={s.wide} />
          <Btn small label="BACK TO THE ROOMS" onPress={() => load(at.current, spare.current)} style={s.wide} />
        </Sheet>
      )}
      {result && !result.guest && (
        <Card result={result} unit={unit} need={round.goal.need} bottom={inset.bottom + 22} onNext={() => (result.won ? next() : load(n))} onAgain={() => load(n)}
          near={deal ? <Offer sku={deal} keep={!!lent} till={till} onTry={() => tryOut(deal)} /> : <Near row={nearOf(wallet)} onPress={() => setMedals(true)} />} onMore={result.won || result.woken || g.current.more ? null : more} onShop={() => openShop('dog')} onSalon={openSalon} />
      )}
      {home && (
        <Sheet bottom={inset.bottom + 22}>
          <Text style={s.cardTitle}>{home.mud >= 75 ? 'Filthy!' : home.mud >= 35 ? 'Nice and muddy!' : 'Way too clean!'}</Text>
          <Text style={s.big}>+{home.extra} s</Text>
          <Text style={s.small}>more time to shake in the next room</Text>
          <Pay treats={home.bones} />
          {home.rush > 0 && <Text style={s.rush}>{`Salon earns double for ${spell(home.rush)}`}</Text>}
          <Near row={nearOf(wallet)} onPress={() => setMedals(true)} />
          <Btn label="GO SHAKE!" onPress={() => load(at.current, home.extra)} style={s.wide} />
        </Sheet>
      )}

      {salon && (
        <>
          <View pointerEvents="box-none" style={[s.top, { paddingTop: inset.top + 8 }]}>
            <View style={[s.row, { justifyContent: 'space-between' }]} pointerEvents="box-none">
              <Btn small label="PLAY" name="Back to the room" onPress={closeSalon} style={{ height: 40 }} />
              <Purse treats={wallet.treats} />
            </View>
            <Earnings wallet={wallet} now={Date.now()} />
          </View>
          {plus.map((p) => <PlusOne key={p.id} p={p} onEnd={() => setPlus((list) => list.filter((q) => q.id !== p.id))} />)}
          {!rubbed && <View pointerEvents="none" style={[s.hint, { bottom: SALON_SHEET + inset.bottom + 6 }]}><Outlined text="TAP THE DOGS TO WASH FASTER" style={{ ...s.hintText, fontSize: 17 }} /></View>}
          <SalonSheet wallet={wallet} bottom={inset.bottom} onGrow={grow} onHelp={hire}
            onRush={() => { rush(FREE_RUSH_S); syncSalon(); play('win'); }}
            goldPrice={till.price(GOLD.sku, GOLD.usd)} onGold={gold} />
        </>
      )}

      {shop && (
        <>
          <View pointerEvents="box-none" style={[s.top, { paddingTop: inset.top + 8 }]}><View style={{ alignItems: 'flex-end' }}><Purse treats={wallet.treats} /></View></View>
          <ShopSheet onPack={treats} wallet={wallet} till={till} bottom={inset.bottom} start={shop} onClose={closeShop} onTry={tryOn}
            onWear={(shelf, id) => { keep(wear(purse.current, shelf, id)); tryOn(shelf, id); }}
            onTreats={(shelf, id) => { const w = buyWithTreats(purse.current, shelf, id); if (w) got(w, shelf, id); }}
            onSale={(shelf, id) => { const p = itemOf(shelf, id).price; if (p && 'usd' in p) sell(skuOf(shelf, id), p.usd, 'Yours forever.'); }}
            onClub={() => sell(CLUB.sku, CLUB.usd, CLUB.what)} onGold={gold} />
        </>
      )}
      {back > 0 && phase === 'ready' && !shop && !sale && (
        <View style={s.veil}>
          <Sheet bottom={inset.bottom + 22}>
            <Text style={s.cardTitle}>Welcome back!</Text>
            <Text style={s.small}>While you were away, your salon made</Text>
            <View style={[s.pay, { marginVertical: 8 }]}><Bone size={44} /><Text style={[s.big, { fontSize: 54, lineHeight: 60, color: '#C98200' }]}>{short(back)}</Text></View>
            <Btn label="COLLECT" onPress={() => { setBack(0); play('win'); }} style={s.wide} />
          </Sheet>
        </View>
      )}
      {todo && <Todo wallet={wallet} day={today} onNudge={() => answer(wallet.nudge !== 'on')} onClose={() => setTodo(false)} />}
      {medals && <Badges rows={rowsOf(wallet)} bottom={inset.bottom} onTake={take} onClose={() => { setMedals(false); play('tick'); }} />}
      {phase === 'ready' && !guest && !shop && !salon && !todo && !medals && !back && wallet.streak.days > 0 && wallet.nudge === 'new' && <AskNudge day={today} onYes={() => answer(true)} onNo={() => answer(false)} />}
      {notes[0] && <Toast key={notes[0].id} note={notes[0]} top={inset.top + 6} />}
      {sale && <SaleBox sale={sale} till={till} onNo={() => setSale(null)} />}
    </View>
  );
}

const spell = (sec: number) => (sec >= 90 ? `${Math.round(sec / 60)} minutes` : `${sec} seconds`);

const NEON = ['#FF2E88', '#FF7A1A', '#8B3DFF', '#1E8BFF', '#12B85A'];
function Shout({ text, hue, low }: { text: string; hue: number; low: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(); }, []);
  const color = NEON[hue % NEON.length];
  return (
    <>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 12, borderRadius: 44, borderColor: color, opacity: v.interpolate({ inputRange: [0, 0.1, 0.8], outputRange: [0, 0.9, 0], extrapolate: 'clamp' }) }]} />
    <Animated.View pointerEvents="none" style={[s.shout, low && { top: '18%' }, { opacity: v.interpolate({ inputRange: [0, 0.08, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ rotate: '-5deg' }, { scale: v.interpolate({ inputRange: [0, 0.18, 0.3, 1], outputRange: [0.3, 1.25, 1, 1.08] }) }] }]}>
      <Outlined text={text} style={{ ...s.shoutText, color }} />
    </Animated.View>
    </>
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

function PlayBtn({ room, bottom, onPress }: { room: number; bottom: number; onPress: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const beat = (to: number) => Animated.timing(v, { toValue: to, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([beat(1), beat(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View style={[s.play, { bottom, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }]}>
      <Btn label={room > 1 ? `PLAY ROOM ${room}` : 'PLAY'} name="Play" onPress={onPress} style={{ height: 72, borderRadius: 26 }} />
    </Animated.View>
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
  <Pressable accessibilityRole="button" accessibilityLabel={`${treats} treats`} disabled={!onPress} onPress={onPress} hitSlop={8} style={s.purse}><Bone /><Text style={s.purseText}>{short(treats)}</Text></Pressable>
);
const Pay = ({ treats }: { treats: number }) => <View style={s.pay}><Bone size={26} /><Text style={s.payText}>+{treats}</Text></View>;

type CardProps = { result: Result; unit: string; need: number; bottom: number; onNext: () => void; onAgain: () => void; near: ReactNode; onMore: (() => void) | null; onShop: () => void; onSalon: () => void };
function Card({ result: r, unit, need, bottom, onNext, onAgain, near, onMore, onShop, onSalon }: CardProps) {
  return (
    <Sheet bottom={bottom}>
      <Text style={s.cardTitle}>{title(r)}</Text>
      <Text style={s.big}>{r.mess}%</Text>
      <Text style={s.small}>{r.best ? 'of the room is soggy. New best!' : 'of the room is soggy'}</Text>
      {!r.won && !r.woken && <Text style={s.small}>Goal: {r.got}{unit} of {need}{unit}</Text>}
      <Pay treats={r.pay} />
      {r.won && <Text style={s.rush}>{`Salon earns double for ${spell(WIN_RUSH_S)}`}</Text>}
      {near}
      <Btn label={r.won ? 'NEXT ROOM' : 'TRY AGAIN'} onPress={onNext} style={s.wide} />
      {onMore ? <Btn small label={`${EXTRA_S} MORE SECONDS`} color="#7C5CFF" onPress={onMore} style={s.wide} /> : null}
      <View style={s.links}>
        {r.won && <Pressable accessibilityRole="button" onPress={onAgain} hitSlop={8}><Text style={s.link}>Shake again</Text></Pressable>}
        {r.won && <Pressable accessibilityRole="button" onPress={() => brag(`🐶💦 I soaked ${r.mess}% of the room in Soggy. Beat that.`)} hitSlop={8}><Text style={[s.link, { color: '#0085C7' }]}>Share</Text></Pressable>}
        <Pressable accessibilityRole="button" onPress={onSalon} hitSlop={8}><Text style={[s.link, { color: '#7C5CFF' }]}>Salon</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={onShop} hitSlop={8}><Text style={[s.link, { color: '#E0307A' }]}>Shop</Text></Pressable>
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#EEF1F8', overflow: 'hidden' },
  top: { position: 'absolute', left: 14, right: 14, top: 0, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { ...font, fontSize: 62, lineHeight: 68, color: '#FF4D8D', textAlign: 'center' },
  play: { position: 'absolute', left: 40, right: 40 },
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
  links: { flexDirection: 'row', gap: 22 },
  doors: { flexDirection: 'row', gap: 8 },
  door: { flex: 1, paddingHorizontal: 8 },
  dot: { position: 'absolute', right: 0, top: -9, width: 25, height: 25, borderRadius: 13, borderWidth: 3, borderColor: INK, backgroundColor: '#FFC22E', alignItems: 'center', justifyContent: 'center' },
  dotText: { ...font, fontSize: 14, lineHeight: 18 },
  rush: { ...font, fontSize: 15, color: '#7C5CFF' },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,32,63,0.55)' },
  mud: { flex: 1, height: 30, borderRadius: 15, borderWidth: 3, borderColor: INK, backgroundColor: '#fff' },
  purse: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 36, borderRadius: 18, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 11 },
  purseText: { ...font, fontSize: 18 },
  pay: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  payText: { ...font, fontSize: 24, color: '#C98200' },
  link: { ...font, fontSize: 16, color: '#5A6588', paddingVertical: 8 },
});
