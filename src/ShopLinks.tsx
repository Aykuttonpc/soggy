import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SITE } from './store';
import { font } from './ui';
import type { Till } from './useTill';

export function ShopLinks({ till, color }: { till: Till; color: string }) {
  const links: [string, () => void][] = [
    [till.busy === 'restore' ? 'Restoring...' : 'Restore purchases', till.bringBack],
    ['Privacy', () => { Linking.openURL(`${SITE}privacy.html`).catch(() => {}); }],
    ['Support', () => { Linking.openURL(SITE).catch(() => {}); }],
  ];
  if (till.note) return <Pressable accessibilityRole="button" accessibilityLabel={till.note} onPress={till.hush} hitSlop={8} style={s.row}><Text numberOfLines={1} adjustsFontSizeToFit style={[s.text, { color }]}>{till.note}</Text></Pressable>;
  return <View style={s.row}>{links.map(([name, go]) => <Pressable key={name} accessibilityRole="link" onPress={go} hitSlop={{ top: 8, bottom: 10, left: 8, right: 8 }}><Text style={[s.text, { color }]}>{name}</Text></Pressable>)}</View>;
}
const s = StyleSheet.create({ row: { height: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 22 }, text: { ...font, fontSize: 12, textDecorationLine: 'underline' } });
