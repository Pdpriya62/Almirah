import { Pressable, Text, View } from 'react-native';
import { useTheme } from '@/theme/theme';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  swatch?: string;
  multi?: boolean; // several chips in the group can be on
};

// Filled with Neel when selected (docs/frontend.md §7).
export function Chip({ label, selected, onPress, swatch, multi }: Props) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.sm,
        minHeight: t.touchTarget,
        paddingHorizontal: t.space.lg,
        borderRadius: t.radius.chip,
        borderWidth: 1,
        borderColor: selected ? t.colors.ink : t.colors.line,
        backgroundColor: selected ? t.colors.ink : t.colors.surfaceRaised,
      }}
    >
      {swatch ? (
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: t.radius.swatch,
            borderWidth: 1,
            borderColor: t.colors.line,
            backgroundColor: swatch,
          }}
        />
      ) : null}
      <Text style={[t.type.small, { color: selected ? t.colors.surface : t.colors.ink }]}>{label}</Text>
    </Pressable>
  );
}
