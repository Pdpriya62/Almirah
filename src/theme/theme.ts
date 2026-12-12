// Design tokens from docs/frontend.md. Components read these; no hex values in components.
import { Platform, useColorScheme } from 'react-native';

const light = {
  surface: '#F3F4F7', // Chalk
  surfaceRaised: '#FFFFFF', // Muslin
  ink: '#1E2761', // Neel
  inkMuted: '#5B6178', // Slate
  action: '#F2B705', // Haldi
  onAction: '#1E2761', // Neel text on Haldi in both themes, never white
  positive: '#2E7D5B', // Neem
  negative: '#B8324A', // Madder
  line: '#D9DCE6', // Thread
};

const dark: typeof light = {
  surface: '#10153A',
  surfaceRaised: '#1A2050',
  ink: '#E8EAF6',
  inkMuted: '#A3A9C7',
  action: '#F2B705',
  onAction: '#1E2761',
  positive: '#52B788',
  negative: '#E5718A',
  line: '#2B3263',
};

// Fonts are embedded by the expo-font plugin in app.json (needs a dev build; Expo Go falls back to system font).
// iOS reads the family name from the font file; Android uses the fontFamily declared in app.json.
const heading = Platform.select({ ios: 'Bricolage Grotesque', default: 'BricolageGrotesque' });
const bodyFont = 'Mukta';

// Ratio 1.25, base 16. Never below 12. Headings weight 700; Mukta ships 400 and 700 only.
const type = {
  display: { fontFamily: heading, fontWeight: '700', fontSize: 39, lineHeight: 44 },
  h1: { fontFamily: heading, fontWeight: '700', fontSize: 31, lineHeight: 36 },
  h2: { fontFamily: heading, fontWeight: '700', fontSize: 25, lineHeight: 30 },
  h3: { fontFamily: heading, fontWeight: '700', fontSize: 20, lineHeight: 26 },
  body: { fontFamily: bodyFont, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: bodyFont, fontSize: 14, lineHeight: 20 },
  micro: { fontFamily: bodyFont, fontSize: 12, lineHeight: 16 },
} as const;

const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48, screen: 20 } as const;

// Shape carries meaning: different radius per role.
const radius = { swatch: 4, input: 12, chip: 12, hero: 20, sheet: 28, pill: 999 } as const;

const touchTarget = 48;

export type Colors = typeof light;
export type Theme = {
  colors: Colors;
  type: typeof type;
  space: typeof space;
  radius: typeof radius;
  touchTarget: number;
  dark: boolean;
};

export const lightTheme: Theme = { colors: light, type, space, radius, touchTarget, dark: false };
export const darkTheme: Theme = { colors: dark, type, space, radius, touchTarget, dark: true };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}
