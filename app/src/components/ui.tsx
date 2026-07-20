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
      {...props}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(loading || props.disabled), busy: loading }}
      disabled={loading || props.disabled}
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
  selectionRole = 'radio',
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  selectionRole?: 'radio' | 'checkbox';
}) {
  return (
    <Pressable
      accessibilityRole={selectionRole}
      accessibilityState={selectionRole === 'checkbox' ? { checked: selected } : { selected }}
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
    borderWidth: 2,
    borderColor: Brand.line,
    borderRadius: 12,
    padding: 20,
    boxShadow: '5px 5px 0 #242424',
    elevation: 3,
  },
  eyebrow: {
    color: Brand.greenDark,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  eyebrowWater: { color: Brand.ink },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Brand.ink,
    boxShadow: '4px 4px 0 #242424',
  },
  buttonPrimary: { backgroundColor: Brand.coral, boxShadow: '4px 4px 0 #FFD44F' },
  buttonSecondary: { backgroundColor: Brand.sun, boxShadow: '4px 4px 0 #F45D4C' },
  buttonQuiet: { backgroundColor: Brand.white, boxShadow: '4px 4px 0 #08A6AD' },
  buttonDanger: { backgroundColor: '#FFE6E0', boxShadow: '4px 4px 0 #F45D4C' },
  buttonText: { color: Brand.ink, fontSize: 14, lineHeight: 20, fontWeight: '900' },
  buttonTextPrimary: { color: Brand.ink },
  buttonTextDanger: { color: Brand.danger },
  pressed: { opacity: 0.78, transform: [{ translateX: 2 }, { translateY: 2 }] },
  disabled: { opacity: 0.48 },
  pill: {
    minHeight: 42,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: Brand.line,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillSelected: { backgroundColor: Brand.sun, borderColor: Brand.ink, boxShadow: '3px 3px 0 #F45D4C' },
  pillText: { color: Brand.ink, fontWeight: '700', fontSize: 14 },
  pillTextSelected: { color: Brand.ink, fontWeight: '900' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.mint },
  badgeBlue: { backgroundColor: Brand.water },
  badgeAmber: { backgroundColor: Brand.sun },
  badgeNeutral: { backgroundColor: Brand.white },
  badgeText: { color: Brand.ink, fontSize: 11, lineHeight: 14, fontWeight: '800' },
});
