import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAgeAnswer } from '@/lib/ageGate';
import { useTheme } from '@/theme/theme';

export default function RootLayout() {
  const t = useTheme();
  const adult = useAgeAnswer() === 'adult';
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.colors.surface },
        }}
      >
        <Stack.Protected guard={adult}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!adult}>
          <Stack.Screen name="age-gate" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
