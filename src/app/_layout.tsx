import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../lib/auth';
import { LanguageProvider, useLanguage } from '../lib/i18n';
import { Loading } from '../components/ui';

/** Waits for the saved language and sign-in before showing any screen. */
const Gate = () => {
  const { ready: langReady } = useLanguage();
  const { ready } = useAuth();
  if (!ready || !langReady) return <Loading />;
  return <Stack screenOptions={{ headerShown: false }} />;
};

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Gate />
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
