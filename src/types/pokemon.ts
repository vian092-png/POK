export type PokemonTypeKey =
  | 'Normal'
  | 'Fire'
  | 'Water'
  | 'Electric'
  | 'Grass'
  | 'Ice'
  | 'Fighting'
  | 'Poison'
  | 'Ground'
  | 'Flying'
  | 'Psychic'
  | 'Bug'
  | 'Rock'
  | 'Ghost'
  | 'Dragon'
  | 'Dark'
  | 'Steel'
  | 'Fairy';

export type RarityTier = 'Standard' | 'Legendary' | 'Mythic' | 'Ultra beast';

export type GuideGrade = 'S' | 'A' | 'B' | 'C' | 'D' | '미평가';

export interface PokemonSummary {
  id: number;
  nameEn: string;
  nameKo: string;
  generation: number;
  regionKo: string;
  types: PokemonTypeKey[];
  baseAttack: number | null;
  baseDefense: number | null;
  baseStamina: number | null;
  maxCp40: number | null;
  maxCp50: number | null;
  rarity: RarityTier;
  isReleased: boolean;
  hasMega: boolean;
  hasShadow: boolean;
  hasDynamax: boolean;
  hasGigantamax: boolean;
  hasRegional: boolean;
  raidScore: number; // Computed PvE capability score for sorting (0 if unverified/unreleased)
  evolutionFamilyNames: string[];
  imageUrl: string;
}

export interface MovePerformance {
  nameEn: string;
  nameKo: string;
  type: PokemonTypeKey;
  category: 'fast' | 'charged';
  isLegacy: boolean;
  stab: boolean;
  pve: {
    power: number;
    energyDelta: number;
    durationMs: number;
    dps: number;
  } | null;
  pvp: {
    power: number;
    energyDelta: number;
    turns: number;
    dpt: number;
    ept: number;
  } | null;
}

export interface MovePairRecommendation {
  fastMove: string;
  fastMoveKo: string;
  fastType: PokemonTypeKey;
  fastLegacy: boolean;
  chargedMove: string;
  chargedMoveKo: string;
  chargedType: PokemonTypeKey;
  chargedLegacy: boolean;
  dps: number;
  tdo: number;
  er: number;
}

export interface PvpMoveRecommendation {
  fastMove: string;
  fastMoveKo: string;
  fastType: PokemonTypeKey;
  fastLegacy: boolean;
  chargedMove1: string;
  chargedMove1Ko: string;
  chargedType1: PokemonTypeKey;
  charged1Legacy: boolean;
  chargedMove2?: string;
  chargedMove2Ko?: string;
  chargedType2?: PokemonTypeKey;
  charged2Legacy?: boolean;
  note: string;
}

export interface PokemonFormVariant {
  key: string;
  labelKo: string;
  formType: 'normal' | 'shadow' | 'mega' | 'regional' | 'dynamax' | 'gigantamax' | 'special';
  types: PokemonTypeKey[];
  baseAttack: number | null;
  baseDefense: number | null;
  baseStamina: number | null;
  maxCp40: number | null;
  maxCp50: number | null;
  megaEnergyFirst?: number;
  megaEnergyRepeat?: number;
  usableInRaids: boolean;
  usableInMaxBattles: boolean;
  usableInPvp: boolean;
  availabilityNote: string;
  imageUrl: string;
  fastMoves: MovePerformance[];
  chargedMoves: MovePerformance[];
  bestRaidPairs: MovePairRecommendation[];
  bestPvpCombo: PvpMoveRecommendation | null;
}

export interface EvolutionBranch {
  fromId: number;
  fromNameKo: string;
  fromNameEn: string;
  fromImageUrl: string;
  toId: number;
  toNameKo: string;
  toNameEn: string;
  toImageUrl: string;
  candyRequired: number | null;
  itemRequired: string | null;
  lureRequired: string | null;
  buddyDistanceKm: number | null;
  tradeEvolveDiscount: boolean;
  specialCondition: string | null;
}

export interface MegaEvolutionInfo {
  megaNameEn: string;
  megaNameKo: string;
  types: PokemonTypeKey[];
  firstEnergy: number;
  repeatEnergy: number;
  baseAttack: number;
  baseDefense: number;
  baseStamina: number;
  maxCp40: number;
  maxCp50: number;
  imageUrl: string;
}

export interface InvestmentEvaluation {
  overallGrade: GuideGrade;
  raidGrade: GuideGrade;
  greatLeagueGrade: GuideGrade;
  hyperLeagueGrade: GuideGrade;
  masterLeagueGrade: GuideGrade;
  megaGrade: GuideGrade;
  maxBattleGrade: GuideGrade;
  rarityLabel: string;
  efficiencyNote: string;
  reasons: string[];
  dataVerified: boolean;
}

export interface TradeEvaluation {
  raidValue: string;
  pvpValue: string;
  luckyPriority: GuideGrade;
  rarityNote: string;
  tradeEvolutionBenefit: boolean;
  isSpecialTrade: boolean;
  canTrade: boolean;
  restrictionReason: string | null;
  recommendation: string;
}

export interface PokemonDetail {
  summary: PokemonSummary;
  descriptionKo: string | null;
  forms: PokemonFormVariant[];
  evolutions: EvolutionBranch[];
  megaEvolutions: MegaEvolutionInfo[];
  investment: InvestmentEvaluation;
  trade: TradeEvaluation;
  dataSource: string;
  lastUpdated: string;
  isLive: boolean;
}

export interface PokedexMeta {
  source: string;
  lastUpdated: string;
  isLive: boolean;
  totalCount: number;
  releasedCount: number;
}

export interface RaidBossEntry {
  id: number;
  nameEn: string;
  nameKo: string;
  form: string;
  tier: string;
  tierLabelKo: string;
  types: PokemonTypeKey[];
  boostedWeather: string[];
  minUnboostedCp: number | null;
  maxUnboostedCp: number | null;
  minBoostedCp: number | null;
  maxBoostedCp: number | null;
  possibleShiny: boolean;
  isCurrent: boolean;
  imageUrl: string;
}

export interface RaidCounterItem {
  id: number;
  nameEn: string;
  nameKo: string;
  variant: 'normal' | 'mega' | 'shadow';
  variantLabelKo: string;
  types: PokemonTypeKey[];
  fastMoveEn: string;
  fastMoveKo: string;
  fastType: PokemonTypeKey;
  fastLegacy: boolean;
  chargedMoveEn: string;
  chargedMoveKo: string;
  chargedType: PokemonTypeKey;
  chargedLegacy: boolean;
  dps: number;
  tdo: number;
  score: number;
  effectivenessMultiplier: number;
  performanceNote: string;
  imageUrl: string;
}

export interface RaidCountersResponse {
  boss: {
    id: number;
    nameEn: string;
    nameKo: string;
    types: PokemonTypeKey[];
    baseAttack: number | null;
    baseDefense: number | null;
    baseStamina: number | null;
    imageUrl: string;
  };
  weaknesses: {
    doubleWeak: PokemonTypeKey[];
    weak: PokemonTypeKey[];
  };
  recommendedAttackTypes: PokemonTypeKey[];
  counters: RaidCounterItem[];
  dataSource: string;
  lastUpdated: string;
}

export interface RaidPartyMemberInput {
  pokemonId: number;
  nameKo?: string;
  cp?: number;
  level?: number;
  fastMove?: string;
  chargedMove?: string;
  variant?: 'normal' | 'mega' | 'shadow';
}

export interface RaidAnalysisRequest {
  bossId: number;
  tier: string;
  trainers: number;
  weatherBoost: boolean;
  friendshipLevel: 'none' | 'good' | 'great' | 'ultra' | 'best';
  megaBonus: boolean;
  party: RaidPartyMemberInput[];
}

export interface RaidAnalysisResponse {
  analyzable: boolean;
  reasonIfUnavailable?: string;
  bossNameKo: string;
  tierLabelKo: string;
  raidTimerSec: number;
  estimatedTimeSec: number | null;
  estimatedClearProbability: string;
  clearVerdict: '여유 클리어 예상' | '클리어 가능권 (조건부)' | '아슬아슬함 · 전력 보강 권장' | '클리어 어려움 · 인원/전력 보강 필요' | '분석 불가';
  needsReinforcement: boolean;
  totalEstimatedDps: number | null;
  requiredDps: number | null;
  recommendedParty: RaidCounterItem[];
  assumptionsNote: string;
}

export interface CollectionEntry {
  uid: string;
  pokemonId: number;
  nameKo: string;
  nameEn: string;
  types: PokemonTypeKey[];
  imageUrl: string;
  cp: number;
  ivAtk: number;
  ivDef: number;
  ivSta: number;
  ivPercent: number;
  level: number;
  fastMove: string;
  chargedMove: string;
  specialForm: '일반' | '그림자' | '반짝반짝' | '정화' | '메가' | '다이맥스' | '거다이맥스';
  categories: ('즐겨찾기' | '육성예정' | '교환예정' | '레이드용' | 'PvP용')[];
  memo: string;
  createdAt: string;
}
