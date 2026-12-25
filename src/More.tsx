import { useState } from 'react';
import { Image, Linking, Modal, Platform, Pressable, Share, StyleSheet, Text, View, type ImageSourcePropType, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { dare, FRIENDS, linkOf, type Friend } from './friends';

const PIC: Partial<Record<Friend, ImageSourcePropType>> = {
  police: require('../assets/more/police.jpg'),
  snaccoon: require('../assets/more/snaccoon.jpg'),
  vase: require('../assets/more/vase.jpg'),
};
const INK = '#15172B';

/** Our other games: a small button, and a sheet that never scrolls. iPhone only, the links go to the App Store. */
export function More({ font, look, ink = '#fff', onTap }: { font: TextStyle; look: StyleProp<ViewStyle>; ink?: string; onTap: () => void }) {
  const [open, setOpen] = useState(false);
  if (Platform.OS === 'android') return null;
  const close = () => { onTap(); setOpen(false); };
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="More games" onPress={() => { onTap(); setOpen(true); }} hitSlop={6} style={({ pressed }) => [s.button, look, pressed && { opacity: 0.8 }]}>
        <Svg width={26} height={26} viewBox="0 0 24 24"><Path d="M7.5 6.5h9a5 5 0 015 5l.4 4.3a2.5 2.5 0 01-4.4 1.7L15.7 15H8.3l-1.8 2.5a2.5 2.5 0 01-4.4-1.7l.4-4.3a5 5 0 015-5zM8 9v4M6 11h4M15 12h.01M17.5 10h.01" fill="none" stroke={ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View style={s.veil}>
          <Pressable accessibilityLabel="Close" onPress={close} style={StyleSheet.absoluteFill} />
          <View style={s.sheet}>
            <View style={s.head}>
              <Text style={[font, s.title]} numberOfLines={1} adjustsFontSizeToFit>MORE OOPS GAMES</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={10} style={s.close}><Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 5l14 14M19 5L5 19" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" /></Svg></Pressable>
            </View>
            {FRIENDS.map((f) => (
              <Pressable key={f.id} accessibilityRole="link" accessibilityLabel={`Get ${f.name}`} onPress={() => { onTap(); Linking.openURL(linkOf(f.id)).catch(() => {}); }} style={({ pressed }) => [s.card, { backgroundColor: f.color }, pressed && { transform: [{ scale: 0.97 }] }]}>
                <Image source={PIC[f.is]} style={s.icon} />
                <View style={{ flex: 1 }}>
                  <Text style={[font, s.name]} numberOfLines={1} adjustsFontSizeToFit>{f.name}</Text>
                  <Text style={s.line} numberOfLines={2}>{f.line}</Text>
                </View>
                <View style={s.get}><Text style={[font, s.getText]}>GET</Text></View>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  veil: { flex: 1, backgroundColor: 'rgba(12,14,40,0.72)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { width: '100%', maxWidth: 400, backgroundColor: '#FFD21F', borderRadius: 26, borderWidth: 4, borderColor: INK, padding: 14, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: 24, color: INK },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FF3D5E', borderWidth: 3, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, borderWidth: 3, borderColor: INK, padding: 8 },
  icon: { width: 62, height: 62, borderRadius: 14 },
  name: { fontSize: 18, color: '#fff' },
  line: { fontSize: 13, fontWeight: '700', color: '#fff', marginTop: 2 },
  get: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 3, borderColor: INK, paddingHorizontal: 12, paddingVertical: 7 },
  getText: { fontSize: 15, color: INK },
});

export const ShareMark = ({ color = INK, size = 28 }: { color?: string; size?: number }) => <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 15V3.5M7.5 7.5L12 3l4.5 4.5M5 12v7.5h14V12" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
/** A score sent to a friend, with a link to the same game under it. */
export const brag = (text: string) => { Share.share({ message: dare(text, Platform.OS) }).catch(() => {}); };
