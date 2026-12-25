import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';
import { mayAsk, readAsked } from './friends';

const KEY = 'review';
let busy = false;
/** Call after a good moment. The system decides whether its window really opens; `still` keeps it off the next round. */
export async function goodMoment(still: () => boolean) {
  if (Platform.OS === 'web' || busy) return;
  busy = true;
  try {
    const was = readAsked(await AsyncStorage.getItem(KEY)), a = { ...was, good: was.good + 1 };
    await AsyncStorage.setItem(KEY, JSON.stringify(a));
    if (!mayAsk(a, Date.now())) return;
    await new Promise((go) => setTimeout(go, 2000));
    if (!still() || !(await StoreReview.isAvailableAsync())) return;
    await AsyncStorage.setItem(KEY, JSON.stringify({ ...a, at: Date.now() }));
    await StoreReview.requestReview();
  } catch { /* A rating is never worth an error on screen. */ } finally { busy = false; }
}
