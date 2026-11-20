import { Platform } from 'react-native';
import { getLanguage, t } from './i18n';
import { secret, storage } from './storage';

/**
 * The Education server (the same one the desktop app uses). Its address:
 * set on the sign-in screen, else EXPO_PUBLIC_API_URL, else this computer
 * (the browser preview) or the Android emulator's view of it.
 */
const DEFAULT_URL =
  process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://127.0.0.1:4000');
const SERVER_KEY = 'server';
const TOKEN_KEY = 'token';

let server = DEFAULT_URL;
let token: string | null = null;
/** Called when the server says the sign-in is no longer valid. */
let onExpired: () => void = () => undefined;

export const api = {
  async load() {
    server = (await storage.get(SERVER_KEY)) || DEFAULT_URL;
    token = await secret.get(TOKEN_KEY);
    return token;
  },
  server: () => server,
  defaultServer: DEFAULT_URL,
  async setServer(url: string) {
    server = url.trim().replace(/\/+$/, '') || DEFAULT_URL;
    await storage.set(SERVER_KEY, server);
  },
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
