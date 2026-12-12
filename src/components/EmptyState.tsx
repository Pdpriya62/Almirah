import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { useTheme } from '@/theme/theme';

type Props = { message: string; actionLabel?: string; onAction?: () => void };

// One sentence and one action (docs/frontend.md §7).
export function EmptyState({ message, actionLabel, onAction }: Props) {
  const t = useTheme();
  return (
    <View style={[styles.wrap, { padding: t.space.screen, gap: t.space.xl }]}>
      <Text style={[t.type.body, { color: t.colors.ink, textAlign: 'center' }]}>{message}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
