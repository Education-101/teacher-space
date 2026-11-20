import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LANGUAGES, t, useLanguage, useLayout } from '../lib/i18n';
import { colors } from './ui';

/** A dropdown with the three languages: the current one shown, the list opens on tap. */
const LanguageSelect: React.FC = () => {
  const { lang, setLang } = useLanguage();
  const { row } = useLayout();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('Language')}: ${current.label}`}
        onPress={() => setOpen(true)}
        style={{
          flexDirection: row,
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.card,
        }}
      >
        <Ionicons name="globe-outline" size={18} color={colors.muted} />
        <Text style={{ fontWeight: '600', color: colors.text }}>{current.label}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.muted} />
      </Pressable>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityLabel={t('Cancel')}
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', padding: 32 }}
        >
          <View accessibilityRole="menu" style={{ backgroundColor: colors.card, borderRadius: 16, paddingVertical: 6 }}>
            {LANGUAGES.map((l) => {
              const on = l.code === lang;
              return (
                <Pressable
                  key={l.code}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    setOpen(false);
                    if (!on) setLang(l.code);
                  }}
                  style={({ pressed }) => ({
                    flexDirection: row,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 18,
                    paddingVertical: 14,
                    backgroundColor: pressed ? colors.bg : 'transparent',
                  })}
                >
                  <Text style={{ fontSize: 16, fontWeight: on ? '700' : '400', color: on ? colors.primary : colors.text }}>{l.label}</Text>
                  {on && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
};

export default LanguageSelect;
