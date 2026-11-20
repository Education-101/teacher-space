import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../../lib/api';
import { ltr, t, useLayout } from '../../lib/i18n';
import type { Lesson, LessonStudent, Status } from '../../lib/types';
import { Button, Card, colors, Empty, ErrorBox, Loading, Pill, Row, Screen, T, TopBar } from '../../components/ui';

/** Tapping a student goes present → absent → late → present. */
const NEXT: Record<Status, Status> = { PRESENT: 'ABSENT', ABSENT: 'LATE', LATE: 'PRESENT' };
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

  const toggle = (studentId: number) => {
    if (!lesson?.canMark) return;
    setMarks((m) => ({ ...m, [studentId]: NEXT[m[studentId] ?? 'PRESENT'] }));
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
                  : t('Everyone is present to start with: tap a student to mark them absent, tap again for late.')}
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
              <Card key={s.id} style={status !== 'PRESENT' ? { borderColor: look.color } : {}}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${s.name}: ${t(look.label)}`}
                    accessibilityHint={lesson.canMark ? t('Changes the mark') : undefined}
                    onPress={() => toggle(s.id)}
                    style={{ flexDirection: row, alignItems: 'center', gap: 10, flex: 1 }}
                  >
                    <Ionicons name={look.icon} size={28} color={look.color} />
                    <View style={{ flex: 1 }}>
                      <T bold>{s.name}</T>
                      {s.exclusion && (
                        <T size={12} color={colors.orange}>
                          {t('Sent out: {reason}', { reason: s.exclusion.reason })}
                        </T>
                      )}
                    </View>
                    <Pill label={t(look.label)} color={look.color} bg={look.bg} />
                  </Pressable>
                  {lesson.canMark && !s.exclusion && sendingOut !== s.id && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('Send {name} out of class', { name: s.name })}
                      onPress={() => setSendingOut(s.id)}
                      hitSlop={8}
                      style={{ padding: 6 }}
                    >
                      <Ionicons name="exit-outline" size={22} color={colors.orange} />
                    </Pressable>
                  )}
                </Row>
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
