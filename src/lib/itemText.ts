import type { Item } from '../db/repository.ts';

export const FORMALITY = ['Home', 'Casual', 'Smart', 'Formal', 'Grand'] as const;
export const WARMTH = ['Very light', 'Light', 'Medium', 'Warm', 'Very warm'] as const;
// Bit flags of items.season_mask
export const SEASONS = [
  { bit: 1, label: 'Summer' },
  { bit: 2, label: 'Monsoon' },
  { bit: 4, label: 'Winter' },
  { bit: 8, label: 'Mild' },
] as const;

// 'nehru_jacket' -> 'Nehru jacket'
export const label = (key: string) => {
  if (key === 'tshirt') return 'T-shirt';
  const words = key.replace(/_/g, ' ');
  return words[0].toUpperCase() + words.slice(1);
};

export const defaultName = (colorName: string, category: string) => `${colorName} ${label(category).toLowerCase()}`;

// Screen readers always hear the colour and type, even when the user's own name leaves them out.
export const spokenLabel = (item: Pick<Item, 'name' | 'colorName' | 'category'>) => {
  const what = defaultName(item.colorName, item.category);
  return item.name.toLowerCase() === what.toLowerCase() ? item.name : `${item.name}, ${what}`;
};

export const seasonText = (mask: number) =>
  mask === 15 ? 'All seasons' : SEASONS.filter((s) => mask & s.bit).map((s) => s.label).join(', ');
