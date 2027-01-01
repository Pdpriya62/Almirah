import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ItemForm } from '@/components/ItemForm';
import { getDb } from '@/db/client';
import { deleteItem, getItem, updateItem, type ItemChanges } from '@/db/repository';
import { deleteItemImages, itemImageUri } from '@/lib/itemImages';
import { FORMALITY, label, seasonText, spokenLabel, WARMTH } from '@/lib/itemText';
import { useTheme } from '@/theme/theme';

export default function ItemDetail() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState(() => getItem(getDb(), id));
  const [editing, setEditing] = useState(false);

  if (!item) return <EmptyState message="This item isn't in your wardrobe." />;

  const change = (changes: ItemChanges) => {
    try {
      setItem(updateItem(getDb(), item.id, changes));
      return true;
    } catch (e) {
      console.error(e);
      Alert.alert("Couldn't save the change", 'Try again.');
      return false;
    }
  };

  const remove = () => {
    try {
      deleteItem(getDb(), item.id);
    } catch (e) {
      console.error(e);
      Alert.alert("Couldn't delete this item", 'Try again.');
      return;
    }
    try {
      deleteItemImages(item.cutoutPath, item.thumbPath);
    } catch (e) {
      console.error(e);
    }
    router.back();
  };

  const confirmRemove = () =>
    Alert.alert('Delete this item?', "Its photo is removed from Almari too. This can't be undone.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ]);

  if (editing) {
    return (
      <ItemForm
        imageUri={itemImageUri(item.cutoutPath)}
        item={item}
        submitLabel="Save changes"
        onSubmit={(fields) => {
          if (change(fields)) setEditing(false);
        }}
      />
    );
  }

  const facts = [
    `${label(item.category)}, ${label(item.pattern).toLowerCase()}`,
    `${FORMALITY[item.formality - 1]}, ${WARMTH[item.warmth - 1].toLowerCase()}`,
    seasonText(item.seasonMask),
    item.wearCount ? `Worn ${item.wearCount} times` : 'Not worn yet',
  ];
  const archived = item.status === 'archived';

  return (
    <ScrollView contentContainerStyle={{ padding: t.space.screen, paddingBottom: t.space.xxl + insets.bottom, gap: t.space.lg }}>
      <Image
        source={itemImageUri(item.cutoutPath)}
        cachePolicy="memory" // the default leaves a copy on disk after the item is deleted
        contentFit="contain"
        style={{ width: '100%', height: 320 }}
        accessibilityLabel={spokenLabel(item)}
      />
      <Text accessibilityRole="header" style={[t.type.h2, { color: t.colors.ink }]}>{item.name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: t.radius.swatch,
            borderWidth: 1,
            borderColor: t.colors.line,
            backgroundColor: item.primaryHex,
          }}
        />
        <Text style={[t.type.body, { color: t.colors.ink }]}>{item.colorName}</Text>
      </View>
      {facts.map((fact) => (
        <Text key={fact} style={[t.type.body, { color: t.colors.inkMuted }]}>{fact}</Text>
      ))}
      <Button label="Edit" onPress={() => setEditing(true)} />
      <Button
        label={archived ? 'Move back to wardrobe' : 'Archive'}
        variant="text"
        onPress={() => change({ status: archived ? 'active' : 'archived' })}
      />
      <Button label="Delete" variant="text" onPress={confirmRemove} />
    </ScrollView>
  );
}
