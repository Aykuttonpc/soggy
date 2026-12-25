import { Text, View } from 'react-native';
import { itemOf, type DogItem, type MuckItem, type RoomItem } from './shop';
import { goodsOf } from './store';
import { Btn, DogFace, MuckDrop, RoomTile, font } from './ui';
import type { Till } from './useTill';

/** One line on the result card: a free room with something new, or a way to keep what was just used. */
export function Offer({ sku, keep, till, onTry }: { sku: string; keep: boolean; till: Till; onTry: () => void }) {
  const [shelf, id] = goodsOf(sku)!, item = itemOf(shelf, id), usd = item.price && 'usd' in item.price ? item.price.usd : '';
  return (
    <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8, height: 62, borderRadius: 20, paddingHorizontal: 8, backgroundColor: '#FFF0C2' }}>
      {shelf === 'dog' ? <DogFace d={item as DogItem} size={48} /> : shelf === 'muck' ? <MuckDrop m={item as MuckItem} size={46} /> : <RoomTile r={item as RoomItem} size={48} />}
      <View style={{ flex: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ ...font, fontSize: 18 }}>{keep ? `Keep ${item.name}?` : item.name}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ ...font, fontSize: 13, color: '#5A6588' }}>{till.note || (keep ? 'Yours forever.' : 'One room, free')}</Text></View>
      <Btn small label={keep ? (till.busy ? '...' : till.price(sku, usd)) : 'TRY IT'} name={keep ? `Buy ${item.name}` : `Try ${item.name}`} color={keep ? '#FF4D8D' : '#7C5CFF'} onPress={() => { if (!keep) onTry(); else if (!till.busy) till.pay(sku); }} style={{ width: 100, paddingHorizontal: 6 }} />
    </View>
  );
}
