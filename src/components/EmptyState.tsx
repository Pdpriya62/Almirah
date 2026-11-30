import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/theme';

type Props = { message: string; actionLabel?: string; onAction?: () => void };

// One sentence and one action (docs/frontend.md §7).
export function EmptyState({ message, actionLabel, onAction }: Props) {
  const t = useTheme();
  return (
    <View style={[styles.wrap, { padding: t.space.screen, gap: t.space.xl }]}>
      <Text style={[t.type.body, { color: t.colors.ink, textAlign: 'center' }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={{
            backgroundColor: t.colors.action,
            borderRadius: t.radius.pill,
            minHeight: t.touchTarget,
            paddingHorizontal: t.space.xl,
            justifyContent: 'center',
          }}
        >
          <Text style={[t.type.body, { color: t.colors.onAction, fontWeight: '700' }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
