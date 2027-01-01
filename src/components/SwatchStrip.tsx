import { View } from 'react-native';
import { useTheme } from '@/theme/theme';

type Props = { colors: { name: string; hex: string }[] };

// The outfit's colours, each once (docs/frontend.md §7).
export function SwatchStrip({ colors }: Props) {
  const t = useTheme();
  const unique = colors.filter((c, i) => colors.findIndex((o) => o.hex === c.hex) === i).slice(0, 6);
  return (
    <View
      accessible
      accessibilityLabel={`Colours: ${unique.map((c) => c.name).join(', ')}`}
      style={{ flexDirection: 'row', gap: t.space.sm }}
    >
      {unique.map((c) => (
        <View
          key={c.hex}
          style={{
            width: 20,
            height: 20,
            borderRadius: t.radius.swatch,
            borderWidth: 1,
            borderColor: t.colors.line,
            backgroundColor: c.hex,
          }}
        />
      ))}
    </View>
  );
}
