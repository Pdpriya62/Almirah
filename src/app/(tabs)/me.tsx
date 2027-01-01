import { reloadAppAsync } from 'expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, Text } from 'react-native';
import { Button } from '@/components/Button';
import { getDb } from '@/db/client';
import { countItems } from '@/db/repository';
import { deleteAllData, storageUsed } from '@/lib/privacy';
import { useTheme } from '@/theme/theme';

const megabytes = (bytes: number) => (bytes < 100_000 ? 'less than 0.1 MB' : `${(bytes / 1e6).toFixed(1)} MB`);

export default function Me() {
  const t = useTheme();
  const [stored, setStored] = useState({ items: 0, bytes: 0 });
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => setStored({ items: countItems(getDb()), bytes: storageUsed() }), []));

  // The reload opens a fresh database, or the old one again if nothing was deleted yet.
  const wipe = async () => {
    setBusy(true);
    try {
      await deleteAllData();
    } catch (e) {
      console.error(e);
      Alert.alert("Couldn't delete everything", 'Almari will reload. Then try again.', [
        { text: 'Reload', onPress: () => reloadAppAsync() },
      ], { cancelable: false });
      return;
    }
    await reloadAppAsync();
  };

  const confirm = () =>
    Alert.alert(
      'Delete all data?',
      "Your wardrobe, its photos and your history are removed from Almari. Your gallery isn't touched. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete all', style: 'destructive', onPress: wipe },
      ],
    );

  return (
    <ScrollView contentContainerStyle={{ padding: t.space.screen, gap: t.space.lg }}>
      <Text accessibilityRole="header" style={[t.type.h2, { color: t.colors.ink }]}>Privacy</Text>
      <Text style={[t.type.body, { color: t.colors.ink }]}>
        Your wardrobe is stored only on this phone, and its database is encrypted.
      </Text>
      <Text style={[t.type.body, { color: t.colors.inkMuted }]}>
        {`${stored.items} ${stored.items === 1 ? 'item' : 'items'}, ${megabytes(stored.bytes)}`}
      </Text>
      <Button label={busy ? 'Deleting' : 'Delete all data'} variant="text" disabled={busy} onPress={confirm} />
    </ScrollView>
  );
}
