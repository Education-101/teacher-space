import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { dateTime, t, useLayout } from '../../lib/i18n';
import type { Notice } from '../../lib/types';
import { Card, colors, Empty, ErrorBox, Loading, Row, Screen, T, Title } from '../../components/ui';

/** What the school sent the teacher: answers to equipment reports. Opening the tab reads them. */
export default function NotificationsScreen() {
  const { refreshUnread } = useAuth();
  const { row } = useLayout();
  const [items, setItems] = useState<Notice[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const r = await request<{ items: Notice[] }>('GET', '/me/notifications');
    if (!r.success) return setError(r.error);
    setError(null);
    setItems(r.data.items);
    if (r.data.items.some((n) => !n.readAt)) {
      await request('POST', '/me/notifications/read', {});
      refreshUnread();
    }
  }, [refreshUnread]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title>{t('Notices')}</Title>
      <ErrorBox message={error} />
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty text={t('Nothing yet. The school’s answers to your reports appear here.')} />}
      {items?.map((n) => (
        <Card key={n.id} style={[{ flexDirection: row, gap: 12, alignItems: 'flex-start' }, !n.readAt ? { borderColor: colors.primary } : {}]}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="construct" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T bold style={{ flexShrink: 1 }}>
                {n.title}
              </T>
              {!n.readAt && <View accessibilityLabel={t('New')} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary }} />}
            </Row>
            <T size={14}>{n.body}</T>
            <T size={12} muted>
              {dateTime(n.createdAt)}
            </T>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
