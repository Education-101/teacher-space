import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { request } from '../lib/api';
import { t, useLayout } from '../lib/i18n';
import type { Day, RoomWithEquipment } from '../lib/types';
import { Button, Card, colors, ErrorBox, Field, Loading, Row, Screen, T, TopBar } from '../components/ui';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const OTHER = 'Other';

/** A chip to choose from a list. */
const Chip: React.FC<{ label: string; on: boolean; onPress: () => void }> = ({ label, on, onPress }) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityState={{ checked: on }}
    onPress={onPress}
    style={{
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 7,
      backgroundColor: on ? colors.primary : colors.card,
      borderWidth: 1,
      borderColor: on ? colors.primary : colors.line,
    }}
  >
    <Text style={{ color: on ? '#fff' : colors.text, fontWeight: on ? '700' : '500' }}>{label}</Text>
  </Pressable>
);

/**
 * Report something broken: the room (the current lesson's by default), the
 * equipment (from the room's list, or Other), what is wrong, and a photo.
 */
/** Back to the reports (also when the screen was opened directly). */
const leave = () => (router.canGoBack() ? router.back() : router.replace('/reports'));

export default function NewReport() {
  const { row } = useLayout();
  const [rooms, setRooms] = useState<RoomWithEquipment[] | null>(null);
  const [roomId, setRoomId] = useState<number | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [r, day] = await Promise.all([
        request<RoomWithEquipment[]>('GET', '/teacher/rooms'),
        request<Day>('GET', `/teacher/day?date=${ymd(new Date())}`),
      ]);
      if (!r.success) return setError(r.error);
      // the room of the lesson going on now, else the next one, else the first lesson's;
      // it comes first in the list so it is in view
      let pick: number | null = null;
      if (day.success) {
        const time = nowHHMM();
        const lessons = day.data.lessons.filter((l) => l.classroom);
        pick = (lessons.find((l) => l.startTime <= time && time < l.endTime) ?? lessons.find((l) => l.startTime > time) ?? lessons[0])?.classroom?.id ?? null;
      }
      setRooms(pick ? [...r.data.filter((x) => x.id === pick), ...r.data.filter((x) => x.id !== pick)] : r.data);
      setRoomId(pick);
    })();
  }, []);

  const room = rooms?.find((r) => r.id === roomId) ?? null;

  const pickPhoto = async (camera: boolean) => {
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return setError(t('The app may not use the camera. Allow it in the phone settings.'));
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.4, base64: true };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (asset.base64) setPhoto(`data:${asset.mimeType === 'image/png' ? 'image/png' : 'image/jpeg'};base64,${asset.base64}`);
      else if (asset.uri.startsWith('data:image/')) setPhoto(asset.uri); // the browser preview
      setError(null);
    } catch {
      setError(t('The photo could not be taken.'));
    }
  };

  const send = async () => {
    if (!roomId || !equipment) return;
    setBusy(true);
    const r = await request('POST', '/teacher/reports', { classroomId: roomId, equipment, description: description.trim(), photo });
    setBusy(false);
    if (!r.success) return setError(r.error);
    leave();
  };

  return (
    <Screen header={<TopBar title={t('Report a problem')} onBack={leave} backLabel={t('Back')} />}>
      {!rooms && !error && <Loading />}
      {rooms && (
        <>
          <Card style={{ gap: 10 }}>
            <T bold>{t('Room')}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: row, gap: 8 }}>
              {rooms.map((r) => (
                <Chip
                  key={r.id}
                  label={r.code ?? r.name}
                  on={r.id === roomId}
                  onPress={() => {
                    setRoomId(r.id);
                    setEquipment(null);
                  }}
                />
              ))}
            </ScrollView>
            {room && room.code && (
              <T size={13} muted>
                {room.name}
              </T>
            )}
          </Card>

          {room && (
            <Card style={{ gap: 10 }}>
              <T bold>{t('What is broken?')}</T>
              <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8 }}>
                {[...room.equipment.map((e) => e.name), OTHER].map((name) => (
                  <Chip key={name} label={t(name)} on={equipment === name} onPress={() => setEquipment(name)} />
                ))}
              </View>
            </Card>
          )}

          {equipment && (
            <Card style={{ gap: 12 }}>
              <Field
                label={t('What is wrong?')}
                placeholder={t('e.g. It turns off after five minutes')}
                value={description}
                onChangeText={setDescription}
                multiline
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />
              <T bold>{t('Photo (optional)')}</T>
              {photo ? (
                <View style={{ gap: 8 }}>
                  <Image source={{ uri: photo }} style={{ width: '100%', height: 200, borderRadius: 12 }} resizeMode="cover" accessibilityLabel={t('The photo')} />
                  <Button title={t('Remove the photo')} kind="plain" onPress={() => setPhoto(null)} />
                </View>
              ) : (
                <Row>
                  <Pressable onPress={() => pickPhoto(true)} accessibilityRole="button" style={photoButton}>
                    <Ionicons name="camera-outline" size={22} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('Take a photo')}</Text>
                  </Pressable>
                  <Pressable onPress={() => pickPhoto(false)} accessibilityRole="button" style={photoButton}>
                    <Ionicons name="images-outline" size={22} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('From the gallery')}</Text>
                  </Pressable>
                </Row>
              )}
            </Card>
          )}

          <ErrorBox message={error} />
          <Button title={t('Send to the school')} onPress={send} busy={busy} disabled={!roomId || !equipment || description.trim().length < 3} />
        </>
      )}
      {!rooms && error && <ErrorBox message={error} />}
    </Screen>
  );
}

const photoButton = {
  flex: 1,
  alignItems: 'center' as const,
  gap: 4,
  paddingVertical: 14,
  borderRadius: 12,
  borderWidth: 1,
  borderStyle: 'dashed' as const,
  borderColor: colors.primary,
  backgroundColor: colors.primarySoft,
};
