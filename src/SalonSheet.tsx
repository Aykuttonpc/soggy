import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { GOLD, HOURS, MILES, STATIONS, costOf, helpCost, nextMile, rushLeft, short, tierOf } from './idle';
import { crew, income, type Wallet } from './shop';
import { Bone, Btn, INK, Outlined, font } from './ui';

export const SALON_SHEET = 300;
const native = Platform.OS !== 'web';
const HELP = STATIONS.length;
const BACKS = ['#FFB3D4', '#FFCB94', '#A3E8FF', '#CDB8FF', '#FFE07A', '#B9C6F2'];

/** Whether something in the salon can be bought right now. */
export const canGrow = (w: Wallet) => [...STATIONS.map((_, i) => costOf(w.salon, i)), helpCost(w.salon)].some((c) => c !== null && c <= w.treats);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Icon({ i, size = 38 }: { i: number; size?: number }) {
  const line = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {i === 0 && <G {...line}><Circle cx={13} cy={14} r={5} fill="#fff" /><Circle cx={22} cy={11} r={6} fill="#fff" /><Circle cx={30} cy={16} r={4} fill="#fff" /><Path d="M4 19h32c0 10-4 15-9 15H13C8 34 4 29 4 19z" fill="#FF4D8D" /></G>}
      {i === 1 && <G {...line}><Path d="M5 11a8 8 0 018-7h14l8-2v18l-8-2H13a8 8 0 01-8-7z" fill="#FF8A2B" /><Path d="M12 18l3 16h7l-3-16z" fill="#fff" /><Circle cx={13} cy={11} r={3} fill="#fff" /></G>}
      {i === 2 && <G {...line}><Path d="M7 23v8M12 23v9M17 23v9M22 23v8" /><Rect x={3} y={12} width={23} height={12} rx={5} fill="#25C2D8" /><Rect x={24} y={14} width={14} height={7} rx={3.5} fill="#C9782E" /></G>}
      {i === 3 && <G {...line}><Path d="M20 20L5 9v22zM20 20L35 9v22z" fill="#7C5CFF" /><Circle cx={20} cy={20} r={5} fill="#FFC22E" /></G>}
      {i === 4 && <G {...line}><Path d="M6 32L3 11l10 7 7-13 7 13 10-7-3 21z" fill="#FFC22E" /><Circle cx={20} cy={25} r={3} fill="#FF4D8D" /></G>}
      {i === HELP && <G {...line}><Path d="M7 17L6 4l9 6h10l9-6-1 13c2 12-5 18-13 18S5 29 7 17z" fill="#8C93A8" /><Ellipse cx={14} cy={20} rx={3.5} ry={4} fill="#D8F24B" /><Ellipse cx={26} cy={20} rx={3.5} ry={4} fill="#D8F24B" /><Path d="M17 28q3 3 6 0" fill="none" /></G>}
    </Svg>
  );
}

type Props = { wallet: Wallet; bottom: number; onGrow: (i: number) => boolean; onHelp: () => void; onRush: () => void; goldPrice: string; onGold: () => void };
export function SalonSheet({ wallet, bottom, onGrow, onHelp, onRush, goldPrice, onGold }: Props) {
  const v = useRef(new Animated.Value(0)).current, held = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => { if (held.current) clearInterval(held.current); held.current = null; };
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 9, tension: 80, useNativeDriver: native }).start(); return stop; }, []);
  const salon = wallet.salon;
  const cell = (i: number, name: string, tag: string, cost: number | null, note: string, fill: number, act: () => void) => {
    const ok = cost !== null && cost <= wallet.treats;
    return (
      <Pressable key={name} testID={`grow-${i}`} accessibilityRole="button" accessibilityLabel={cost === null ? `${name}, full` : `${name}, ${short(cost)} treats`} accessibilityState={{ disabled: !ok }} onPress={act}
        delayLongPress={350} onLongPress={() => { stop(); if (i < HELP) held.current = setInterval(() => { if (!onGrow(i)) stop(); }, 110); }} onPressOut={stop}
        style={({ pressed }) => [s.cell, { backgroundColor: BACKS[i] }, ok && s.can, pressed && { transform: [{ scale: 0.95 }] }]}>
        <View style={s.head}><Icon i={i} size={32} /><Text numberOfLines={1} adjustsFontSizeToFit style={s.tag}>{tag}</Text></View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{name}</Text>
        <View style={s.bar}><View style={[s.fill, { width: `${fill * 100}%` }]} /><Text style={s.note}>{note}</Text></View>
        <View style={[s.price, { backgroundColor: ok ? '#2FC46B' : '#9AA3BD' }]}>{cost === null ? <Text style={s.cost}>MAX</Text> : <><Bone size={17} /><Text style={s.cost}>{short(cost)}</Text></>}</View>
      </Pressable>
    );
  };
  const help = helpCost(salon);
  return (
    <Animated.View style={[s.sheet, { height: SALON_SHEET + bottom, paddingBottom: bottom + 8, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [SALON_SHEET + bottom, 0] }) }] }]}>
      <View style={s.grid}>
        {STATIONS.map((t, i) => {
          const level = salon.levels[i], mile = nextMile(level), from = MILES[tierOf(level) - 1] ?? 0;
          return cell(i, t.name, level ? `Lv ${level}` : 'NEW', costOf(salon, i), !level ? 'Open it' : mile ? `x2 at Lv ${mile}` : 'Best!', !level ? 0 : mile ? (level - from) / (mile - from) : 1, () => { onGrow(i); });
        })}
        {cell(HELP, 'Night cat', `${HOURS[salon.help]} h`, help, help === null ? 'All day!' : `Works ${HOURS[salon.help + 1]} h`, salon.help / (HOURS.length - 1), onHelp)}
      </View>
      <View style={s.deals}>
        {rushLeft(salon, Date.now()) ? <View style={[s.deal, s.gold]}><Text style={s.goldText}>x2 IS ON</Text></View>
          : <Btn small label="x2 FOR 10 MIN" color="#7C5CFF" onPress={onRush} style={s.deal} />}
        {salon.gold ? <View style={[s.deal, s.gold]}><Text style={s.goldText}>GOLDEN TOUCH ON</Text></View>
          : <Btn small label={`x2 FOREVER ${goldPrice}`} name={`${GOLD.name}, ${goldPrice}`} color="#FF4D8D" onPress={onGold} style={s.deal} />}
      </View>
    </Animated.View>
  );
}

/** What the salon makes, and why. */
export function Earnings({ wallet, now }: { wallet: Wallet; now: number }) {
  const left = rushLeft(wallet.salon, now), more = crew(wallet) - 1;
  return (
    <View pointerEvents="none" style={s.earn}>
      <View style={s.rate}><Bone size={26} /><Text testID="rate" style={s.rateText}>{short(income(wallet) * (left ? 2 : 1))}</Text><Text style={s.per}>a minute</Text></View>
      <Text style={[s.why, left > 0 && { color: '#E0307A' }]}>{left ? `DOUBLE TIME ${clock(left)}` : more ? `+${more * 10}% from your ${more + 1} dogs` : 'Win a room for x2'}</Text>
    </View>
  );
}

export type Plus = { id: number; x: number; y: number; n: number };
export function PlusOne({ p, onEnd }: { p: Plus; onEnd: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 950, easing: Easing.out(Easing.quad), useNativeDriver: native }).start(onEnd); }, []);
  return (
    <Animated.View pointerEvents="none" style={[s.plus, { left: p.x - 60, top: p.y - 20, opacity: v.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -54] }) }] }]}>
      <Bone size={22} /><Outlined text={`+${short(p.n)}`} style={s.plusText} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 4, borderBottomWidth: 0, borderColor: INK, padding: 10, gap: 8 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'space-between' },
  cell: { width: '32.2%', height: 111, borderRadius: 18, borderWidth: 3, borderColor: '#C9D0E2', padding: 5, alignItems: 'center', justifyContent: 'space-between' },
  can: { borderColor: '#2FC46B' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', paddingHorizontal: 3 },
  tag: { ...font, fontSize: 17, flexShrink: 1 },
  name: { ...font, fontSize: 14 },
  bar: { alignSelf: 'stretch', height: 15, borderRadius: 8, backgroundColor: '#fff', overflow: 'hidden', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#FFC22E' },
  note: { ...font, fontSize: 11, textAlign: 'center' },
  price: { alignSelf: 'stretch', height: 25, borderRadius: 13, flexDirection: 'row', gap: 3, alignItems: 'center', justifyContent: 'center' },
  cost: { ...font, color: '#fff', fontSize: 16 },
  deals: { flexDirection: 'row', gap: 8 },
  deal: { flex: 1, paddingHorizontal: 8 },
  gold: { height: 46, borderRadius: 23, backgroundColor: '#FFC22E', borderWidth: 3, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  goldText: { ...font, fontSize: 16 },
  earn: { alignSelf: 'center', alignItems: 'center', backgroundColor: '#fff', borderRadius: 20, borderWidth: 3, borderColor: INK, paddingHorizontal: 16, paddingVertical: 5 },
  rate: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rateText: { ...font, fontSize: 28 },
  per: { ...font, fontSize: 16, color: '#5A6588' },
  why: { ...font, fontSize: 14, color: '#1FA657' },
  plus: { position: 'absolute', width: 120, flexDirection: 'row', gap: 2, alignItems: 'center', justifyContent: 'center' },
  plusText: { ...font, fontSize: 26, color: '#C98200' },
});
