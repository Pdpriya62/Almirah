import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { getDb } from '@/db/client';
import { listItems, type Item, type ItemFilter } from '@/db/repository';
import { CATEGORIES } from '@/db/taxonomy';
import { itemImageUri } from '@/lib/itemImages';
import { spokenLabel } from '@/lib/itemText';
import { useTheme } from '@/theme/theme';

const FILTERS: { label: string; filter: ItemFilter }[] = [
  { label: 'All', filter: {} },
  { label: 'Tops', filter: { categories: [...CATEGORIES.westernTops] } },
  { label: 'Bottoms', filter: { categories: [...CATEGORIES.westernBottoms] } },
  { label: 'Dresses', filter: { categories: [...CATEGORIES.onePiece] } },
  { label: 'Indian wear', filter: { categories: [...CATEGORIES.indianWear] } },
  { label: 'Shoes', filter: { categories: [...CATEGORIES.footwear] } },
  { label: 'Accessories', filter: { categories: [...CATEGORIES.bagsAndAccessories, ...CATEGORIES.jewellery] } },
  { label: 'Unworn for 60+ days', filter: { unwornDays: 60 } },
  { label: 'Archived', filter: { status: 'archived' } },
];

const add = () => router.push('/item/new');

export default function Wardrobe() {
  const t = useTheme();
  const [selected, setSelected] = useState(0);
  const [items, setItems] = useState<Item[]>(() => listItems(getDb()));

  // Runs on focus and when the filter changes, so adds, edits and deletes show on return.
  useFocusEffect(useCallback(() => setItems(listItems(getDb(), FILTERS[selected].filter)), [selected]));

  // Filters stay visible when this is empty, or archived items would be out of reach.
  const nothing = selected === 0 && items.length === 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: t.space.screen, paddingVertical: t.space.sm, gap: t.space.sm }}
      >
        {FILTERS.map((f, i) => (
          <Chip key={f.label} label={f.label} selected={i === selected} onPress={() => setSelected(i)} />
        ))}
      </ScrollView>
      {nothing ? (
        <EmptyState message="Your wardrobe is empty. Add your first item." actionLabel="Add" onAction={add} />
      ) : items.length === 0 ? (
        <EmptyState message="Nothing matches this filter." actionLabel="Show all" onAction={() => setSelected(0)} />
      ) : (
        <FlashList
          data={items}
          numColumns={3}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: t.space.md, paddingBottom: 96 }}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={spokenLabel(item)}
              onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
              style={{ padding: t.space.sm, gap: t.space.xs }}
            >
              <Image
                source={itemImageUri(item.thumbPath)}
                cachePolicy="memory" // the default leaves a copy on disk after the item is deleted
                recyclingKey={item.id}
                contentFit="contain"
                style={{ width: '100%', aspectRatio: 3 / 4 }}
              />
              <Text numberOfLines={1} style={[t.type.small, { color: t.colors.ink }]}>{item.name}</Text>
            </Pressable>
          )}
        />
      )}
      {nothing ? null : (
        <View style={{ position: 'absolute', right: t.space.screen, bottom: t.space.lg }}>
          <Button label="Add" onPress={add} />
        </View>
      )}
    </View>
  );
}
