import { Platform } from 'react-native';
import { getLanguage, t } from './i18n';
import { secret } from './storage';

/**
 * The school's server (the same one the desktop app uses). Its address is
 * built into the app: EXPO_PUBLIC_API_URL when the app is started or built
 * (e.g. the school's internet address), else this computer for the browser
 * preview, or the Android emulator's view of it. Users never type it.
 */
const SERVER_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://127.0.0.1:4000')
).replace(/\/+$/, '');
const TOKEN_KEY = 'token';

const server = SERVER_URL;
let token: string | null = null;
/** Called when the server says the sign-in is no longer valid. */
let onExpired: () => void = () => undefined;

export const api = {
  async load() {
    token = await secret.get(TOKEN_KEY);
    return token;
  },
  server: () => server,
  async setToken(value: string | null) {
    token = value;
    if (value) await secret.set(TOKEN_KEY, value);
    else await secret.remove(TOKEN_KEY);
  },
  onExpired(callback: () => void) {
    onExpired = callback;
  },
};

export type Reply<T> = { success: true; data: T } | { success: false; error: string };

/** Calls the server; never throws. Messages come back in the app's language. */
export const request = async <T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<Reply<T>> => {
  try {
    const res = await fetch(server + path, {
      method,
      headers: {
        accept: 'application/json',
        'accept-language': getLanguage(),
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => null);
    if (res.status === 401 && token && !path.startsWith('/auth/login')) onExpired();
    if (!json) return { success: false, error: t('The server sent an unexpected answer ({status})', { status: res.status }) };
    return json as Reply<T>;
  } catch {
    return { success: false, error: t('Cannot reach the school server. Check the internet connection.') };
  }
};
