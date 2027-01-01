import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { SwatchStrip } from '@/components/SwatchStrip';
import { getDb, newId } from '@/db/client';
import {
  getRules, getSetting, listItems, listOccasions, localDay, logWear, outfitKey, setSetting, wornOn,
  type Item, type Occasion,
} from '@/db/repository';
import { suggestOutfits } from '@/engine/suggest';
import type { Outfit } from '@/engine/types';
import { itemImageUri } from '@/lib/itemImages';
import { label, spokenLabel } from '@/lib/itemText';
import { useTheme } from '@/theme/theme';

const LAST_OCCASION = 'last_occasion';
const add = () => router.push('/item/new');
const keyOf = (o: Outfit) => outfitKey(o.picked.map((p) => p.item.id));

// shortcut: no weather or season yet, so warm clothes can show up on hot days; pass both once the weather client exists.
function load(occasion: Occasion) {
  const db = getDb();
  const now = new Date();
  const items = listItems(db);
  return {
    items: new Map(items.map((i) => [i.id, i])),
    outfits: suggestOutfits(items, { occasion, now }, getRules(db).rules),
    worn: wornOn(db, localDay(now)),
  };
}

export default function Today() {
  const t = useTheme();
  const [occasions] = useState(() => listOccasions(getDb()));
  const [occasion, setOccasion] = useState(() => {
    const last = getSetting(getDb(), LAST_OCCASION);
    return occasions.find((o) => o.id === last) ?? occasions.find((o) => o.id === 'casual') ?? occasions[0];
  });
  const [data, setData] = useState(() => load(occasion));
  const [main, setMain] = useState(0);

  // Runs on focus and when the occasion changes, so wardrobe edits show on return.
  useFocusEffect(
    useCallback(() => {
      setData(load(occasion));
      setMain(0);
    }, [occasion]),
  );

  const choose = (o: Occasion) => {
    setOccasion(o);
    setSetting(getDb(), LAST_OCCASION, o.id);
  };

  const outfit = data.outfits[main] as Outfit | undefined;
  const itemsOf = (o: Outfit) => o.picked.flatMap((p) => data.items.get(p.item.id) ?? []);

  const wear = (o: Outfit) => {
    const now = new Date();
    try {
      const db = getDb();
      const { version } = getRules(db);
      logWear(db, { id: newId(), outfitId: newId(), outfit: o, occasionId: occasion.id, rulesVersion: version, now });
      setData({ ...data, worn: wornOn(db, localDay(now)) }); // the outfits stay as they are, so the screen doesn't jump
    } catch (e) {
      console.error(e);
      Alert.alert("Couldn't log this outfit", 'Try again.');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: t.space.screen, paddingVertical: t.space.sm, gap: t.space.sm }}
      >
        {occasions.map((o) => (
          <Chip key={o.id} label={o.label} selected={o.id === occasion.id} onPress={() => choose(o)} />
        ))}
      </ScrollView>
      {!outfit ? (
        <EmptyState
          message={
            data.items.size === 0
              ? 'Nothing here yet. Add your clothes to see outfits.'
              : `No outfit for ${occasion.label.toLowerCase()} yet. Add more clothes that suit it.`
          }
          actionLabel="Add"
          onAction={add}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: t.space.screen, gap: t.space.lg }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {itemsOf(outfit).map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={spokenLabel(item)}
                onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
                style={{ width: '50%', padding: t.space.sm }}
              >
                <Cutout uri={itemImageUri(item.cutoutPath)} />
              </Pressable>
            ))}
          </View>
          <SwatchStrip colors={itemsOf(outfit).map((i) => ({ name: i.colorName, hex: i.primaryHex }))} />
          {outfit.reasons[0] ? (
            <Text style={[t.type.body, { color: t.colors.ink }]}>{outfit.reasons[0].text}</Text>
          ) : null}
          {outfit.missing.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[t.type.small, { color: t.colors.inkMuted, flex: 1 }]}>
                {`Missing: ${outfit.missing.map((s) => label(s).toLowerCase()).join(', ')}`}
              </Text>
              <Button label="Add" variant="text" onPress={add} />
            </View>
          ) : null}
          {data.worn.includes(keyOf(outfit)) ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[t.type.body, { color: t.colors.positive, textAlign: 'center', paddingVertical: t.space.md }]}
            >
              Logged for today
            </Text>
          ) : (
            <Button label="Wear this" onPress={() => wear(outfit)} />
          )}
          {data.outfits.length > 1 ? (
            <>
              <Text accessibilityRole="header" style={[t.type.h3, { color: t.colors.ink }]}>Other options</Text>
              <View style={{ flexDirection: 'row', gap: t.space.lg }}>
                {data.outfits.map((o, i) =>
                  i === main ? null : <Option key={keyOf(o)} items={itemsOf(o)} onPress={() => setMain(i)} />,
                )}
              </View>
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function Cutout({ uri }: { uri: string }) {
  return (
    <Image
      source={uri}
      cachePolicy="memory" // the default leaves a copy on disk after the item is deleted
      contentFit="contain"
      style={{ width: '100%', aspectRatio: 1 }}
    />
  );
}

// Tapping a smaller outfit makes it the large one.
function Option({ items, onPress }: { items: Item[]; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Show outfit: ${items.map(spokenLabel).join(', ')}`}
      onPress={onPress}
      style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {items.slice(0, 4).map((item) => (
        <View key={item.id} style={{ width: '50%' }}>
          <Cutout uri={itemImageUri(item.thumbPath)} />
        </View>
      ))}
    </Pressable>
  );
}
