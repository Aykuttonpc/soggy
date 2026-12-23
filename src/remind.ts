import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Nudge } from './nudge';

const REAL = Platform.OS !== 'web', CHANNEL = 'nudges';

export async function askNudges(): Promise<boolean> {
  if (!REAL) return true;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
  return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })).granted;
}
let turn = 0;
/** Replaces everything planned before, so an old joke never arrives after a new game. */
export async function setNudges(list: Nudge[]) {
  if (!REAL) return;
  const mine = ++turn;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const n of list) {
    if (mine !== turn) return;
    await Notifications.scheduleNotificationAsync({ content: { title: n.title, body: n.body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL } });
  }
}
