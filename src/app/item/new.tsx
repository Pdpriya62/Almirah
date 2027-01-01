import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { ItemForm, type ItemFields } from '@/components/ItemForm';
import { getDb, newId } from '@/db/client';
import { createItem, nowIso } from '@/db/repository';
import { deleteItemImages, discardPicked, saveItemImages, type Picked } from '@/lib/itemImages';
import { useTheme } from '@/theme/theme';

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, quality: 1 };

export default function NewItem() {
  const t = useTheme();
  const [picked, setPicked] = useState<Picked>();
  const [busy, setBusy] = useState(false);

  // Cleared on open too, in case the app was killed while this screen was up.
  useEffect(() => {
    discardPicked();
    return discardPicked;
  }, []);

  const pick = async (from: 'camera' | 'library') => {
    try {
      if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        Alert.alert('Camera is off for Almari', 'Turn it on in Settings, or choose a photo instead.');
        return;
      }
      const result = await (from === 'camera'
        ? ImagePicker.launchCameraAsync(OPTIONS)
        : ImagePicker.launchImageLibraryAsync(OPTIONS));
      if (result.canceled) return;
      const { uri, width, height } = result.assets[0];
      setPicked({ uri, width, height });
    } catch (e) {
      console.error(e);
      Alert.alert("Couldn't open this photo", 'Try another one.');
    }
  };

  const save = async (fields: ItemFields) => {
    if (!picked || busy) return;
    setBusy(true);
    try {
      const id = newId();
      const paths = await saveItemImages(id, picked);
      try {
        createItem(getDb(), { id, ...fields, ...paths, source: 'manual', confirmedAt: nowIso() });
      } catch (e) {
        deleteItemImages(paths.cutoutPath, paths.thumbPath);
        throw e;
      }
      router.back();
    } catch (e) {
      console.error(e);
      setBusy(false);
      Alert.alert("Couldn't save this item", 'Check that your phone has free space, then try again.');
    }
  };

  if (picked) return <ItemForm imageUri={picked.uri} submitLabel="Add" busy={busy} onSubmit={save} />;

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: t.space.screen, gap: t.space.lg }}>
      <Text style={[t.type.body, { color: t.colors.ink }]}>
        Use a photo of one item on a plain background. It stays on this phone.
      </Text>
      <Button label="Take a photo" onPress={() => pick('camera')} />
      <Button label="Choose a photo" variant="text" onPress={() => pick('library')} />
    </View>
  );
}
