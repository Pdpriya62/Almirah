import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { setAgeAnswer, useAgeAnswer } from '@/lib/ageGate';
import { useTheme } from '@/theme/theme';

// v1 is 18+ only (progress.md Q6). Shown once, before anything else.
export default function AgeGate() {
  const t = useTheme();
  const answer = useAgeAnswer();
  const minor = answer === 'minor';

  return (
    <SafeAreaView style={{ flex: 1, padding: t.space.screen, justifyContent: 'center', gap: t.space.xxl }}>
      <View style={{ gap: t.space.md }}>
        <Text accessibilityRole="header" style={[t.type.h1, { color: t.colors.ink }]}>
          {minor ? 'Almari is for adults' : 'How old are you?'}
        </Text>
        <Text style={[t.type.body, { color: t.colors.inkMuted }]}>
          {minor
            ? 'Sorry, you need to be 18 or older to use Almari.'
            : 'Almari is for people aged 18 and over.'}
        </Text>
      </View>
      {minor ? null : (
        <View style={{ gap: t.space.sm }}>
          <Button label="I'm 18 or older" onPress={() => setAgeAnswer('adult')} />
          <Button label="I'm under 18" variant="text" onPress={() => setAgeAnswer('minor')} />
        </View>
      )}
    </SafeAreaView>
  );
}
