import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CLUB, SHELVES, itemOf, owns, type DogItem, type MuckItem, type Price, type RoomItem, type Shelf, type Wallet } from './shop';
import { GOLD, short } from './idle';
import { ShopLinks } from './ShopLinks';
import { STARTER, TREATS, goodsOf, sellsStarter, skuOf, treatsIn } from './store';
import type { Till } from './useTill';
import { Bone, Btn, DogFace, INK, MuckDrop, RoomTile, font } from './ui';

export type Tab = Shelf | 'more';
export type Sale = { sku: string; name: string; usd: string; what: string };
const TABS: [Tab, string][] = [['dog', 'DOGS'], ['muck', 'MUCK'], ['room', 'ROOMS'], ['more', 'DEALS']];
export const SHEET = 356;

function Tag({ price, usd }: { price: Price; usd: string }) {
  if (!price) return <Text style={s.tag}>Free</Text>;
  if ('usd' in price) return <Text numberOfLines={1} adjustsFontSizeToFit style={s.tag}>{usd}</Text>;
  return <View style={s.line}><Bone size={15} /><Text style={s.tag}>{price.treats}</Text></View>;
}

type Props = {
  wallet: Wallet; till: Till; bottom: number; start: Tab;
  onTry: (shelf: Shelf, id: string) => void; onWear: (shelf: Shelf, id: string) => void; onTreats: (shelf: Shelf, id: string) => void;
  onSale: (shelf: Shelf, id: string) => void; onClub: () => void; onGold: () => void; onPack: (sku: string) => void; onClose: () => void;
};

/** The dog above the sheet tries things on, so what is sold is always the real thing. */
export function ShopSheet({ wallet, till, bottom, start, onTry, onWear, onTreats, onSale, onClub, onGold, onPack, onClose }: Props) {
  const off = wallet.club ? 0 : till.off(CLUB, (Object.keys(SHELVES) as Shelf[]).flatMap((k) => SHELVES[k].flatMap((i) => (i.price && 'usd' in i.price && !owns(wallet, k, i.id) ? [{ sku: skuOf(k, i.id), usd: i.price.usd }] : []))));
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
                  {have ? <Text style={[s.tag, { color: worn ? '#1FA657' : '#5A6588' }]}>{worn ? 'ON' : 'Yours'}</Text> : <Tag price={i.price} usd={i.price && 'usd' in i.price ? till.price(skuOf(shelf, i.id), i.price.usd) : ''} />}
                </Pressable>
              );
            })}
          </View>
          <View style={s.deal}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{item.name}</Text>
            {mine ? <Btn small label="PLAY" onPress={onClose} style={s.buy} />
              : price && 'usd' in price ? <Btn small label={`BUY ${till.price(skuOf(shelf, item.id), price.usd)}`} color="#FF4D8D" onPress={() => onSale(shelf, item.id)} style={s.buy} />
              : price && wallet.treats >= price.treats ? <Btn small label={`${price.treats}`} name={`Buy for ${price.treats} treats`} color="#2FC46B" icon={<Bone size={24} />} onPress={() => onTreats(shelf, item.id)} style={s.buy} />
              : price && <Btn small label={`${price.treats - wallet.treats} MORE`} name={`${price.treats - wallet.treats} more treats needed`} color="#9AA3BD" icon={<Bone size={24} />} onPress={onClose} style={s.buy} />}
          </View>
        </>
      ) : (
        <View style={s.offers}>
          {sellsStarter(wallet) && <Offer title={STARTER.name} text={`Coco + ${short(treatsIn(wallet, STARTER.hours))} treats. One time only.`} button={till.price(STARTER.sku, STARTER.usd)} color="#FF7A1A" back="#FFE4D1" onPress={() => onPack(STARTER.sku)} />}
          <Offer off={off} title={CLUB.name} text={CLUB.what} have={wallet.club} button={till.price(CLUB.sku, CLUB.usd)} color="#FF4D8D" back="#FFF0C2" onPress={onClub} />
          <Offer title={GOLD.name} text="The salon earns double, forever." have={wallet.salon.gold} button={till.price(GOLD.sku, GOLD.usd)} color="#2F8FE8" back="#E2F1FF" onPress={onGold} />
          <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>{TREATS.map((x) => (
            <Pressable key={x.sku} accessibilityRole="button" accessibilityLabel={`Buy ${x.name}`} onPress={() => onPack(x.sku)} style={({ pressed }) => [s.offer, { backgroundColor: '#E5F8EA', paddingHorizontal: 10 }, pressed && { opacity: 0.7 }]}>
              <View style={{ flex: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ ...font, fontSize: 16 }}>{x.name}</Text><View style={s.line}><Bone size={16} /><Text style={s.offerText}>{short(treatsIn(wallet, x.hours))}</Text></View></View>
              <View style={{ backgroundColor: '#2FC46B', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 }}><Text style={{ ...font, fontSize: 16, color: '#fff' }}>{till.price(x.sku, x.usd)}</Text></View>
            </Pressable>
          ))}</View>
          <ShopLinks till={till} color="#5A6588" />
        </View>
      )}
    </Animated.View>
  );
}

function Offer({ off = 0, title, text, button, color, back, have, onPress }: { off?: number; title: string; text: string; button: string; color: string; back: string; have?: boolean; onPress: () => void }) {
  return (
    <View style={[s.offer, { backgroundColor: back }]}>
      <View style={{ flex: 1 }}><Text style={s.offerTitle}>{title}</Text><Text style={s.offerText}>{text}</Text></View>
      {have ? <Text style={[s.tag, { color: '#1FA657', fontSize: 18 }]}>Yours</Text> : <Btn small label={button} name={`${title}, ${button}`} color={color} onPress={onPress} style={{ minWidth: 112, paddingHorizontal: 10 }} />}
      {off > 0 && <View style={{ position: 'absolute', left: 128, top: 4, transform: [{ rotate: '-4deg' }], backgroundColor: '#FF4D8D', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 }}><Text style={{ ...font, fontSize: 13, color: '#fff' }}>{`SAVE ${off}%`}</Text></View>}
    </View>
  );
}

export function SaleBox({ sale, till, onNo }: { sale: Sale; till: Till; onNo: () => void }) {
  const goods = goodsOf(sale.sku), item = goods && itemOf(...goods);
  return (
    <View style={s.veil}>
      <View style={s.box}>
        {item && (goods[0] === 'dog' ? <DogFace d={item as DogItem} size={104} /> : goods[0] === 'muck' ? <MuckDrop m={item as MuckItem} size={104} /> : <RoomTile r={item as RoomItem} size={110} />)}
        <Text style={s.boxTitle}>{sale.name}</Text>
        <Text style={s.boxText}>{sale.what}</Text>
        <Btn label={till.busy ? 'ONE SECOND...' : `BUY ${till.price(sale.sku, sale.usd)}`} color="#FF4D8D" onPress={() => till.pay(sale.sku)} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        {till.note !== '' && <Text style={s.boxNote}>{till.note}</Text>}
        <Pressable accessibilityRole="button" onPress={onNo} hitSlop={8}><Text style={s.no}>Not now</Text></Pressable>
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
  offers: { flex: 1, gap: 6 },
  offer: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 20, paddingHorizontal: 14 },
  offerTitle: { ...font, fontSize: 19 },
  offerText: { ...font, fontSize: 13, color: '#5A6588' },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,32,63,0.72)', alignItems: 'center', justifyContent: 'center', padding: 26 },
  box: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 28, borderWidth: 4, borderColor: INK, padding: 22, alignItems: 'center', gap: 8 },
  boxTitle: { ...font, fontSize: 28, textAlign: 'center' },
  boxText: { ...font, fontSize: 17, color: '#5A6588', textAlign: 'center' },
  boxNote: { ...font, fontSize: 14, color: '#5A6588', textAlign: 'center' },
  no: { ...font, fontSize: 17, color: '#5A6588', paddingVertical: 8 },
});
