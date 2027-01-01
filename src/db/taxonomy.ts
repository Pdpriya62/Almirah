// Category taxonomy (docs/database.md §3). Stored as text on items, validated here.
export const CATEGORIES = {
  westernTops: ['tshirt', 'shirt', 'top', 'sweater', 'hoodie', 'jacket', 'blazer'],
  westernBottoms: ['jeans', 'trousers', 'shorts', 'skirt', 'joggers'],
  onePiece: ['dress', 'jumpsuit'],
  indianWear: [
    'saree', 'blouse', 'petticoat', 'kurta', 'kurti', 'salwar', 'churidar', 'palazzo', 'dupatta',
    'lehenga', 'choli', 'sherwani', 'nehru_jacket',
  ],
  footwear: ['sneakers', 'flats', 'heels', 'sandals', 'jutti', 'kolhapuri', 'formal_shoes', 'boots'],
  bagsAndAccessories: ['bag', 'belt', 'watch', 'scarf', 'cap', 'sunglasses'],
  jewellery: ['jhumka', 'earrings', 'necklace', 'bangles', 'ring', 'anklet'],
} as const;

export type Category = (typeof CATEGORIES)[keyof typeof CATEGORIES][number];

const all: ReadonlySet<string> = new Set(Object.values(CATEGORIES).flat());

const indian: ReadonlySet<string> = new Set([...CATEGORIES.indianWear, 'jutti', 'kolhapuri', 'jhumka']);

export const isIndianWear = (category: Category) => indian.has(category);

export const isCategory = (value: string): value is Category => all.has(value);
