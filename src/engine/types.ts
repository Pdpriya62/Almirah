import type { Item } from '../db/repository.ts';

export type EngineItem = Pick<
  Item,
  | 'id' | 'name' | 'category' | 'colorName' | 'primaryL' | 'primaryA' | 'primaryB' | 'pattern' | 'formality'
  | 'warmth' | 'seasonMask' | 'isStatement' | 'metal' | 'unitId' | 'lastWornAt' | 'status' | 'deletedAt'
>;

export type RuleKey =
  | 'colour_harmony' | 'colour_count' | 'pattern_mixing' | 'statement_piece' | 'formality_match' | 'shoe_bag'
  | 'metal' | 'weather_fit' | 'indian_pairing' | 'freshness';

// The three rows of the rules_config table, parsed.
export type Rules = {
  weights: Record<RuleKey, number>;
  thresholds: {
    max_accent_colours: number;
    max_bold_prints: number;
    max_formality_spread: number;
    repeat_days: number;
    unworn_days: number;
  };
  templates: Record<string, { required: string[]; optional: string[] }>;
};

export type Context = {
  occasion: { formalityMin: number; formalityMax: number; prefersIndian: boolean };
  weather?: { tempC: number; rain: boolean };
  season?: number; // one bit of items.season_mask
  anchorId?: string; // must be in every outfit
  now: Date;
};

export type Picked = { slot: string; item: EngineItem };

export type Outfit = {
  template: string;
  picked: Picked[];
  missing: string[]; // required slots nothing in the wardrobe can fill
  score: number;
  reasons: { rule: RuleKey; text: string }[]; // strongest first
};
