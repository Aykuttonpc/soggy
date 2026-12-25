import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Row } from './badges';
import { Bone, Btn, INK, Outlined, font } from './ui';

const STAR = 'M12 2.5l2.9 6.1 6.7.8-4.9 4.6 1.3 6.6-6-3.3-6 3.3 1.3-6.6L2.4 9.4l6.7-.8z';
const Stars = ({ n }: { n: number }) => (
  <View style={s.stars}>{[0, 1, 2].map((i) => <Svg key={i} width={15} height={15} viewBox="0 0 24 24"><Path d={STAR} fill={i < n ? '#FFC22E' : '#DDE3F0'} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" /></Svg>)}</View>
);
const show = (n: number) => (n >= 10000 ? `${Math.floor(n / 1000)}K` : `${n}`);

/** Eight badges with three stars each, all on one screen. A full one waits to be tapped. */
export function Badges({ rows, bottom, onTake, onClose }: { rows: Row[]; bottom: number; onTake: (id: string) => void; onClose: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const beat = (to: number) => Animated.timing(v, { toValue: to, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([beat(1), beat(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });
  return (
    <View style={[s.veil, { paddingBottom: bottom + 14 }]}>
      <Outlined text="BADGES" style={s.head} />
      {rows.map((r) => (
        <Animated.View key={r.id} style={[s.wide, r.ready && { transform: [{ scale }] }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={r.ready ? `Take ${r.name}` : r.name} disabled={!r.ready} onPress={() => onTake(r.id)} style={[s.row, r.ready && { backgroundColor: '#FFC22E' }]}>
            {!r.ready && <View style={[s.fill, { width: `${r.part * 100}%` }]} />}
            <View style={{ flex: 1 }}>
              <View style={s.line}><Text numberOfLines={1} style={s.name}>{r.name}</Text><Stars n={r.tier} /></View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={s.what}>{r.text}</Text>
            </View>
            <View style={s.end}>
              {r.all ? <Text style={s.name}>DONE</Text> : <View style={s.line}><Bone size={18} /><Text style={s.name}>{show(r.pay)}</Text></View>}
              {!r.all && <Text style={[s.what, r.ready && { color: '#D6246E' }]}>{r.ready ? 'TAKE IT!' : `${show(r.have)} / ${show(r.need)}`}</Text>}
            </View>
          </Pressable>
        </Animated.View>
      ))}
      <Btn label="GOT IT" onPress={onClose} style={{ ...s.wide, marginTop: 4 }} />
    </View>
  );
}

/** The badge the last round brought closest, shown where the player decides to go again. */
export function Near({ row, onPress }: { row: Row | null; onPress: () => void }) {
  if (!row) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Badge ${row.name}`} onPress={onPress} style={[s.near, row.ready && { backgroundColor: '#FFC22E' }]}>
      {!row.ready && <View style={[s.fill, { width: `${row.part * 100}%` }]} />}
      <Text numberOfLines={1} adjustsFontSizeToFit style={[s.nearText, { flexShrink: 1 }]}>{row.ready ? `${row.name} badge ready!` : row.text}</Text>
      <Text style={s.nearText}>{row.ready ? 'TAKE' : `${show(row.have)} / ${show(row.need)}`}</Text>
    </Pressable>
  );
}

export const Count = ({ n }: { n: number }) => (n ? <View pointerEvents="none" style={s.count}><Text style={s.countText}>{n}</Text></View> : null);

const s = StyleSheet.create({
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,32,63,0.9)', justifyContent: 'center', padding: 16, gap: 6 },
  head: { ...font, color: '#FF4D8D', fontSize: 34, lineHeight: 42, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, borderRadius: 16, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 10, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#8DEBB1' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { ...font, fontSize: 17, lineHeight: 21, flexShrink: 1 },
  what: { ...font, fontSize: 13, lineHeight: 17, color: '#5A6588' },
  end: { alignItems: 'flex-end' },
  stars: { flexDirection: 'row', gap: 1 },
  near: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, height: 34, borderRadius: 12, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 10, marginTop: 6, overflow: 'hidden' },
  nearText: { ...font, fontSize: 13 },
  count: { position: 'absolute', right: -2, top: -9, minWidth: 25, height: 25, borderRadius: 13, borderWidth: 3, borderColor: INK, backgroundColor: '#FFC22E', alignItems: 'center', justifyContent: 'center' },
  countText: { ...font, fontSize: 13, lineHeight: 17 },
});
