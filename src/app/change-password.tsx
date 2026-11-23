import React, { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import { Button, Card, colors, ErrorBox, Field, KeyboardScroll, T, Title } from '../components/ui';

/**
 * The first sign-in uses the password the school gave out; the person chooses
 * their own before going on. Also reachable from Settings.
 */
export default function ChangePassword() {
  const { user, changePassword, signOut, knowsCurrentPassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!user) return <Redirect href="/login" />;
  const first = user.mustChangePassword;

  const submit = async () => {
    if (next.length < 8) return setError(t('Password must be at least 8 characters'));
    if (next !== again) return setError(t('The two new passwords are different'));
    setBusy(true);
    const problem = await changePassword(current, next);
    setBusy(false);
    if (problem) return setError(problem);
    router.replace('/');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardScroll contentContainerStyle={{ padding: 20, gap: 16, flexGrow: 1 }}>
        <Title sub={first ? t('Welcome, {name}. Choose your own password to continue.', { name: user.name }) : undefined}>
          {t('Choose a password')}
        </Title>
        <Card style={{ gap: 14 }}>
          {!knowsCurrentPassword && (
            <Field
              label={first ? t('Password from the school') : t('Current password')}
              value={current}
              onChangeText={setCurrent}
              placeholder={t('Password')}
              secureTextEntry
              autoCapitalize="none"
            />
          )}
          <Field label={t('New password')} placeholder={t('At least 8 characters')} value={next} onChangeText={setNext} secureTextEntry textContentType="newPassword" />
          <Field label={t('New password again')} placeholder={t('Type it again')} value={again} onChangeText={setAgain} secureTextEntry onSubmitEditing={submit} />
          <T size={12} muted>
            {t('At least 8 characters.')}
          </T>
          <ErrorBox message={error} />
          <Button title={t('Save')} onPress={submit} busy={busy} disabled={(!current && !knowsCurrentPassword) || !next || !again} />
          {first ? (
            <Button title={t('Sign out')} kind="plain" onPress={signOut} />
          ) : (
            <Button title={t('Cancel')} kind="plain" onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
          )}
        </Card>
      </KeyboardScroll>
    </SafeAreaView>
  );
}
