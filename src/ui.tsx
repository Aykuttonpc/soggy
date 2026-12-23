import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { DogItem, MuckItem, RoomItem } from './shop';

export const INK = '#243056';
export const font: TextStyle = { fontFamily: Platform.OS === 'ios' ? 'LilitaOne' : 'LilitaOne_400Regular', color: INK };

/** Text with a thick white edge, drawn as copies because phones have no stroke for text. */
export function Outlined({ text, style }: { text: string; style: TextStyle }) {
  return (
    <View>
      {[[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]].map(([x, y], i) => <Text key={i} aria-hidden style={[style, { position: 'absolute', left: x, top: y, right: -x, color: '#fff' }]}>{text}</Text>)}
      <Text style={style}>{text}</Text>
    </View>
  );
}

export function Btn({ label, onPress, color = '#2FC46B', small, icon, style, name }: { label: string; onPress: () => void; color?: string; small?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle>; name?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name ?? label} onPress={onPress} style={({ pressed }) => [u.btn, small && u.small, { backgroundColor: color }, pressed && { transform: [{ scale: 0.96 }] }, style]}>
      {icon}
      <Text numberOfLines={1} adjustsFontSizeToFit style={[u.btnText, small && { fontSize: 18 }]}>{label}</Text>
    </Pressable>
  );
}

export const Bone = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M7.5 13.5l6-6a3 3 0 112-3.5 3 3 0 113 3.5 3 3 0 01-3.5 2.500l-6 6a3 3 0 11-2 3.5 3 3 0 11-3-3.5 3 3 0 013.5-2.500z" fill="#FFC22E" stroke={INK} strokeWidth={2} strokeLinejoin="round" /></Svg>
);
export const Film = ({ size = 20, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Rect x={2} y={4} width={20} height={16} rx={4} fill={color} stroke={INK} strokeWidth={2} /><Path d="M10 8.500l6 3.5-6 3.500z" fill={INK} /></Svg>
);

const RAINBOW = ['#FF4D5E', '#FF9A2B', '#FFD93B', '#3ECB6B', '#3C9BFF', '#9A5CFF'];
export function DogFace({ d, size }: { d: DogItem; size: number }) {
  const x = d.extra;
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      {x === 'dino' && [[19, 15], [30, 10], [41, 15]].map(([a, b]) => <Path key={a} d={`M${a - 6} ${b + 6}L${a} ${b - 8}L${a + 6} ${b + 6}z`} fill="#FF8A2B" stroke={INK} strokeWidth={2} strokeLinejoin="round" />)}
      {x === 'unicorn' && RAINBOW.map((c, i) => <Circle key={c} cx={11 + i * 7.6} cy={18 - Math.sin((i / 5) * Math.PI) * 7} r={6} fill={c} />)}
      {x === 'curls' && [[18, 14, 7], [30, 9, 9], [42, 14, 7]].map(([a, b, r]) => <Circle key={a} cx={a} cy={b} r={r} fill="#FF77AE" stroke={INK} strokeWidth={2} />)}
      <Ellipse cx={9} cy={33} rx={7} ry={15} fill={d.ear} stroke={INK} strokeWidth={2.5} />
      <Ellipse cx={51} cy={33} rx={7} ry={15} fill={d.ear} stroke={INK} strokeWidth={2.5} />
      <Circle cx={30} cy={32} r={21} fill={d.fur} stroke={INK} strokeWidth={2.5} />
      {x === 'spots' && <G fill="#2B2A33"><Circle cx={21} cy={27} r={7} /><Circle cx={42} cy={19} r={4.5} /><Circle cx={45} cy={36} r={3} /></G>}
      <Ellipse cx={30} cy={42} rx={11} ry={8.5} fill={d.pale} />
      {x === 'shades'
        ? <G><Rect x={13} y={22} width={15} height={10} rx={4} fill="#17151F" /><Rect x={32} y={22} width={15} height={10} rx={4} fill="#17151F" /><Path d="M27 25h6" stroke="#17151F" strokeWidth={3} /></G>
        : <G><Circle cx={22} cy={28} r={3.3} fill={x === 'spots' ? '#fff' : INK} /><Circle cx={38} cy={28} r={3.3} fill={INK} /></G>}
      <Ellipse cx={30} cy={37} rx={4} ry={3} fill={INK} />
      <Path d="M24 43q3 3 6 0q3 3 6 0" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      {x === 'party' && <G><Path d="M21 15L31 -1L41 15z" fill="#FF4D8D" stroke={INK} strokeWidth={2} strokeLinejoin="round" /><Path d="M25 9l12 3" stroke="#FFD93B" strokeWidth={3} /></G>}
      {x === 'crown' && <Path d="M17 16L15 2L24 8L30 0L36 8L45 2L43 16z" fill="#FFC22E" stroke={INK} strokeWidth={2} strokeLinejoin="round" />}
      {x === 'unicorn' && <Path d="M26 16L31 -2L35 16z" fill="#FFC22E" stroke={INK} strokeWidth={2} strokeLinejoin="round" />}
    </Svg>
  );
}

export function MuckDrop({ m, size }: { m: MuckItem; size: number }) {
  const dots = [[30, 31, 17], [13, 20, 7], [47, 17, 8], [50, 42, 6], [14, 46, 7], [32, 8, 5]];
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      {dots.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill={m.colors[i % m.colors.length]} />)}
      {m.colors.length > 3 && [[23, 25, 7], [37, 27, 7], [30, 39, 7]].map(([x, y, r], i) => <Circle key={`c${i}`} cx={x} cy={y} r={r} fill={m.colors[(i + 1) % m.colors.length]} />)}
      <Ellipse cx={24} cy={21} rx={5} ry={3} fill="#fff" opacity={0.7} />
    </Svg>
  );
}

export function RoomTile({ r, size }: { r: RoomItem; size: number }) {
  const t = r.theme;
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      <Path d="M4 4h52v52h-52z" fill={INK} />
      <Path d="M6 6L16 14V42L6 54z" fill={t?.side[0] ?? '#FFC2DA'} />
      <Path d="M54 6L44 14V42L54 54z" fill={t?.side[1] ?? '#B5DDFF'} />
      <Rect x={16} y={6} width={28} height={36} fill={t?.rays[0] ?? '#FFF6D2'} />
      <Path d="M30 26L20 6h7zM30 26L36 6h7zM30 26L16 24v9zM30 26L44 24v9z" fill={t?.rays[1] ?? '#FFE491'} />
      <Path d="M6 54L16 42H44L54 54z" fill={t?.floor[0] ?? '#4CC9EE'} />
      <Ellipse cx={30} cy={48} rx={11} ry={4} fill={t?.rug[0] ?? '#FF5C9A'} />
      <Path d="M16 41h28" stroke={t?.trim ?? '#7C4DF0'} strokeWidth={3} />
    </Svg>
  );
}

const u = StyleSheet.create({
  btn: { height: 56, borderRadius: 28, borderWidth: 4, borderColor: INK, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  small: { height: 46, borderRadius: 23, borderWidth: 3 },
  btnText: { ...font, color: '#fff', fontSize: 24, flexShrink: 1 },
});
