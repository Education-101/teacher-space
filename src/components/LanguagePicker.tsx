import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { LANGUAGES, useLanguage, useLayout } from '../lib/i18n';
import { colors } from './ui';

/** English / Français / العربية, as a segmented control. */
const LanguagePicker: React.FC<{ compact?: boolean; onChanged?: () => void }> = ({ compact, onChanged }) => {
  const { lang, setLang } = useLanguage();
  const { row } = useLayout();
  return (
    <View style={{ flexDirection: row, backgroundColor: colors.line, borderRadius: 10, padding: 3, gap: 2 }}>
      {LANGUAGES.map((l) => {
        const on = l.code === lang;
        return (
          <Pressable
            key={l.code}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={l.label}
            onPress={() => {
              setLang(l.code);
              onChanged?.();
            }}
            style={{ paddingHorizontal: compact ? 10 : 14, paddingVertical: 6, borderRadius: 8, backgroundColor: on ? colors.card : 'transparent', flex: compact ? undefined : 1, alignItems: 'center' }}
          >
            <Text style={{ fontWeight: on ? '700' : '500', color: on ? colors.text : colors.muted }}>
              {compact ? (l.code === 'ar' ? 'ع' : l.code.toUpperCase()) : l.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

export default LanguagePicker;
