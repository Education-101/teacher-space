import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import LanguagePicker from '../components/LanguagePicker';
import { Button, Card, colors, ErrorBox, Field, Row, T } from '../components/ui';

/** Filled in for the demo teacher, in development builds only. */
const DEMO = __DEV__ ? { login: 'teacher@demo.school', password: 'demo-password' } : null;

/** The teacher signs in with the account the school created. */
export default function Login() {
  const { user, signIn } = useAuth();
  const [login, setLogin] = useState(DEMO?.login ?? '');
  const [password, setPassword] = useState(DEMO?.password ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showServer, setShowServer] = useState(false);
  const [server, setServer] = useState(api.server());

  if (user) return <Redirect href="/" />;

  const submit = async () => {
    setBusy(true);
    if (server !== api.server()) await api.setServer(server);
    const problem = await signIn(login.trim(), password);
    setBusy(false);
    setError(problem);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
          <Row style={{ justifyContent: 'space-between' }}>
            <Row>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="easel" size={22} color="#fff" />
              </View>
              <View>
                <T size={20} bold>
                  EduManage
                </T>
                <T size={12} muted>
                  {t('Teacher app')}
                </T>
              </View>
            </Row>
            <LanguagePicker compact />
          </Row>

          <View style={{ marginTop: 8 }}>
            <T size={26} bold>
              {t('Welcome')}
            </T>
            <T muted>{t('Sign in with the details your school gave you.')}</T>
          </View>

          <Card style={{ gap: 14 }}>
            <Field
              label={t('Sign-in name')}
              placeholder={t('Email or phone number')}
              value={login}
              onChangeText={setLogin}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
            />
            <Field label={t('Password')} value={password} onChangeText={setPassword} secureTextEntry textContentType="password" onSubmitEditing={submit} />
            <ErrorBox message={error} />
            <Button title={t('Sign in')} onPress={submit} busy={busy} disabled={!login.trim() || !password} />
          </Card>

          <Pressable onPress={() => setShowServer(!showServer)} accessibilityRole="button">
            <Text style={{ color: colors.muted, textAlign: 'center', fontSize: 13 }}>
              {t('School server')}: {api.server()} {showServer ? '▴' : '▾'}
            </Text>
          </Pressable>
          {showServer && (
            <Card>
              <Field
                label={t('School server address')}
                value={server}
                onChangeText={setServer}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder="http://192.168.1.10:4000"
              />
              <T size={12} muted>
                {t('Ask your school for it. It is saved for next time.')}
              </T>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
