import { Pressable, Text } from 'react-native';
import { useTheme } from '@/theme/theme';

type Props = { label: string; onPress: () => void; variant?: 'primary' | 'text'; disabled?: boolean };

// Primary: Haldi pill. Text: secondary action, same 48 dp target.
export function Button({ label, onPress, variant = 'primary', disabled = false }: Props) {
  const t = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: primary ? t.colors.action : 'transparent',
        borderRadius: t.radius.pill,
        minHeight: t.touchTarget,
        paddingHorizontal: t.space.xl,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      })}
    >
      <Text style={[t.type.body, { color: primary ? t.colors.onAction : t.colors.ink, fontWeight: '700' }]}>
        {label}
      </Text>
    </Pressable>
  );
}
