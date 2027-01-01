// Garment colours the user can pick from, named in words for labels and screen readers.
export const GARMENT_COLORS = [
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Cream', hex: '#F3E9D2' },
  { name: 'Beige', hex: '#D8C3A5' },
  { name: 'Grey', hex: '#8E9299' },
  { name: 'Black', hex: '#1A1A1A' },
  { name: 'Brown', hex: '#6F4E37' },
  { name: 'Red', hex: '#C62828' },
  { name: 'Maroon', hex: '#6D1A2D' },
  { name: 'Rust', hex: '#B7472A' },
  { name: 'Orange', hex: '#EF7B22' },
  { name: 'Mustard', hex: '#D9A017' },
  { name: 'Yellow', hex: '#F7D038' },
  { name: 'Olive', hex: '#6B7034' },
  { name: 'Green', hex: '#2E8B57' },
  { name: 'Bottle green', hex: '#0B4F3A' },
  { name: 'Teal', hex: '#17807E' },
  { name: 'Light blue', hex: '#9CC8E8' },
  { name: 'Blue', hex: '#2F62B5' },
  { name: 'Navy', hex: '#1F2A52' },
  { name: 'Purple', hex: '#6B3FA0' },
  { name: 'Lavender', hex: '#BFA8DC' },
  { name: 'Pink', hex: '#F2A0B9' },
  { name: 'Magenta', hex: '#C2186A' },
  { name: 'Gold', hex: '#C9A227' },
  { name: 'Silver', hex: '#C0C4CA' },
] as const;

export type GarmentColor = (typeof GARMENT_COLORS)[number];

// sRGB to CIELAB, D65 white point.
export function hexToLab(hex: string): { l: number; a: number; b: number } {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Not a hex colour: ${hex}`);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return { l: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}
