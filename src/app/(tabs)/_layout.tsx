import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../lib/auth';
import { t, useLayout } from '../../lib/i18n';
import { colors } from '../../components/ui';

type Icon = keyof typeof Ionicons.glyphMap;
const icon =
  (name: Icon) =>
  ({ color, size }: { color: ColorValue | null; size: number }) => <Ionicons name={name} size={size} color={(color ?? colors.muted) as string} />;

/** Signed in: today's lessons, equipment reports, notices, settings. */
export default function TabsLayout() {
  const { user, unread } = useAuth();
  const { rtl } = useLayout();
  if (!user) return <Redirect href="/login" />;
  if (user.mustChangePassword) return <Redirect href="/change-password" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        // the same order in every language (Arabic too): what people learn stays put
        tabBarStyle: { backgroundColor: colors.card, direction: 'ltr' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('My lessons'), tabBarIcon: icon('today-outline') }} />
      <Tabs.Screen name="reports" options={{ title: t('Equipment'), tabBarIcon: icon('construct-outline') }} />
      <Tabs.Screen
        name="notifications"
        options={{ title: t('Notices'), tabBarIcon: icon('notifications-outline'), tabBarBadge: unread > 0 ? unread : undefined }}
      />
      <Tabs.Screen name="settings" options={{ title: t('Settings'), tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
