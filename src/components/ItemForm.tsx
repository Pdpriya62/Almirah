import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import type { Item, ItemChanges } from '@/db/repository';
import { PATTERNS } from '@/db/schema';
import { CATEGORIES, isIndianWear, type Category } from '@/db/taxonomy';
import { GARMENT_COLORS, hexToLab } from '@/lib/color';
import { defaultName, FORMALITY, label, SEASONS, WARMTH } from '@/lib/itemText';
import { useTheme } from '@/theme/theme';

export type ItemFields = Required<
  Pick<
    ItemChanges,
    | 'name' | 'category' | 'isIndianWear' | 'primaryHex' | 'primaryL' | 'primaryA' | 'primaryB'
    | 'colorName' | 'pattern' | 'formality' | 'warmth' | 'seasonMask'
  >
>;

type Props = {
  imageUri: string;
  item?: Item;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (fields: ItemFields) => void;
};

function Field({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm }}>
      <Text accessibilityRole="header" style={[t.type.h3, { color: t.colors.ink }]}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm }}>{children}</View>
    </View>
  );
}

export function ItemForm({ imageUri, item, submitLabel, busy = false, onSubmit }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // A suggested name is left blank so it follows later changes to type or colour.
  const [name, setName] = useState(
    !item || item.name === defaultName(item.colorName, item.category) ? '' : item.name,
  );
  const [category, setCategory] = useState(item?.category as Category | undefined);
  const [color, setColor] = useState<{ name: string; hex: string } | undefined>(
    item && { name: item.colorName, hex: item.primaryHex },
  );
  const [pattern, setPattern] = useState<Item['pattern']>(item?.pattern ?? 'solid');
  const [formality, setFormality] = useState(item?.formality ?? 2);
  const [warmth, setWarmth] = useState(item?.warmth ?? 2);
  const [seasonMask, setSeasonMask] = useState(item?.seasonMask ?? 15);
  const [tried, setTried] = useState(false);

  const missing = [!category && 'a type', !color && 'a colour', !seasonMask && 'a season'].filter(Boolean).join(' and ');

  const submit = () => {
    setTried(true);
    if (!category || !color || !seasonMask) return;
    const lab = hexToLab(color.hex);
    onSubmit({
      name: name.trim() || defaultName(color.name, category),
      category,
      isIndianWear: isIndianWear(category),
      primaryHex: color.hex,
      primaryL: lab.l,
      primaryA: lab.a,
      primaryB: lab.b,
      colorName: color.name,
      pattern,
      formality,
      warmth,
      seasonMask,
    });
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ padding: t.space.screen, paddingBottom: t.space.xxl + insets.bottom, gap: t.space.xl }}
    >
      <Image source={imageUri} cachePolicy="memory" contentFit="contain" style={{ width: '100%', height: 240 }} accessibilityLabel="Your photo" />
      <Field title="Type">
        {Object.values(CATEGORIES).flat().map((c) => (
          <Chip key={c} label={label(c)} selected={c === category} onPress={() => setCategory(c)} />
        ))}
      </Field>
      <Field title="Main colour">
        {GARMENT_COLORS.map((c) => (
          <Chip key={c.name} label={c.name} swatch={c.hex} selected={c.name === color?.name} onPress={() => setColor(c)} />
        ))}
      </Field>
      <Field title="Pattern">
        {PATTERNS.map((p) => (
          <Chip key={p} label={label(p)} selected={p === pattern} onPress={() => setPattern(p)} />
        ))}
      </Field>
      <Field title="How dressy">
        {FORMALITY.map((f, i) => (
          <Chip key={f} label={f} selected={i + 1 === formality} onPress={() => setFormality(i + 1)} />
        ))}
      </Field>
      <Field title="How warm">
        {WARMTH.map((w, i) => (
          <Chip key={w} label={w} selected={i + 1 === warmth} onPress={() => setWarmth(i + 1)} />
        ))}
      </Field>
      <Field title="Seasons">
        {SEASONS.map((s) => (
          <Chip
            key={s.bit}
            multi
            label={s.label}
            selected={(seasonMask & s.bit) !== 0}
            onPress={() => setSeasonMask(seasonMask ^ s.bit)}
          />
        ))}
      </Field>
      <Field title="Name">
        <TextInput
          accessibilityLabel="Name"
          value={name}
          onChangeText={setName}
          maxLength={80}
          placeholder={category && color ? defaultName(color.name, category) : 'Optional'}
          placeholderTextColor={t.colors.inkMuted}
          style={[
            t.type.body,
            {
              flex: 1,
              minHeight: t.touchTarget,
              paddingHorizontal: t.space.lg,
              borderRadius: t.radius.input,
              borderWidth: 1,
              borderColor: t.colors.line,
              backgroundColor: t.colors.surfaceRaised,
              color: t.colors.ink,
            },
          ]}
        />
      </Field>
      {tried && missing ? (
        <Text accessibilityLiveRegion="polite" style={[t.type.body, { color: t.colors.negative }]}>
          {`Choose ${missing} first.`}
        </Text>
      ) : null}
      <Button label={busy ? 'Saving' : submitLabel} disabled={busy} onPress={submit} />
    </ScrollView>
  );
}
