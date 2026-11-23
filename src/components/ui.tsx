import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { t, useLayout } from '../lib/i18n';

export const colors = {
  bg: '#F3F5F9',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  faint: '#9CA3AF',
  line: '#E5E7EB',
  primary: '#4F46E5',
  primarySoft: '#EEF2FF',
  red: '#DC2626',
  redSoft: '#FEF2F2',
  amber: '#B45309',
  amberSoft: '#FFFBEB',
  orange: '#EA580C',
  orangeSoft: '#FFF7ED',
  green: '#047857',
  greenSoft: '#ECFDF5',
};

/** Text that follows the reading direction. */
export const T: React.FC<TextProps & { muted?: boolean; size?: number; bold?: boolean; color?: string }> = ({
  muted,
  size = 15,
  bold,
  color,
  style,
  ...props
}) => {
  const { start, writingDirection } = useLayout();
  return (
    <Text
      {...props}
      style={[
        { fontSize: size, color: color ?? (muted ? colors.muted : colors.text), textAlign: start, writingDirection },
        bold && { fontWeight: '700' },
        style,
      ]}
    />
  );
};

/** A row in reading order (right to left in Arabic). */
export const Row: React.FC<{ children: React.ReactNode; style?: ViewStyle | ViewStyle[]; gap?: number }> = ({ children, style, gap = 8 }) => {
  const { row } = useLayout();
  return <View style={[{ flexDirection: row, alignItems: 'center', gap }, style]}>{children}</View>;
};

/**
 * A scrolling form that stays usable with the phone keyboard open: the view
 * shrinks above the keyboard (Android apps are edge-to-edge, so the window
 * itself no longer does), and the field being typed in is scrolled into view.
 * (react-native-keyboard-controller would do this too, but it is not in Expo Go.)
 */
export const KeyboardScroll: React.FC<ScrollViewProps & { children: React.ReactNode }> = ({ children, onScroll, ...props }) => {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', (e) => {
      // the field with the cursor, measured on screen against the keyboard's top
      const input = TextInput.State.currentlyFocusedInput() as unknown as {
        measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
      } | null;
      input?.measureInWindow?.((_x, y, _w, h) => {
        const overlap = y + h + 24 - e.endCoordinates.screenY;
        if (overlap > 0) ref.current?.scrollTo({ y: offset.current + overlap, animated: true });
      });
    });
    return () => sub.remove();
  }, []);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        ref={ref}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEventThrottle={16}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y;
          onScroll?.(e);
        }}
        {...props}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

/** A scrolling page with pull-to-refresh; fields stay above the keyboard. */
export const Screen: React.FC<{ children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; header?: React.ReactNode }> = ({
  children,
  refreshing = false,
  onRefresh,
  header,
}) => (
  <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
    {header}
    <KeyboardScroll
      contentContainerStyle={styles.content}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
    >
      {children}
    </KeyboardScroll>
  </SafeAreaView>
);

export const Card: React.FC<{ children: React.ReactNode; style?: ViewStyle | ViewStyle[] }> = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const Title: React.FC<{ children: React.ReactNode; sub?: string }> = ({ children, sub }) => (
  <View style={{ marginBottom: 4 }}>
    <T size={26} bold>
      {children}
    </T>
    {sub ? <T muted>{sub}</T> : null}
  </View>
);

/** A small coloured label, e.g. "Absent". */
export const Pill: React.FC<{ label: string; color: string; bg: string }> = ({ label, color, bg }) => (
  <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
    <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{label}</Text>
  </View>
);

/** Week A or B, always in the same colours (A green, B violet) as the desktop app. */
export const WeekBadge: React.FC<{ week: 'A' | 'B'; label?: string }> = ({ week, label }) => (
  <View
    style={{
      backgroundColor: week === 'A' ? '#D1FAE5' : '#EDE9FE',
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 4,
      alignSelf: 'center',
    }}
  >
    <Text style={{ color: week === 'A' ? '#065F46' : '#5B21B6', fontWeight: '800', fontSize: 13 }}>{label ?? week}</Text>
  </View>
);

export const Button: React.FC<{ title: string; onPress: () => void; disabled?: boolean; busy?: boolean; kind?: 'primary' | 'plain' | 'danger' }> = ({
  title,
  onPress,
  disabled,
  busy,
  kind = 'primary',
}) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    disabled={disabled || busy}
    style={({ pressed }) => [
      styles.button,
      kind === 'primary' && { backgroundColor: colors.primary },
      kind === 'plain' && { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
      kind === 'danger' && { backgroundColor: colors.redSoft },
      (disabled || busy) && { opacity: 0.5 },
      pressed && { opacity: 0.8 },
    ]}
  >
    {busy ? (
      <ActivityIndicator color={kind === 'primary' ? '#fff' : colors.primary} />
    ) : (
      <Text style={{ color: kind === 'primary' ? '#fff' : kind === 'danger' ? colors.red : colors.text, fontWeight: '700', fontSize: 16 }}>{title}</Text>
    )}
  </Pressable>
);

/** A labelled text field; password fields get an eye button to show what was typed. */
export const Field: React.FC<TextInputProps & { label: string }> = ({ label, style, secureTextEntry, ...props }) => {
  const { start, rtl } = useLayout();
  const [hidden, setHidden] = useState(true);
  const password = !!secureTextEntry;
  return (
    <View style={{ gap: 6 }}>
      <T size={13} bold muted>
        {label}
      </T>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          placeholderTextColor={colors.faint}
          {...props}
          secureTextEntry={password && hidden}
          style={[styles.input, { textAlign: start }, password && (rtl ? { paddingLeft: 48 } : { paddingRight: 48 }), style]}
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('Show password') : t('Hide password')}
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            style={[{ position: 'absolute', padding: 8 }, rtl ? { left: 6 } : { right: 6 }]}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={22} color={colors.muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
};

export const ErrorBox: React.FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <View accessibilityRole="alert" style={styles.error}>
      <T color={colors.red}>{message}</T>
    </View>
  ) : null;

export const Empty: React.FC<{ text: string }> = ({ text }) => (
  <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
    <T muted style={{ textAlign: 'center' }}>
      {text}
    </T>
  </Card>
);

export const Loading = () => (
  <View style={{ paddingVertical: 40 }}>
    <ActivityIndicator color={colors.primary} />
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.line, gap: 6 },
  button: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  error: { backgroundColor: colors.redSoft, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#FECACA' },
});

/** A screen's top bar with a back button (for screens opened over the tabs). */
export const TopBar: React.FC<{ title: string; sub?: string; onBack: () => void; backLabel: string }> = ({ title, sub, onBack, backLabel }) => {
  const { row, rtl } = useLayout();
  return (
    <View style={{ flexDirection: row, alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.line }}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} hitSlop={10} style={{ padding: 4 }}>
        <Text style={{ fontSize: 22, color: colors.primary }}>{rtl ? '›' : '‹'}</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        <T bold size={17}>
          {title}
        </T>
        {sub ? (
          <T size={13} muted>
            {sub}
          </T>
        ) : null}
      </View>
    </View>
  );
};
