import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { request } from './api';

/**
 * Push notifications (a child absent or sent out of class). They need a real
 * phone and a development or store build with an EAS project id: Expo Go on
 * Android has no remote push since SDK 53, and the browser preview has none.
 * Without them the app still shows its notification list.
 */

// show a notice even while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let pushToken: string | null = null;

export const registerForPush = async () => {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  try {
    if (Platform.OS === 'android') {
      // Android 13+ asks for the permission only once a channel exists
      await Notifications.setNotificationChannelAsync('default', {
        name: 'School notices',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    const status = existing === 'granted' ? existing : (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return; // no EAS project yet: no push, the list still works
    pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await request('POST', '/me/push-token', { token: pushToken });
  } catch {
    /* Expo Go, offline, or refused: the in-app list still has every notice */
  }
};

export const unregisterPush = async () => {
  if (pushToken) await request('DELETE', '/me/push-token', { token: pushToken });
  pushToken = null;
};
