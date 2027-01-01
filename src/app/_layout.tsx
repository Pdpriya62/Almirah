import { Stack } from 'expo-router';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { getDb } from '@/db/client';
import migrations from '@/db/migrations/migrations';
import { useAgeAnswer } from '@/lib/ageGate';
import { useTheme } from '@/theme/theme';

function openDb() {
  try {
    return getDb();
  } catch (e) {
    console.error(e);
    return null;
  }
}

// Never fall back to an empty wardrobe: that would look like data loss.
function DbError() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.surface }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <EmptyState message="Almari couldn't open your wardrobe. Restart the app to try again." />
    </View>
  );
}

export default function RootLayout() {
  const [db] = useState(openDb);
  return db ? <App db={db} /> : <DbError />;
}

function App({ db }: { db: ReturnType<typeof getDb> }) {
  const t = useTheme();
  const adult = useAgeAnswer() === 'adult';
  const migration = useMigrations(db, migrations);

  if (migration.error) return <DbError />;
  if (!migration.success) return null;

  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.colors.surface },
          headerStyle: { backgroundColor: t.colors.surface },
          headerTintColor: t.colors.ink,
          headerTitleStyle: { fontFamily: t.type.h3.fontFamily, fontWeight: t.type.h3.fontWeight },
          headerShadowVisible: false,
        }}
      >
        <Stack.Protected guard={adult}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="item/new" options={{ headerShown: true, title: 'Add an item' }} />
          <Stack.Screen name="item/[id]" options={{ headerShown: true, title: '' }} />
        </Stack.Protected>
        <Stack.Protected guard={!adult}>
          <Stack.Screen name="age-gate" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
