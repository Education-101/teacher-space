import React from 'react';
import { router } from 'expo-router';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { t } from '../../lib/i18n';
import LanguagePicker from '../../components/LanguagePicker';
import { Button, Card, Row, Screen, T, Title } from '../../components/ui';

/** The account, the language, the password, signing out. */
export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  if (!user) return null;

  return (
    <Screen>
      <Title>{t('Settings')}</Title>

      <Card>
        <T size={13} bold muted>
          {t('Teacher app')}
        </T>
        <T bold size={17}>
          {user.name}
        </T>
        <Row gap={4}>
          <T size={13} muted>
            {t('Sign-in name')}:
          </T>
          <T size={13} style={{ writingDirection: 'ltr' }}>
            {user.email}
          </T>
        </Row>
      </Card>

      <Card style={{ gap: 10 }}>
        <T bold>{t('Language')}</T>
        {/* the app redraws in the new language from its first screen: come back here */}
        <LanguagePicker onChanged={() => setTimeout(() => router.navigate('/settings'), 0)} />
      </Card>

      <Card style={{ gap: 10 }}>
        <T bold>{t('Password')}</T>
        <Button title={t('Change my password')} kind="plain" onPress={() => router.push('/change-password')} />
      </Card>

      <Card>
        <T size={13} muted>
          {t('School server')}: {api.server()}
        </T>
      </Card>

      <Button title={t('Sign out')} kind="danger" onPress={signOut} />
    </Screen>
  );
}
