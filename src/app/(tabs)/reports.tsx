import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { request } from '../../lib/api';
import { shortDate, t } from '../../lib/i18n';
import type { Report } from '../../lib/types';
import { Button, Card, colors, Empty, ErrorBox, Loading, Pill, Row, Screen, T, Title } from '../../components/ui';

const STATUS: Record<Report['status'], { label: string; color: string; bg: string }> = {
  OPEN: { label: 'Sent', color: colors.red, bg: colors.redSoft },
  IN_PROGRESS: { label: 'Being handled', color: colors.amber, bg: colors.amberSoft },
  FIXED: { label: 'Fixed', color: colors.green, bg: colors.greenSoft },
};

/** Broken equipment the teacher reported, and what the school answered. */
export default function ReportsScreen() {
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const r = await request<Report[]>('GET', '/teacher/reports');
    if (!r.success) return setError(r.error);
    setError(null);
    setReports(r.data);
  }, []);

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
      <Title sub={t('Something broken or missing in a room? Tell the school.')}>{t('Equipment')}</Title>
      <Button title={t('Report a problem')} onPress={() => router.push('/report-new')} />
      <ErrorBox message={error} />
      {!reports && !error && <Loading />}
      {reports && reports.length === 0 && <Empty text={t('You have not reported anything yet.')} />}
      {reports?.map((r) => {
        const s = STATUS[r.status];
        return (
          <Card key={r.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T bold style={{ flexShrink: 1 }}>
                {t(r.equipment)} · {r.classroom.code ?? r.classroom.name}
              </T>
              <Pill label={t(s.label)} color={s.color} bg={s.bg} />
            </Row>
            <T size={14}>{r.description}</T>
            <T size={12} muted>
              {shortDate(r.createdAt)}
              {r.hasPhoto ? ` · ${t('with a photo')}` : ''}
            </T>
            {r.reply && (
              <View style={{ backgroundColor: colors.primarySoft, borderRadius: 10, padding: 10, gap: 2 }}>
                <T size={12} bold color={colors.primary}>
                  {t('The school answered')}
                </T>
                <T>{r.reply}</T>
              </View>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
