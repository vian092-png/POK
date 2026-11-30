import type { PokemonTypeKey } from '../types/pokemon.ts';

export interface TypeMeta {
  key: PokemonTypeKey;
  ko: string;
  searchKo: string;
  searchEn: string;
  hex: string;
  bgTint: string;
  borderTint: string;
  glowRgba: string;
}

export const POKEMON_TYPES: TypeMeta[] = [
  { key: 'Normal', ko: '노말', searchKo: '노말', searchEn: 'normal', hex: '#A8A77A', bgTint: 'rgba(168,167,122,0.14)', borderTint: 'rgba(168,167,122,0.34)', glowRgba: 'rgba(168,167,122,0.22)' },
  { key: 'Fire', ko: '불꽃', searchKo: '불꽃', searchEn: 'fire', hex: '#EE8130', bgTint: 'rgba(238,129,48,0.15)', borderTint: 'rgba(238,129,48,0.36)', glowRgba: 'rgba(238,129,48,0.24)' },
  { key: 'Water', ko: '물', searchKo: '물', searchEn: 'water', hex: '#6390F0', bgTint: 'rgba(99,144,240,0.15)', borderTint: 'rgba(99,144,240,0.36)', glowRgba: 'rgba(99,144,240,0.24)' },
  { key: 'Electric', ko: '전기', searchKo: '전기', searchEn: 'electric', hex: '#F7D02C', bgTint: 'rgba(247,208,44,0.14)', borderTint: 'rgba(247,208,44,0.34)', glowRgba: 'rgba(247,208,44,0.22)' },
  { key: 'Grass', ko: '풀', searchKo: '풀', searchEn: 'grass', hex: '#7AC74C', bgTint: 'rgba(122,199,76,0.15)', borderTint: 'rgba(122,199,76,0.34)', glowRgba: 'rgba(122,199,76,0.22)' },
  { key: 'Ice', ko: '얼음', searchKo: '얼음', searchEn: 'ice', hex: '#96D9D6', bgTint: 'rgba(150,217,214,0.15)', borderTint: 'rgba(150,217,214,0.34)', glowRgba: 'rgba(150,217,214,0.22)' },
  { key: 'Fighting', ko: '격투', searchKo: '격투', searchEn: 'fighting', hex: '#C22E28', bgTint: 'rgba(194,46,40,0.16)', borderTint: 'rgba(194,46,40,0.38)', glowRgba: 'rgba(194,46,40,0.24)' },
  { key: 'Poison', ko: '독', searchKo: '독', searchEn: 'poison', hex: '#A33EA1', bgTint: 'rgba(163,62,161,0.16)', borderTint: 'rgba(163,62,161,0.38)', glowRgba: 'rgba(163,62,161,0.24)' },
  { key: 'Ground', ko: '땅', searchKo: '땅', searchEn: 'ground', hex: '#E2BF65', bgTint: 'rgba(226,191,101,0.15)', borderTint: 'rgba(226,191,101,0.34)', glowRgba: 'rgba(226,191,101,0.22)' },
  { key: 'Flying', ko: '비행', searchKo: '비행', searchEn: 'flying', hex: '#A98FF3', bgTint: 'rgba(169,143,243,0.15)', borderTint: 'rgba(169,143,243,0.35)', glowRgba: 'rgba(169,143,243,0.24)' },
  { key: 'Psychic', ko: '에스퍼', searchKo: '에스퍼', searchEn: 'psychic', hex: '#F95587', bgTint: 'rgba(249,85,135,0.15)', borderTint: 'rgba(249,85,135,0.35)', glowRgba: 'rgba(249,85,135,0.24)' },
  { key: 'Bug', ko: '벌레', searchKo: '벌레', searchEn: 'bug', hex: '#A6B91A', bgTint: 'rgba(166,185,26,0.14)', borderTint: 'rgba(166,185,26,0.34)', glowRgba: 'rgba(166,185,26,0.22)' },
  { key: 'Rock', ko: '바위', searchKo: '바위', searchEn: 'rock', hex: '#B6A136', bgTint: 'rgba(182,161,54,0.15)', borderTint: 'rgba(182,161,54,0.34)', glowRgba: 'rgba(182,161,54,0.22)' },
  { key: 'Ghost', ko: '고스트', searchKo: '고스트', searchEn: 'ghost', hex: '#735797', bgTint: 'rgba(115,87,151,0.18)', borderTint: 'rgba(115,87,151,0.40)', glowRgba: 'rgba(115,87,151,0.28)' },
  { key: 'Dragon', ko: '드래곤', searchKo: '드래곤', searchEn: 'dragon', hex: '#6F35FC', bgTint: 'rgba(111,53,252,0.16)', borderTint: 'rgba(111,53,252,0.38)', glowRgba: 'rgba(111,53,252,0.26)' },
  { key: 'Dark', ko: '악', searchKo: '악', searchEn: 'dark', hex: '#705746', bgTint: 'rgba(140,115,96,0.16)', borderTint: 'rgba(140,115,96,0.36)', glowRgba: 'rgba(140,115,96,0.24)' },
  { key: 'Steel', ko: '강철', searchKo: '강철', searchEn: 'steel', hex: '#B7B7CE', bgTint: 'rgba(183,183,206,0.14)', borderTint: 'rgba(183,183,206,0.34)', glowRgba: 'rgba(183,183,206,0.22)' },
  { key: 'Fairy', ko: '페어리', searchKo: '페어리', searchEn: 'fairy', hex: '#D685AD', bgTint: 'rgba(214,133,173,0.15)', borderTint: 'rgba(214,133,173,0.36)', glowRgba: 'rgba(214,133,173,0.24)' },
];

export const TYPE_META_MAP: Record<PokemonTypeKey, TypeMeta> = Object.fromEntries(
  POKEMON_TYPES.map((t) => [t.key, t])
) as Record<PokemonTypeKey, TypeMeta>;

// Official Pokémon GO Type Effectiveness Multipliers:
// Super Effective = 1.6, Not Very Effective = 0.625, Main-series Immunity = 0.390625 (0.625^2)
const SE = 1.6;
const NVE = 0.625;
const IMM = 0.390625;

// [Attacker][Defender] -> multiplier
export const POGO_TYPE_CHART: Record<PokemonTypeKey, Partial<Record<PokemonTypeKey, number>>> = {
  Normal: { Rock: NVE, Ghost: IMM, Steel: NVE },
  Fire: { Fire: NVE, Water: NVE, Grass: SE, Ice: SE, Bug: SE, Rock: NVE, Dragon: NVE, Steel: SE },
  Water: { Fire: SE, Water: NVE, Grass: NVE, Ground: SE, Rock: SE, Dragon: NVE },
  Electric: { Water: SE, Electric: NVE, Grass: NVE, Ground: IMM, Flying: SE, Dragon: NVE },
  Grass: { Fire: NVE, Water: SE, Grass: NVE, Poison: NVE, Ground: SE, Flying: NVE, Bug: NVE, Rock: SE, Dragon: NVE, Steel: NVE },
  Ice: { Fire: NVE, Water: NVE, Grass: SE, Ice: NVE, Ground: SE, Flying: SE, Dragon: SE, Steel: NVE },
  Fighting: { Normal: SE, Ice: SE, Poison: NVE, Flying: NVE, Psychic: NVE, Bug: NVE, Rock: SE, Ghost: IMM, Dark: SE, Steel: SE, Fairy: NVE },
  Poison: { Grass: SE, Poison: NVE, Ground: NVE, Rock: NVE, Ghost: NVE, Steel: IMM, Fairy: SE },
  Ground: { Fire: SE, Electric: SE, Grass: NVE, Poison: SE, Flying: IMM, Bug: NVE, Rock: SE, Steel: SE },
  Flying: { Electric: NVE, Grass: SE, Fighting: SE, Bug: SE, Rock: NVE, Steel: NVE },
  Psychic: { Fighting: SE, Poison: SE, Psychic: NVE, Dark: IMM, Steel: NVE },
  Bug: { Fire: NVE, Grass: SE, Fighting: NVE, Poison: NVE, Flying: NVE, Psychic: SE, Ghost: NVE, Dark: SE, Steel: NVE, Fairy: NVE },
  Rock: { Fire: SE, Ice: SE, Fighting: NVE, Ground: NVE, Flying: SE, Bug: SE, Steel: NVE },
  Ghost: { Normal: IMM, Psychic: SE, Ghost: SE, Dark: NVE },
  Dragon: { Dragon: SE, Steel: NVE, Fairy: IMM },
  Dark: { Fighting: NVE, Psychic: SE, Ghost: SE, Dark: NVE, Fairy: NVE },
  Steel: { Fire: NVE, Water: NVE, Electric: NVE, Ice: SE, Rock: SE, Steel: NVE, Fairy: SE },
  Fairy: { Fire: NVE, Fighting: SE, Poison: NVE, Dragon: SE, Dark: SE, Steel: NVE },
};

export function getSingleTypeEffectiveness(attackType: PokemonTypeKey, defenseTypes: PokemonTypeKey[]): number {
  let mult = 1.0;
  const chart = POGO_TYPE_CHART[attackType];
  for (const defType of defenseTypes) {
    mult *= chart?.[defType] ?? 1.0;
  }
  return mult;
}

export interface DefenseMatchupBreakdown {
  doubleWeak: { type: PokemonTypeKey; multiplier: number }[]; // ~2.56x
  weak: { type: PokemonTypeKey; multiplier: number }[]; // ~1.6x
  neutral: { type: PokemonTypeKey; multiplier: number }[]; // 1.0x
  resist: { type: PokemonTypeKey; multiplier: number }[]; // ~0.625x
  doubleResist: { type: PokemonTypeKey; multiplier: number }[]; // ~0.391x
  tripleResist: { type: PokemonTypeKey; multiplier: number }[]; // ~0.244x
}

export function calculateDefenseMatchups(defenseTypes: PokemonTypeKey[]): DefenseMatchupBreakdown {
  const uniqueDefs = Array.from(new Set(defenseTypes)).slice(0, 2);
  const result: DefenseMatchupBreakdown = {
    doubleWeak: [],
    weak: [],
    neutral: [],
    resist: [],
    doubleResist: [],
    tripleResist: [],
  };

  if (uniqueDefs.length === 0) return result;

  for (const atk of POKEMON_TYPES) {
    const mult = getSingleTypeEffectiveness(atk.key, uniqueDefs);
    if (mult > 2.0) {
      result.doubleWeak.push({ type: atk.key, multiplier: Number(mult.toFixed(3)) });
    } else if (mult > 1.05) {
      result.weak.push({ type: atk.key, multiplier: Number(mult.toFixed(3)) });
    } else if (mult < 0.28) {
      result.tripleResist.push({ type: atk.key, multiplier: Number(mult.toFixed(3)) });
    } else if (mult < 0.48) {
      result.doubleResist.push({ type: atk.key, multiplier: Number(mult.toFixed(3)) });
    } else if (mult < 0.95) {
      result.resist.push({ type: atk.key, multiplier: Number(mult.toFixed(3)) });
    } else {
      result.neutral.push({ type: atk.key, multiplier: 1.0 });
    }
  }

  return result;
}

export function normalizeTypeKey(raw: string): PokemonTypeKey | null {
  const lower = raw.trim().toLowerCase();
  const match = POKEMON_TYPES.find((t) => t.key.toLowerCase() === lower || t.ko === raw.trim());
  return match ? match.key : null;
}

// Official Pokémon GO Level 40 & Level 50 CP Multipliers
export const CPM_40 = 0.79030001;
export const CPM_50 = 0.84029999;

export function calculateMaxCp(atk: number, def: number, sta: number, level: 40 | 50): number {
  const cpm = level === 50 ? CPM_50 : CPM_40;
  const cp = Math.floor(((atk + 15) * Math.sqrt(def + 15) * Math.sqrt(sta + 15) * cpm * cpm) / 10);
  return Math.max(10, cp);
}
