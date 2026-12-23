import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GUESTS, giftOf, guestOf, medalOf, visit, type Medal } from './daily';
import { short } from './idle';
import { income, type Wallet } from './shop';
import { payOf, sayOf, wantOf, type Open } from './tasks';
import { Bone, Btn, DogFace, INK, Outlined, font } from './ui';

const native = Platform.OS !== 'web';
export const MEDAL: Record<Medal, string> = { gold: '#FFC22E', silver: '#C3CEE2', bronze: '#E0894A' };
export const Flame = ({ size }: { size: number }) => <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 1.5c1 4 6 6 6 12a6 6 0 01-12 1c0-3 1.5-4 2-7 1.5 1 2 2 2.5 3.5C12 8 12.5 5 12 1.5z" fill="#FF7A1A" stroke={INK} strokeWidth={2} strokeLinejoin="round" /><Path d="M12 12c1 2 2.5 2.5 2.5 4.5a2.5 2.5 0 01-5 0c0-1.5 1.5-2.5 2.5-4.5z" fill="#FFE45C" /></Svg>;

/** A finished try turns the card into the score, with a button to show it off. */
export function DailyCard({ day, score, onPress }: { day: number; score: number | null; onPress: () => void }) {
  const g = guestOf(day), v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const swing = (to: number) => Animated.timing(v, { toValue: to, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([swing(1), swing(-1)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={score === null ? `Dog of the day: ${g.dog.name}` : 'Share your score'} onPress={onPress} style={({ pressed }) => [s.daily, pressed && { transform: [{ scale: 0.97 }] }]}>
      <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) }] }}><DogFace d={g.dog} size={44} /></Animated.View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={s.tag}>{score === null ? 'DOG OF THE DAY' : 'TODAY YOU GOT'}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{score === null ? g.dog.name : score}</Text>
      </View>
      <View style={[s.go, score !== null && { backgroundColor: MEDAL[medalOf(g, score)] }]}><Text style={s.goText}>{score === null ? 'GO!' : 'SHARE'}</Text></View>
    </Pressable>
  );
}

export function MedalDog({ day, medal }: { day: number; medal: Medal }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 4, tension: 60, useNativeDriver: native }).start(); }, []);
  return <Animated.View style={[s.medal, { backgroundColor: MEDAL[medal], transform: [{ scale: v }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '-6deg'] }) }] }]}><DogFace d={guestOf(day).dog} size={66} /></Animated.View>;
}

export const TaskRow = ({ task, rate }: { task: Open; rate: number }) => {
  const want = wantOf(task.k);
  return (
    <View style={s.task}>
      <View style={[s.fill, { width: `${(task.at / want) * 100}%` }]} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={s.taskText}>{sayOf(task.k)}</Text>
      <Text style={s.count}>{`${task.at}/${want}`}</Text>
      <View style={s.pay}><Bone size={18} /><Text style={s.taskText}>{short(payOf(task.k, rate))}</Text></View>
    </View>
  );
};

const Head = ({ children }: { children: ReactNode }) => <Text style={s.label}>{children}</Text>;
export function Todo({ wallet: w, day, onNudge, onClose }: { wallet: Wallet; day: number; onNudge: () => void; onClose: () => void }) {
  const played = w.streak.days > 0 && w.streak.last === day, next = played ? w.streak.days : visit(w.streak, day).days, have = played ? next : next - 1, week = Math.floor((next - 1) / 7) * 7, rate = income(w), on = w.nudge === 'on';
  return (
    <View style={s.veil}>
      <Outlined text="TO-DO" style={s.head} />
      {w.tasks.map((t) => <TaskRow key={t.k} task={t} rate={rate} />)}
      <View style={s.box}>
        <View style={s.line}><Flame size={26} /><Text style={s.big}>{`${have} ${have === 1 ? 'DAY' : 'DAYS'} IN A ROW`}</Text></View>
        <View style={s.week}>
          {Array.from({ length: 7 }, (_, i) => {
            const n = week + i + 1, done = n < next || (n === next && played);
            return (
              <View key={n} style={[s.day, done && { backgroundColor: '#FF7A1A' }, n === next && !played && { backgroundColor: '#FFC22E' }]}>
                <Text style={[s.dayText, done && s.white]}>{n}</Text><Text numberOfLines={1} style={[s.gift, done && s.white]}>+{short(giftOf(n, rate))}</Text>
              </View>
            );
          })}
        </View>
        <Text style={s.small}>Play once a day. Missing one is fine.</Text>
      </View>
      <View style={s.box}>
        <Head>{`FRIENDS ${w.friends.length}/${GUESTS.length}  •  +10% SALON EACH`}</Head>
        <View style={s.faces}>
          {GUESTS.map(({ dog }) => (w.friends.includes(dog.id) ? <DogFace key={dog.id} d={dog} size={44} /> : <View key={dog.id} style={s.hole}><Text style={s.ask}>?</Text></View>))}
        </View>
      </View>
      <Pressable accessibilityRole="switch" accessibilityLabel="Reminders" accessibilityState={{ checked: on }} onPress={onNudge} style={s.toggle}>
        <Text style={[s.taskText, { flex: 1 }]}>REMINDERS</Text>
        <View style={[s.track, on && { backgroundColor: '#2FC46B', alignItems: 'flex-end' }]}><View style={s.knob} /></View>
      </Pressable>
      <Btn label="GOT IT" onPress={onClose} style={s.wide} />
    </View>
  );
}

export const AskNudge = ({ day, onYes, onNo }: { day: number; onYes: () => void; onNo: () => void }) => (
  <View style={s.veil}>
    <DogFace d={guestOf(day + 1).dog} size={130} />
    <Outlined text="WANT A HEADS-UP?" style={s.head} />
    <Text style={s.soft}>{`A new dog comes by every day. Tomorrow it's ${guestOf(day + 1).dog.name}. We can tell you when it's here, and when your salon's cash box is full. Turn it off anytime in TO-DO.`}</Text>
    <Btn label="REMIND ME" onPress={onYes} style={s.wide} />
    <Btn small label="NO THANKS" color="#7C5CFF" onPress={onNo} style={s.wide} />
  </View>
);

export type Note = { id: number; title: string; text: string; pay: number };
/** Slides in for a finished job without stopping the game. */
export function Toast({ note, top }: { note: Note; top: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 2300, easing: Easing.linear, useNativeDriver: native }).start(); }, []);
  return (
    <Animated.View pointerEvents="none" style={[s.toast, { top, transform: [{ translateY: v.interpolate({ inputRange: [0, 0.1, 0.14, 0.88, 1], outputRange: [-170, 6, 0, 0, -170] }) }] }]}>
      <View style={{ flex: 1 }}><Text style={s.done}>{note.title}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.taskText}>{note.text}</Text></View>
      <Bone size={28} /><Text style={s.big}>+{short(note.pay)}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,32,63,0.86)', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 9 },
  head: { ...font, color: '#FF4D8D', fontSize: 34, lineHeight: 40, textAlign: 'center' },
  soft: { ...font, color: '#fff', fontSize: 17, lineHeight: 24, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
  white: { color: '#fff' },
  daily: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 56, borderRadius: 20, borderWidth: 3, borderColor: INK, backgroundColor: '#1E8BFF', paddingHorizontal: 8 },
  tag: { ...font, color: '#FFE45C', fontSize: 12 },
  name: { ...font, color: '#fff', fontSize: 20, lineHeight: 24 },
  go: { backgroundColor: '#FFC22E', borderRadius: 13, borderWidth: 3, borderColor: INK, paddingHorizontal: 9, height: 34, justifyContent: 'center' },
  goText: { ...font, fontSize: 15 },
  medal: { width: 92, height: 92, borderRadius: 46, borderWidth: 4, borderColor: INK, alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  task: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, borderRadius: 14, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 10, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#8DEBB1' },
  taskText: { ...font, fontSize: 16, flexShrink: 1 },
  count: { ...font, fontSize: 14, color: '#5A6588' },
  pay: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto' },
  box: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 20, borderWidth: 3, borderColor: INK, padding: 9, gap: 6, alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  big: { ...font, fontSize: 21 },
  label: { ...font, fontSize: 14, color: '#5A6588' },
  week: { flexDirection: 'row', gap: 4, alignSelf: 'stretch' },
  day: { flex: 1, height: 44, borderRadius: 11, borderWidth: 2, borderColor: INK, backgroundColor: '#E8ECF6', alignItems: 'center', justifyContent: 'center' },
  dayText: { ...font, fontSize: 16, lineHeight: 19 },
  gift: { ...font, fontSize: 11 },
  small: { ...font, fontSize: 13, color: '#5A6588' },
  faces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, width: 262 },
  hole: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#E8ECF6', borderWidth: 2, borderColor: '#C9D0E2', alignItems: 'center', justifyContent: 'center' },
  ask: { ...font, fontSize: 20, color: '#A7B1CB' },
  toggle: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', height: 46, borderRadius: 16, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 12 },
  track: { width: 56, height: 30, borderRadius: 15, borderWidth: 3, borderColor: INK, backgroundColor: '#C9D0E2', padding: 1, justifyContent: 'center', alignItems: 'flex-start' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', borderWidth: 2, borderColor: INK },
  toast: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFC22E', borderRadius: 18, borderWidth: 4, borderColor: INK, paddingHorizontal: 12, height: 60 },
  done: { ...font, color: '#D6246E', fontSize: 14 },
});
