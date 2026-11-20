import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

/** Plain settings (language, server address). */
export const storage = {
  get: (key: string) => AsyncStorage.getItem(key).catch(() => null),
  set: (key: string, value: string) => AsyncStorage.setItem(key, value).catch(() => undefined),
  remove: (key: string) => AsyncStorage.removeItem(key).catch(() => undefined),
};

/**
 * The sign-in token: in the phone's keychain / keystore. (The browser
 * preview has no secure store and keeps it in local storage.)
 */
export const secret = {
  get: async (key: string) => (Platform.OS === 'web' ? storage.get(key) : SecureStore.getItemAsync(key).catch(() => null)),
  set: async (key: string, value: string) =>
    Platform.OS === 'web' ? storage.set(key, value) : SecureStore.setItemAsync(key, value).catch(() => undefined),
  remove: async (key: string) => (Platform.OS === 'web' ? storage.remove(key) : SecureStore.deleteItemAsync(key).catch(() => undefined)),
};
