import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Brand } from '@/constants/theme';

export function Surface({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.surface, style]}>{children}</View>;
}

export function Eyebrow({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'water' }) {
  return <Text style={[styles.eyebrow, tone === 'water' && styles.eyebrowWater]}>{children}</Text>;
}

export function ActionButton({
  label,
  kind = 'primary',
  loading = false,
  style,
  ...props
}: PressableProps & {
  label: string;
  kind?: 'primary' | 'secondary' | 'quiet' | 'danger';
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? label}
      disabled={loading || props.disabled}
      {...props}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.buttonPrimary,
        kind === 'secondary' && styles.buttonSecondary,
        kind === 'quiet' && styles.buttonQuiet,
        kind === 'danger' && styles.buttonDanger,
        pressed && styles.pressed,
        (loading || props.disabled) && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={kind === 'primary' ? Brand.white : Brand.greenDark} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            kind === 'primary' && styles.buttonTextPrimary,
            kind === 'danger' && styles.buttonTextDanger,
          ]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function ChoicePill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.pill, selected && styles.pillSelected, pressed && styles.pressed]}>
      <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function StatusBadge({
  children,
  tone = 'green',
}: {
  children: ReactNode;
  tone?: 'green' | 'blue' | 'amber' | 'neutral';
}) {
  return (
    <View
      style={[
        styles.badge,
        tone === 'blue' && styles.badgeBlue,
        tone === 'amber' && styles.badgeAmber,
        tone === 'neutral' && styles.badgeNeutral,
      ]}>
      <Text style={styles.badgeText}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: Brand.line,
    borderRadius: 24,
    padding: 20,
    boxShadow: '0 8px 24px rgba(23, 50, 58, 0.05)',
    elevation: 1,
  },
  eyebrow: {
    color: Brand.greenDark,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  eyebrowWater: { color: Brand.water },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  buttonPrimary: { backgroundColor: Brand.greenDark },
  buttonSecondary: { backgroundColor: Brand.mint, borderColor: '#C5E8DD' },
  buttonQuiet: { backgroundColor: Brand.white, borderColor: Brand.line },
  buttonDanger: { backgroundColor: '#FFF3F3', borderColor: '#F0CDCF' },
  buttonText: { color: Brand.greenDark, fontSize: 14, lineHeight: 20, fontWeight: '800' },
  buttonTextPrimary: { color: Brand.white },
  buttonTextDanger: { color: Brand.danger },
  pressed: { opacity: 0.72, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.48 },
  pill: {
    minHeight: 42,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.line,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillSelected: { backgroundColor: Brand.ink, borderColor: Brand.ink },
  pillText: { color: Brand.ink, fontWeight: '700', fontSize: 14 },
  pillTextSelected: { color: Brand.white },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: Brand.mint },
  badgeBlue: { backgroundColor: Brand.waterSoft },
  badgeAmber: { backgroundColor: '#FFF0DF' },
  badgeNeutral: { backgroundColor: '#EAF0EE' },
  badgeText: { color: Brand.ink, fontSize: 11, lineHeight: 14, fontWeight: '800' },
});
