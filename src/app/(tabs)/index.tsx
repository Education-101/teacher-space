import React, { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { getLanguage, t, tn, useLayout } from '../../lib/i18n';
import type { Day, DayLesson } from '../../lib/types';
import { Card, colors, Empty, ErrorBox, Loading, Pill, Row, Screen, T, WeekBadge } from '../../components/ui';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const LOCALE = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN' } as const;
const longDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(LOCALE[getLanguage()], { weekday: 'long', day: 'numeric', month: 'long' });
const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Where the attendance of a lesson stands. */
const AttendanceState: React.FC<{ lesson: DayLesson; isToday: boolean }> = ({ lesson, isToday }) => {
  if (lesson.taken) {
    const missing = lesson.absent + lesson.late;
    return (
      <Pill
        label={missing ? `${t('Attendance taken')} · ${t('{n} absent', { n: lesson.absent })}${lesson.late ? ` · ${t('{n} late', { n: lesson.late })}` : ''}` : t('Attendance taken · all present')}
        color={colors.green}
        bg={colors.greenSoft}
      />
    );
  }
  return isToday ? <Pill label={t('Attendance not taken yet')} color={colors.amber} bg={colors.amberSoft} /> : null;
};

const LessonCard: React.FC<{ lesson: DayLesson; date: string; isToday: boolean; highlight?: string }> = ({ lesson, date, isToday, highlight }) => {
  const { row } = useLayout();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: String(lesson.id), date } })}
      style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
    >
      <Card style={[{ flexDirection: row, gap: 14, alignItems: 'stretch' }, highlight ? { borderColor: colors.primary, borderWidth: 2 } : {}]}>
        <View style={{ width: 54, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{lesson.startTime}</Text>
          <Text style={{ color: colors.faint, fontSize: 12 }}>{lesson.endTime}</Text>
        </View>
        <View style={{ width: 3, borderRadius: 2, backgroundColor: highlight ? colors.primary : colors.primarySoft }} />
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={6} style={{ flexShrink: 1 }}>
              <View style={{ backgroundColor: colors.primarySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ color: colors.primary, fontWeight: '800' }}>{lesson.class.name}</Text>
              </View>
              <T bold style={{ flexShrink: 1 }}>
                {lesson.subject.name}
              </T>
            </Row>
            {highlight ? (
              <Pill label={highlight} color="#fff" bg={colors.primary} />
            ) : lesson.week !== 'EVERY' ? (
              <WeekBadge week={lesson.week} label={t('Week {w}', { w: lesson.week })} />
            ) : null}
          </Row>
          <Row gap={12}>
            {lesson.classroom && (
              <Row gap={4}>
                <Ionicons name="location-outline" size={14} color={colors.muted} />
                <T size={13} muted>
                  {lesson.classroom.code ?? lesson.classroom.name}
                </T>
              </Row>
            )}
            <Row gap={4}>
              <Ionicons name="people-outline" size={14} color={colors.muted} />
              <T size={13} muted>
                {tn(lesson.students, '{n} student', '{n} students')}
              </T>
            </Row>
          </Row>
          <AttendanceState lesson={lesson} isToday={isToday} />
        </View>
      </Card>
    </Pressable>
  );
};

/** The teacher's lessons of a day; on today, the lesson going on now (or next) first. */
export default function TodayScreen() {
  const { user } = useAuth();
  const { rtl } = useLayout();
  const today = ymd(new Date());
  const [date, setDate] = useState(today);
  const [data, setData] = useState<Day | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const r = await request<Day>('GET', `/teacher/day?date=${date}`);
    if (!r.success) return setError(r.error);
    setError(null);
    setData(r.data);
  }, [date]);

  // again each time the tab is shown: attendance may just have been taken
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

  const time = nowHHMM();
  const lessons = data?.date === date ? data.lessons : [];
  const current = data?.isToday ? lessons.find((l) => l.startTime <= time && time < l.endTime) : undefined;
  const next = data?.isToday && !current ? lessons.find((l) => l.startTime > time) : undefined;
  const top = current ?? next;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View>
        <T size={13} muted>
          {t('Hello, {name}', { name: user?.name ?? '' })}
        </T>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Previous day')} onPress={() => setDate(addDays(date, -1))} hitSlop={10}>
            <Ionicons name={rtl ? 'chevron-forward' : 'chevron-back'} size={24} color={colors.primary} />
          </Pressable>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <T bold size={18} style={{ textAlign: 'center' }}>
              {longDate(date)}
            </T>
            {data && (
              <View style={{ alignItems: 'center', gap: 2, marginTop: 4 }}>
                <WeekBadge week={data.week} label={t('Week {w}', { w: data.week })} />
                {date === today && (
                  <T size={12} muted style={{ textAlign: 'center' }}>
                    {t('today')}
                  </T>
                )}
              </View>
            )}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Next day')} onPress={() => setDate(addDays(date, 1))} hitSlop={10}>
            <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={24} color={colors.primary} />
          </Pressable>
        </Row>
        {date !== today && (
          <Pressable onPress={() => setDate(today)} accessibilityRole="button" style={{ alignSelf: 'center', marginTop: 6 }}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('Back to today')}</Text>
          </Pressable>
        )}
      </View>

      <ErrorBox message={error} />
      {!data && !error && <Loading />}

      {top && (
        <>
          <T bold muted size={13}>
            {current ? t('Now') : t('Next')}
          </T>
          <LessonCard lesson={top} date={date} isToday highlight={current ? t('Now') : t('Next')} />
        </>
      )}

      {data && data.date === date && (
        <>
          {lessons.length > 0 && (
            <T bold muted size={13}>
              {tn(lessons.length, '{n} lesson this day', '{n} lessons this day')}
            </T>
          )}
          {!data.published ? (
            <Empty text={t('The school has not published the timetable yet. It appears here as soon as it does.')} />
          ) : lessons.length === 0 ? (
            <Empty text={t('No lessons this day.')} />
          ) : (
            lessons.filter((l) => l.id !== top?.id).map((l) => <LessonCard key={l.id} lesson={l} date={date} isToday={data.isToday} />)
          )}
          {!data.isToday && lessons.length > 0 && (
            <T size={12} muted style={{ textAlign: 'center' }}>
              {t('Attendance is taken on the day of the lesson.')}
            </T>
          )}
        </>
      )}
    </Screen>
  );
}
