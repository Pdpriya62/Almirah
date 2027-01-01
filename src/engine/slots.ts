import { CATEGORIES } from '../db/taxonomy.ts';

const c = CATEGORIES;
const ETHNIC_BOTTOMS = ['salwar', 'churidar', 'palazzo', 'jeans', 'trousers'];

// Which categories can fill each slot named in rules_config 'templates'.
const SLOTS: Record<string, readonly string[]> = {
  top: ['tshirt', 'shirt', 'top', 'sweater', 'hoodie'],
  bottom: c.westernBottoms,
  dress: c.onePiece,
  shoes: ['sneakers', 'flats', 'heels', 'sandals', 'formal_shoes', 'boots'],
  layer: ['jacket', 'blazer', 'sweater', 'hoodie'],
  bag: ['bag'],
  accessory: ['belt', 'watch', 'scarf', 'cap', 'sunglasses'],
  kurta: ['kurta', 'kurti'],
  kurta_or_sherwani: ['kurta', 'sherwani'],
  dupatta: ['dupatta'],
  jacket: ['nehru_jacket', 'blazer'],
  footwear: ['jutti', 'kolhapuri', 'sandals', 'flats', 'heels', 'formal_shoes'],
  jewellery: c.jewellery,
  saree: ['saree'],
  blouse: ['blouse'],
  lehenga: ['lehenga'],
  choli: ['choli'],
};

export const isWestern = (template: string) => template.startsWith('western');

export function fits(template: string, slot: string, category: string): boolean {
  const allowed = slot === 'bottom' && !isWestern(template) ? ETHNIC_BOTTOMS : SLOTS[slot];
  if (!allowed) throw new Error(`Unknown slot in rules_config: ${slot}`);
  return allowed.includes(category);
}
