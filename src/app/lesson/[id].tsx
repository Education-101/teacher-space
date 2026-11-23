import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../../lib/api';
import { ltr, t, useLayout } from '../../lib/i18n';
import type { Lesson, LessonStudent, Status } from '../../lib/types';
import { Button, Card, colors, Empty, ErrorBox, Loading, Pill, Row, Screen, T, TopBar } from '../../components/ui';

/** Each student has a Present / Absent / Late button: one tap picks the mark. */
const LOOK: Record<Status, { label: string; color: string; bg: string; icon: 'checkmark-circle' | 'close-circle' | 'time' }> = {
  PRESENT: { label: 'Present', color: colors.green, bg: colors.greenSoft, icon: 'checkmark-circle' },
  ABSENT: { label: 'Absent', color: colors.red, bg: colors.redSoft, icon: 'close-circle' },
  LATE: { label: 'Late', color: colors.amber, bg: colors.amberSoft, icon: 'time' },
};
const QUICK_REASONS = ['Disrupting the lesson', 'Disrespectful behaviour', 'Using a phone', 'Refusing to work'];

/** The form to send one student out: a reason (required) and a note. */
const SendOut: React.FC<{ student: LessonStudent; onSend: (reason: string, note: string) => Promise<string | null>; onCancel: () => void }> = ({
  student,
  onSend,
  onCancel,
}) => {
  const { row, start } = useLayout();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const problem = await onSend(reason.trim(), note.trim());
    setBusy(false);
    setError(problem);
  };
  const input = { borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 10, fontSize: 15, color: colors.text, textAlign: start, backgroundColor: '#fff' } as const;
  return (
    <View style={{ backgroundColor: colors.orangeSoft, borderRadius: 12, padding: 12, gap: 8, marginTop: 6 }}>
      <T bold color={colors.orange}>
        {t('Send {name} out of class', { name: student.name })}
      </T>
      <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 6 }}>
        {QUICK_REASONS.map((r) => (
          <Pressable
            key={r}
            accessibilityRole="button"
            onPress={() => setReason(t(r))}
            style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: reason === t(r) ? colors.orange : '#fff', borderWidth: 1, borderColor: '#FED7AA' }}
          >
            <Text style={{ color: reason === t(r) ? '#fff' : colors.orange, fontSize: 13 }}>{t(r)}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        accessibilityLabel={t('Reason')}
        placeholder={t('Reason (the parents will see it)')}
        placeholderTextColor={colors.faint}
        value={reason}
        onChangeText={setReason}
        style={input}
        multiline
      />
      <TextInput
        accessibilityLabel={t('Note for the school (optional)')}
        placeholder={t('Note for the school (optional)')}
        placeholderTextColor={colors.faint}
        value={note}
        onChangeText={setNote}
        style={input}
        multiline
      />
      <ErrorBox message={error} />
      <Row>
        <View style={{ flex: 1 }}>
          <Button title={t('Send out')} onPress={send} busy={busy} disabled={reason.trim().length < 3} kind="danger" />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={t('Cancel')} kind="plain" onPress={onCancel} />
        </View>
      </Row>
    </View>
  );
};

/** One lesson: the class list to mark, and sending a student out. */
export default function LessonScreen() {
  const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
  const { row } = useLayout();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [marks, setMarks] = useState<Record<number, Status>>({});
  const [dirty, setDirty] = useState(false);
  const [sendingOut, setSendingOut] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await request<Lesson>('GET', `/teacher/lessons/${id}${date ? `?date=${date}` : ''}`);
    if (!r.success) return setError(r.error);
    setError(null);
    setLesson(r.data);
    // not taken yet: everyone starts as present
    setMarks(Object.fromEntries(r.data.students.map((s) => [s.id, s.status ?? 'PRESENT'])));
    setDirty(false);
  }, [id, date]);

  useEffect(() => {
    load();
  }, [load]);

  const mark = (studentId: number, status: Status) => {
    if (!lesson?.canMark) return;
    setMarks((m) => ({ ...m, [studentId]: status }));
    setDirty(true);
    setSaved(null);
  };

  const save = async () => {
    if (!lesson) return;
    setBusy(true);
    const r = await request<{ present: number; absent: number; late: number }>('PUT', `/teacher/lessons/${lesson.id}/attendance`, {
      date: lesson.date,
      marks: lesson.students.map((s) => ({ studentId: s.id, status: marks[s.id] ?? 'PRESENT' })),
    });
    setBusy(false);
    if (!r.success) return setError(r.error);
    setSaved(t('Saved: {p} present, {a} absent, {l} late. Parents of absent students are told.', { p: r.data.present, a: r.data.absent, l: r.data.late }));
    await load();
  };

  const sendOut = async (studentId: number, reason: string, note: string) => {
    if (!lesson) return null;
    const r = await request('POST', `/teacher/lessons/${lesson.id}/exclusions`, { date: lesson.date, studentId, reason, note: note || null });
    if (!r.success) return r.error;
    setSendingOut(null);
    setSaved(t('Sent out. The parents and the school are told.'));
    await load();
    return null;
  };

  const counts = lesson
    ? (['PRESENT', 'ABSENT', 'LATE'] as const).map((s) => lesson.students.filter((st) => (marks[st.id] ?? 'PRESENT') === s).length)
    : [0, 0, 0];

  return (
    <Screen
      header={
        <TopBar
          title={lesson ? `${lesson.class.name} · ${lesson.subject.name}` : t('Lesson')}
          sub={lesson ? `${ltr(`${lesson.startTime}–${lesson.endTime}`)}${lesson.classroom ? ` · ${lesson.classroom.code ?? lesson.classroom.name}` : ''}` : undefined}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          backLabel={t('Back')}
        />
      }
    >
      <ErrorBox message={error} />
      {!lesson && !error && <Loading />}
      {lesson && (
        <>
          {lesson.canMark ? (
            <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
              <T size={14} color={colors.primary}>
                {lesson.taken
                  ? t('Attendance is saved. You can still change it today.')
                  : t('Everyone is present to start with. Tap Absent or Late under a student, then save.')}
              </T>
            </Card>
          ) : (
            <Card>
              <T size={14} muted>
                {t('Attendance is taken on the day of the lesson.')}
              </T>
            </Card>
          )}

          <View style={{ flexDirection: row, gap: 8 }}>
            {(['PRESENT', 'ABSENT', 'LATE'] as const).map((s, i) => (
              <View key={s} style={{ flex: 1, backgroundColor: LOOK[s].bg, borderRadius: 12, padding: 10, alignItems: 'center' }}>
                <Text style={{ fontSize: 22, fontWeight: '800', color: LOOK[s].color }}>{counts[i]}</Text>
                <Text style={{ fontSize: 12, color: LOOK[s].color }}>{t(LOOK[s].label)}</Text>
              </View>
            ))}
          </View>

          {saved && (
            <Card style={{ backgroundColor: colors.greenSoft, borderColor: '#A7F3D0' }}>
              <T color={colors.green}>{saved}</T>
            </Card>
          )}

          {lesson.students.length === 0 && <Empty text={t('No students are listed in this class yet. The school adds them in the desktop app.')} />}

          {lesson.students.map((s) => {
            const status = marks[s.id] ?? 'PRESENT';
            const look = LOOK[status];
            return (
              <Card key={s.id} style={[{ gap: 10 }, status !== 'PRESENT' ? { borderColor: look.color, borderWidth: 2 } : {}]}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <T bold size={17}>
                      {s.name}
                    </T>
                    {s.exclusion && (
                      <T size={13} color={colors.orange}>
                        {t('Sent out: {reason}', { reason: s.exclusion.reason })}
                      </T>
                    )}
                  </View>
                  {!lesson.canMark && <Pill label={t(look.label)} color={look.color} bg={look.bg} />}
                </Row>

                {lesson.canMark && (
                  // one tap on the mark itself: big labelled buttons, no cycling
                  <View accessibilityRole="radiogroup" style={{ flexDirection: row, gap: 8 }}>
                    {(['PRESENT', 'ABSENT', 'LATE'] as const).map((option) => {
                      const on = status === option;
                      const o = LOOK[option];
                      return (
                        <Pressable
                          key={option}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: on }}
                          accessibilityLabel={`${s.name}: ${t(o.label)}`}
                          onPress={() => mark(s.id, option)}
                          style={({ pressed }) => ({
                            flex: 1,
                            minHeight: 52,
                            borderRadius: 12,
                            borderWidth: 2,
                            borderColor: on ? o.color : colors.line,
                            backgroundColor: on ? o.color : '#fff',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 2,
                            opacity: pressed ? 0.75 : 1,
                          })}
                        >
                          <Ionicons name={o.icon} size={22} color={on ? '#fff' : o.color} />
                          <Text style={{ fontSize: 14, fontWeight: '700', color: on ? '#fff' : o.color }}>{t(o.label)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {lesson.canMark && !s.exclusion && sendingOut !== s.id && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('Send {name} out of class', { name: s.name })}
                    onPress={() => setSendingOut(s.id)}
                    style={({ pressed }) => ({
                      flexDirection: row,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      minHeight: 44,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: '#FED7AA',
                      backgroundColor: colors.orangeSoft,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Ionicons name="exit-outline" size={20} color={colors.orange} />
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.orange }}>{t('Send out')}</Text>
                  </Pressable>
                )}
                {sendingOut === s.id && <SendOut student={s} onSend={(reason, note) => sendOut(s.id, reason, note)} onCancel={() => setSendingOut(null)} />}
              </Card>
            );
          })}

          {lesson.canMark && lesson.students.length > 0 && (
            <Button
              title={lesson.taken ? (dirty ? t('Save the changes') : t('Saved')) : t('Save attendance')}
              onPress={save}
              busy={busy}
              disabled={lesson.taken && !dirty}
            />
          )}
        </>
      )}
    </Screen>
  );
}
