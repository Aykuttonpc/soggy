import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CLUB, NO_ADS, SHELVES, freeTreats, itemOf, owns, watched, type DogItem, type MuckItem, type Price, type RoomItem, type Shelf, type Wallet } from './shop';
import { short } from './idle';
import { Bone, Btn, DogFace, Film, INK, MuckDrop, RoomTile, font } from './ui';

export type Tab = Shelf | 'more';
export type Sale = { name: string; usd: string; what: string; give: () => void };
const TABS: [Tab, string][] = [['dog', 'DOGS'], ['muck', 'MUCK'], ['room', 'ROOMS'], ['more', 'MORE']];
export const SHEET = 356;

function Tag({ price, seen }: { price: Price; seen: number }) {
  if (!price) return <Text style={s.tag}>Free</Text>;
  if ('usd' in price) return <Text style={s.tag}>{price.usd}</Text>;
  return 'treats' in price
    ? <View style={s.line}><Bone size={15} /><Text style={s.tag}>{price.treats}</Text></View>
    : <View style={s.line}><Film size={15} /><Text style={s.tag}>{seen}/{price.videos}</Text></View>;
}

type Props = {
  wallet: Wallet; bottom: number; start: Tab;
  onTry: (shelf: Shelf, id: string) => void; onWear: (shelf: Shelf, id: string) => void; onTreats: (shelf: Shelf, id: string) => void;
  onVideo: (shelf: Shelf, id: string) => void; onSale: (shelf: Shelf, id: string) => void; onClub: () => void; onNoAds: () => void; onFree: () => void; onClose: () => void;
};

/** The dog above the sheet tries things on, so what is sold is always the real thing. */
export function ShopSheet({ wallet, bottom, start, onTry, onWear, onTreats, onVideo, onSale, onClub, onNoAds, onFree, onClose }: Props) {
  const [tab, setTab] = useState<Tab>(start);
  const [on, setOn] = useState<string>(start === 'more' ? '' : wallet.look[start]);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 9, tension: 80, useNativeDriver: Platform.OS !== 'web' }).start(); }, []);
  const open = (t: Tab) => { setTab(t); if (t !== 'more') { setOn(wallet.look[t]); onTry(t, wallet.look[t]); } };
  const tap = (shelf: Shelf, id: string) => { setOn(id); if (owns(wallet, shelf, id)) onWear(shelf, id); else onTry(shelf, id); };

  const shelf = tab === 'more' ? null : tab;
  const item = shelf && itemOf(shelf, on), price = item?.price ?? null, mine = !!item && !!shelf && owns(wallet, shelf, item.id);
  const wide = shelf && SHELVES[shelf].length > 6 ? '23.6%' : '32%';
  return (
    <Animated.View style={[s.sheet, { height: SHEET + bottom, paddingBottom: bottom + 10, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [SHEET + bottom, 0] }) }] }]}>
      <View style={s.tabs}>
        {TABS.map(([t, label]) => (
          <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => open(t)} style={[s.tab, tab === t && s.tabOn]}><Text style={[s.tabText, tab === t && { color: '#fff' }]}>{label}</Text></Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Close shop" onPress={onClose} hitSlop={8} style={s.close}><Text style={s.closeText}>×</Text></Pressable>
      </View>

      {shelf && item ? (
        <>
          <View style={s.grid}>
            {SHELVES[shelf].map((i) => {
              const have = owns(wallet, shelf, i.id), worn = wallet.look[shelf] === i.id;
              return (
                <Pressable key={i.id} accessibilityRole="button" accessibilityLabel={i.name} accessibilityState={{ selected: on === i.id }} onPress={() => tap(shelf, i.id)} style={[s.cell, { width: wide }, have && s.have, on === i.id && s.cellOn]}>
                  {shelf === 'dog' ? <DogFace d={i as DogItem} size={70} /> : shelf === 'muck' ? <MuckDrop m={i as MuckItem} size={70} /> : <RoomTile r={i as RoomItem} size={74} />}
                  {have ? <Text style={[s.tag, { color: worn ? '#1FA657' : '#5A6588' }]}>{worn ? 'ON' : 'Yours'}</Text> : <Tag price={i.price} seen={watched(wallet, shelf, i.id)} />}
                </Pressable>
              );
            })}
          </View>
          <View style={s.deal}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{item.name}</Text>
            {mine ? <Btn small label="PLAY" onPress={onClose} style={s.buy} />
              : price && 'usd' in price ? <Btn small label={`BUY ${price.usd}`} color="#FF4D8D" onPress={() => onSale(shelf, item.id)} style={s.buy} />
              : price && 'videos' in price ? <Btn small label={`WATCH ${watched(wallet, shelf, item.id)}/${price.videos}`} color="#7C5CFF" icon={<Film />} onPress={() => onVideo(shelf, item.id)} style={s.buy} />
              : price && wallet.treats >= price.treats ? <Btn small label={`${price.treats}`} name={`Buy for ${price.treats} treats`} color="#2FC46B" icon={<Bone size={24} />} onPress={() => onTreats(shelf, item.id)} style={s.buy} />
              : price && <Btn small label={`${price.treats - wallet.treats} MORE`} name={`${price.treats - wallet.treats} more treats needed`} color="#9AA3BD" icon={<Bone size={24} />} onPress={() => setTab('more')} style={s.buy} />}
          </View>
        </>
      ) : (
        <View style={s.offers}>
          <Offer title={CLUB.name} text="Every dog, muck and room. No ads." have={wallet.club} button={`${CLUB.usd} / ${CLUB.per}`} color="#FF4D8D" back="#FFF0C2" onPress={onClub} />
          <Offer title={NO_ADS.name} text="No more ads between rooms." have={wallet.noAds || wallet.club} button={NO_ADS.usd} color="#2F8FE8" back="#E2F1FF" onPress={onNoAds} />
          <Offer title={`${short(freeTreats(wallet))} free treats`} text="Watch a short video." button="WATCH" color="#7C5CFF" back="#EEE8FF" onPress={onFree} />
        </View>
      )}
    </Animated.View>
  );
}

function Offer({ title, text, button, color, back, have, onPress }: { title: string; text: string; button: string; color: string; back: string; have?: boolean; onPress: () => void }) {
  return (
    <View style={[s.offer, { backgroundColor: back }]}>
      <View style={{ flex: 1 }}><Text style={s.offerTitle}>{title}</Text><Text style={s.offerText}>{text}</Text></View>
      {have ? <Text style={[s.tag, { color: '#1FA657', fontSize: 18 }]}>Yours</Text> : <Btn small label={button} name={`${title}, ${button}`} color={color} onPress={onPress} style={{ minWidth: 112, paddingHorizontal: 10 }} />}
    </View>
  );
}

/** Test builds have no store behind them, and the player is told so before tapping. */
export function SaleBox({ sale, onNo }: { sale: Sale; onNo: () => void }) {
  return (
    <View style={s.veil}>
      <View style={s.box}>
        <Text style={s.boxTitle}>{sale.name}</Text>
        <Text style={s.boxPrice}>{sale.usd}</Text>
        <Text style={s.boxText}>{sale.what}</Text>
        <Text style={s.boxNote}>Free while we test. You won't be charged.</Text>
        <Btn label="GET IT" color="#FF4D8D" onPress={sale.give} style={{ alignSelf: 'stretch' }} />
        <Pressable accessibilityRole="button" onPress={onNo} hitSlop={8}><Text style={s.no}>Not now</Text></Pressable>
      </View>
    </View>
  );
}

const AD_S = 3;
/** Holds the place of a real ad, so the trial shows how often the game would stop for one. */
export function AdBreak({ reward, onDone }: { reward: string | null; onDone: () => void }) {
  const [left, setLeft] = useState(AD_S);
  useEffect(() => {
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={[s.veil, { backgroundColor: '#17203F' }]}>
      <Film size={96} color="#FFC22E" />
      <Text style={[s.boxTitle, { color: '#fff', marginTop: 14 }]}>Ad break</Text>
      <Text style={[s.boxText, { color: '#C9D2EE' }]}>A real ad will play here later.</Text>
      {reward && <Text style={[s.boxText, { color: '#FFC22E', fontSize: 20 }]}>{reward}</Text>}
      <View style={{ height: 70, justifyContent: 'center' }}>
        {left ? <Text style={[s.boxPrice, { color: '#fff' }]}>{left}</Text> : <Btn label={reward ? 'TAKE IT' : 'KEEP PLAYING'} onPress={onDone} style={{ minWidth: 200 }} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 4, borderBottomWidth: 0, borderColor: INK, padding: 12, gap: 10 },
  tabs: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  tab: { flex: 1, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8ECF6' },
  tabOn: { backgroundColor: '#7C5CFF' },
  tabText: { ...font, fontSize: 15 },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FF4D5E', alignItems: 'center', justifyContent: 'center' },
  closeText: { ...font, color: '#fff', fontSize: 26, lineHeight: 30 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'space-between' },
  cell: { height: 111, borderRadius: 18, borderWidth: 3, borderColor: '#D5DBEA', backgroundColor: '#F4F6FB', alignItems: 'center', justifyContent: 'center', gap: 2 },
  have: { backgroundColor: '#E8F9EE' },
  cellOn: { borderColor: '#7C5CFF', backgroundColor: '#EFEAFF' },
  tag: { ...font, fontSize: 16 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  deal: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { ...font, flex: 1, fontSize: 24 },
  buy: { minWidth: 158 },
  offers: { flex: 1, gap: 9 },
  offer: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 20, paddingHorizontal: 14 },
  offerTitle: { ...font, fontSize: 21 },
  offerText: { ...font, fontSize: 14, color: '#5A6588' },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,32,63,0.72)', alignItems: 'center', justifyContent: 'center', padding: 26 },
  box: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 28, borderWidth: 4, borderColor: INK, padding: 22, alignItems: 'center', gap: 8 },
  boxTitle: { ...font, fontSize: 28, textAlign: 'center' },
  boxPrice: { ...font, fontSize: 44, color: '#FF4D8D' },
  boxText: { ...font, fontSize: 17, color: '#5A6588', textAlign: 'center' },
  boxNote: { ...font, fontSize: 16, color: '#1FA657', textAlign: 'center', marginBottom: 6 },
  no: { ...font, fontSize: 17, color: '#5A6588', paddingVertical: 8 },
});
