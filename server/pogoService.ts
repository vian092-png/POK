import type {
  PokemonSummary,
  PokemonDetail,
  PokemonTypeKey,
  RarityTier,
  PokemonFormVariant,
  MovePerformance,
  MovePairRecommendation,
  PvpMoveRecommendation,
  EvolutionBranch,
  MegaEvolutionInfo,
  InvestmentEvaluation,
  TradeEvaluation,
  GuideGrade,
  PokedexMeta,
  RaidBossEntry,
  RaidCounterItem,
  RaidCountersResponse,
  RaidAnalysisRequest,
  RaidAnalysisResponse,
} from '../src/types/pokemon.ts';
import {
  CPM_40,
  calculateMaxCp,
  getSingleTypeEffectiveness,
  calculateDefenseMatchups,
  normalizeTypeKey,
} from '../src/lib/pogoTypes.ts';
import {
  DYNAMAX_POKEMON_IDS,
  GIGANTAMAX_POKEMON_IDS,
  GENERATION_REGIONS_KO,
  TIER_KO,
  translateMoveToKo,
} from '../src/lib/pogoTranslations.ts';

interface RawPogoStat {
  pokemon_id: number;
  pokemon_name: string;
  form?: string;
  base_attack: number;
  base_defense: number;
  base_stamina: number;
}

interface RawPogoType {
  pokemon_id: number;
  pokemon_name: string;
  form?: string;
  type: string[];
}

interface RawPogoMoveset {
  pokemon_id: number;
  pokemon_name: string;
  form?: string;
  fast_moves: string[];
  charged_moves: string[];
  elite_fast_moves?: string[];
  elite_charged_moves?: string[];
}

interface RawPogoFastMove {
  move_id: number;
  name: string;
  type: string;
  power: number;
  energy_delta: number;
  duration: number;
}

interface RawPogoChargedMove {
  move_id: number;
  name: string;
  type: string;
  power: number;
  energy_delta: number;
  duration: number;
}

interface RawPvpMove {
  move_id: number;
  name: string;
  type: string;
  power: number;
  energy_delta: number;
  turn_duration: number;
}

interface RawMegaPokemon {
  pokemon_id: number;
  pokemon_name: string;
  mega_name: string;
  form?: string;
  first_time_mega_energy_required: number;
  mega_energy_required: number;
  stats: {
    base_attack: number;
    base_defense: number;
    base_stamina: number;
  };
  type: string[];
}

interface RawEvolutionTarget {
  pokemon_id: number;
  pokemon_name: string;
  form?: string;
  candy_required?: number;
  item_required?: string;
  lure_required?: string;
  buddy_distance_required?: number;
  no_candy_cost_if_traded?: boolean;
  must_be_buddy_to_evolve?: boolean;
  only_evolves_in_daytime?: boolean;
  only_evolves_in_nighttime?: boolean;
  gender_required?: string;
  upside_down?: boolean;
}

interface RawEvolutionEntry {
  pokemon_id: number;
  pokemon_name: string;
  form?: string;
  evolutions: RawEvolutionTarget[];
}

interface RawRaidBoss {
  id: number;
  name: string;
  form?: string;
  tier: string | number;
  type: string[];
  boosted_weather?: string[];
  min_unboosted_cp?: number;
  max_unboosted_cp?: number;
  min_boosted_cp?: number;
  max_boosted_cp?: number;
  possible_shiny?: boolean;
}

interface SpeciesMeta {
  id: number;
  nameEn: string;
  nameKo: string;
  generation: number;
  evolutionChainId: number | null;
  pokeApiTypes: PokemonTypeKey[];
}

interface CachedDataset {
  loadedAt: number;
  isLive: boolean;
  lastUpdated: string;
  source: string;
  speciesMap: Map<number, SpeciesMeta>;
  evolutionFamilyMap: Map<number, string[]>;
  statsByPidForm: Map<string, RawPogoStat>;
  statsByPidAll: Map<number, RawPogoStat[]>;
  typesByPidForm: Map<string, PokemonTypeKey[]>;
  movesByPidForm: Map<string, RawPogoMoveset>;
  fastMoveMap: Map<string, RawPogoFastMove>;
  chargedMoveMap: Map<string, RawPogoChargedMove>;
  pvpFastMoveMap: Map<string, RawPvpMove>;
  pvpChargedMoveMap: Map<string, RawPvpMove>;
  megaByPid: Map<number, RawMegaPokemon[]>;
  evolutionsByPid: Map<number, RawEvolutionEntry[]>;
  shadowIds: Set<number>;
  releasedIds: Set<number>;
  rarityByPid: Map<number, RarityTier>;
  raidBosses: RaidBossEntry[];
  summaries: PokemonSummary[];
  summaryById: Map<number, PokemonSummary>;
  descriptionCache: Map<number, string>;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
let datasetCache: CachedDataset | null = null;
let loadingPromise: Promise<CachedDataset> | null = null;

function getArtworkUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

function normalizeFormKey(form?: string): string {
  if (!form || form === 'Normal') return 'Normal';
  return form;
}

function makePidFormKey(id: number, form?: string): string {
  return `${id}:${normalizeFormKey(form)}`;
}

async function fetchJsonWithTimeout<T>(url: string, options?: RequestInit, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function computeWeaveDps(
  baseAttack: number,
  attackerTypes: PokemonTypeKey[],
  fast: RawPogoFastMove,
  charged: RawPogoChargedMove,
  targetDefense = 185,
  targetTypes: PokemonTypeKey[] = [],
  isShadow = false
): { dps: number; tdo: number; er: number; effectiveness: number } {
  const atkStat = (baseAttack + 15) * CPM_40 * (isShadow ? 1.2 : 1.0);
  const fastStab = attackerTypes.includes(fast.type as PokemonTypeKey) ? 1.2 : 1.0;
  const chargedStab = attackerTypes.includes(charged.type as PokemonTypeKey) ? 1.2 : 1.0;

  const fastEff =
    targetTypes.length > 0 ? getSingleTypeEffectiveness(fast.type as PokemonTypeKey, targetTypes) : 1.0;
  const chargedEff =
    targetTypes.length > 0 ? getSingleTypeEffectiveness(charged.type as PokemonTypeKey, targetTypes) : 1.0;

  const bossDef = targetDefense * CPM_40;

  const fastDmg = Math.floor(0.5 * fast.power * (atkStat / bossDef) * fastStab * fastEff) + 1;
  const chargedDmg = Math.floor(0.5 * charged.power * (atkStat / bossDef) * chargedStab * chargedEff) + 1;

  const energyNeeded = Math.max(1, Math.abs(charged.energy_delta || -100));
  const energyGain = Math.max(1, fast.energy_delta || 6);
  const fastMovesPerCycle = Math.ceil(energyNeeded / energyGain);

  const fastDurSec = Math.max(0.2, (fast.duration || 500) / 1000);
  const chargedDurSec = Math.max(0.5, (charged.duration || 2000) / 1000);

  const cycleTimeSec = fastMovesPerCycle * fastDurSec + chargedDurSec + 0.35;
  const cycleDamage = fastMovesPerCycle * fastDmg + chargedDmg;

  const dps = Number((cycleDamage / cycleTimeSec).toFixed(2));
  const combinedEff = Number(((fastEff * 0.28 + chargedEff * 0.72)).toFixed(3));
  return { dps, tdo: 0, er: 0, effectiveness: combinedEff };
}

function buildMovePairs(
  baseAttack: number,
  baseDefense: number,
  baseStamina: number,
  types: PokemonTypeKey[],
  moveset: RawPogoMoveset | undefined,
  fastMoveMap: Map<string, RawPogoFastMove>,
  chargedMoveMap: Map<string, RawPogoChargedMove>,
  isShadow = false,
  targetDefense = 185,
  targetTypes: PokemonTypeKey[] = []
): MovePairRecommendation[] {
  if (!moveset) return [];

  const fastCandidates = [
    ...(moveset.fast_moves || []).map((name) => ({ name, legacy: false })),
    ...(moveset.elite_fast_moves || []).map((name) => ({ name, legacy: true })),
  ];
  const chargedCandidates = [
    ...(moveset.charged_moves || []).map((name) => ({ name, legacy: false })),
    ...(moveset.elite_charged_moves || []).map((name) => ({ name, legacy: true })),
  ];

  const pairs: MovePairRecommendation[] = [];
  const defStat = ((baseDefense + 15) * CPM_40) / (isShadow ? 1.2 : 1.0);
  const staStat = (baseStamina + 15) * CPM_40;
  const survivalFactor = (defStat * staStat) / 880; // calibrated boss incoming DPS ~22-25

  for (const f of fastCandidates) {
    const fm = fastMoveMap.get(f.name);
    if (!fm) continue;
    for (const c of chargedCandidates) {
      if (c.name === 'Frustration' || c.name === 'Return') continue;
      const cm = chargedMoveMap.get(c.name);
      if (!cm) continue;

      const { dps } = computeWeaveDps(
        baseAttack,
        types,
        fm,
        cm,
        targetDefense,
        targetTypes,
        isShadow
      );
      const tdo = Number((dps * survivalFactor).toFixed(1));
      const er = Number((Math.pow(Math.pow(dps, 3) * Math.max(1, tdo), 0.25)).toFixed(2));

      pairs.push({
        fastMove: fm.name,
        fastMoveKo: translateMoveToKo(fm.name),
        fastType: (normalizeTypeKey(fm.type) || 'Normal') as PokemonTypeKey,
        fastLegacy: f.legacy,
        chargedMove: cm.name,
        chargedMoveKo: translateMoveToKo(cm.name),
        chargedType: (normalizeTypeKey(cm.type) || 'Normal') as PokemonTypeKey,
        chargedLegacy: c.legacy,
        dps,
        tdo,
        er,
      });
    }
  }

  pairs.sort((a, b) => b.dps - a.dps);
  return pairs;
}

async function fetchPokeApiSpecies(): Promise<Map<number, SpeciesMeta>> {
  const query = `{
    pokemonspecies(order_by: {id: asc}) {
      id
      name
      generation_id
      evolution_chain_id
      pokemonspeciesnames(where: {language_id: {_in: [3, 9]}}) {
        name
        language_id
      }
      pokemons(where: {is_default: {_eq: true}}) {
        pokemontypes {
          type {
            name
          }
        }
      }
    }
  }`;

  const data = await fetchJsonWithTimeout<{
    data: {
      pokemonspecies: Array<{
        id: number;
        name: string;
        generation_id: number;
        evolution_chain_id: number | null;
        pokemonspeciesnames: Array<{ name: string; language_id: number }>;
        pokemons: Array<{
          pokemontypes: Array<{ type: { name: string } }>;
        }>;
      }>;
    };
  }>(
    'https://graphql.pokeapi.co/v1beta2',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    },
    20000
  );

  const map = new Map<number, SpeciesMeta>();
  for (const sp of data.data.pokemonspecies) {
    const ko = sp.pokemonspeciesnames.find((n) => n.language_id === 3)?.name;
    const en = sp.pokemonspeciesnames.find((n) => n.language_id === 9)?.name || sp.name;
    const rawTypes = sp.pokemons?.[0]?.pokemontypes || [];
    const pokeApiTypes = rawTypes
      .map((t) => normalizeTypeKey(t.type.name))
      .filter((t): t is PokemonTypeKey => Boolean(t));

    map.set(sp.id, {
      id: sp.id,
      nameEn: en,
      nameKo: ko || en,
      generation: sp.generation_id || 1,
      evolutionChainId: sp.evolution_chain_id,
      pokeApiTypes,
    });
  }
  return map;
}

async function loadDataset(force = false): Promise<CachedDataset> {
  if (!force && datasetCache && Date.now() - datasetCache.loadedAt < CACHE_TTL_MS) {
    return datasetCache;
  }
  if (!force && loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    try {
      const [
        speciesMap,
        rawStats,
        rawTypes,
        rawMovesets,
        rawFastMoves,
        rawChargedMoves,
        rawPvpFastMoves,
        rawPvpChargedMoves,
        rawMegas,
        rawEvolutions,
        rawShadow,
        rawReleased,
        rawRarity,
        rawRaids,
      ] = await Promise.all([
        fetchPokeApiSpecies(),
        fetchJsonWithTimeout<RawPogoStat[]>('https://pogoapi.net/api/v1/pokemon_stats.json'),
        fetchJsonWithTimeout<RawPogoType[]>('https://pogoapi.net/api/v1/pokemon_types.json'),
        fetchJsonWithTimeout<RawPogoMoveset[]>('https://pogoapi.net/api/v1/current_pokemon_moves.json'),
        fetchJsonWithTimeout<RawPogoFastMove[]>('https://pogoapi.net/api/v1/fast_moves.json'),
        fetchJsonWithTimeout<RawPogoChargedMove[]>('https://pogoapi.net/api/v1/charged_moves.json'),
        fetchJsonWithTimeout<RawPvpMove[]>('https://pogoapi.net/api/v1/pvp_fast_moves.json'),
        fetchJsonWithTimeout<RawPvpMove[]>('https://pogoapi.net/api/v1/pvp_charged_moves.json'),
        fetchJsonWithTimeout<RawMegaPokemon[]>('https://pogoapi.net/api/v1/mega_pokemon.json'),
        fetchJsonWithTimeout<RawEvolutionEntry[]>('https://pogoapi.net/api/v1/pokemon_evolutions.json'),
        fetchJsonWithTimeout<Record<string, unknown>>('https://pogoapi.net/api/v1/shadow_pokemon.json'),
        fetchJsonWithTimeout<Record<string, unknown>>('https://pogoapi.net/api/v1/released_pokemon.json'),
        fetchJsonWithTimeout<Record<string, Array<{ id: number }>>>('https://pogoapi.net/api/v1/pokemon_rarity.json'),
        fetchJsonWithTimeout<{ current?: Record<string, RawRaidBoss[]>; previous?: Record<string, RawRaidBoss[]> }>(
          'https://pogoapi.net/api/v1/raid_bosses.json'
        ),
      ]);

      const statsByPidForm = new Map<string, RawPogoStat>();
      const statsByPidAll = new Map<number, RawPogoStat[]>();
      for (const s of rawStats) {
        const key = makePidFormKey(s.pokemon_id, s.form);
        statsByPidForm.set(key, s);
        const list = statsByPidAll.get(s.pokemon_id) || [];
        list.push(s);
        statsByPidAll.set(s.pokemon_id, list);
      }

      const typesByPidForm = new Map<string, PokemonTypeKey[]>();
      for (const t of rawTypes) {
        const key = makePidFormKey(t.pokemon_id, t.form);
        const parsed = (t.type || [])
          .map((x) => normalizeTypeKey(x))
          .filter((x): x is PokemonTypeKey => Boolean(x));
        typesByPidForm.set(key, parsed);
      }

      const movesByPidForm = new Map<string, RawPogoMoveset>();
      for (const m of rawMovesets) {
        movesByPidForm.set(makePidFormKey(m.pokemon_id, m.form), m);
      }

      const fastMoveMap = new Map<string, RawPogoFastMove>(rawFastMoves.map((m) => [m.name, m]));
      const chargedMoveMap = new Map<string, RawPogoChargedMove>(rawChargedMoves.map((m) => [m.name, m]));
      const pvpFastMoveMap = new Map<string, RawPvpMove>(rawPvpFastMoves.map((m) => [m.name, m]));
      const pvpChargedMoveMap = new Map<string, RawPvpMove>(rawPvpChargedMoves.map((m) => [m.name, m]));

      const megaByPid = new Map<number, RawMegaPokemon[]>();
      for (const mega of rawMegas) {
        const arr = megaByPid.get(mega.pokemon_id) || [];
        arr.push(mega);
        megaByPid.set(mega.pokemon_id, arr);
      }

      const evolutionsByPid = new Map<number, RawEvolutionEntry[]>();
      for (const evo of rawEvolutions) {
        const arr = evolutionsByPid.get(evo.pokemon_id) || [];
        arr.push(evo);
        evolutionsByPid.set(evo.pokemon_id, arr);
      }

      const shadowIds = new Set<number>(Object.keys(rawShadow).map((k) => Number(k)));
      const releasedIds = new Set<number>(Object.keys(rawReleased).map((k) => Number(k)));

      const rarityByPid = new Map<number, RarityTier>();
      for (const [tierKey, list] of Object.entries(rawRarity)) {
        const tier = (tierKey === 'Legendary' || tierKey === 'Mythic' || tierKey === 'Ultra beast'
          ? tierKey
          : 'Standard') as RarityTier;
        for (const item of (list as Array<{ id?: number; pokemon_id?: number }>) || []) {
          const pid = item.pokemon_id ?? item.id;
          if (pid) rarityByPid.set(pid, tier);
        }
      }

      // Build evolution family search index using PokéAPI evolution_chain_id
      const chainGroups = new Map<number, string[]>();
      for (const sp of speciesMap.values()) {
        if (sp.evolutionChainId) {
          const names = chainGroups.get(sp.evolutionChainId) || [];
          names.push(sp.nameKo, sp.nameEn);
          chainGroups.set(sp.evolutionChainId, names);
        }
      }
      const evolutionFamilyMap = new Map<number, string[]>();
      for (const sp of speciesMap.values()) {
        if (sp.evolutionChainId && chainGroups.has(sp.evolutionChainId)) {
          evolutionFamilyMap.set(sp.id, chainGroups.get(sp.evolutionChainId)!);
        } else {
          evolutionFamilyMap.set(sp.id, [sp.nameKo, sp.nameEn]);
        }
      }

      const pickDefaultStat = (id: number): RawPogoStat | undefined => {
        const normal = statsByPidForm.get(makePidFormKey(id, 'Normal'));
        if (normal) return normal;
        const all = statsByPidAll.get(id);
        if (!all || all.length === 0) return undefined;
        return all.find((x) => !x.form?.includes('Shadow')) || all[0];
      };

      const summaries: PokemonSummary[] = [];
      const summaryById = new Map<number, PokemonSummary>();

      for (const sp of speciesMap.values()) {
        const stat = pickDefaultStat(sp.id);
        const formKey = stat ? normalizeFormKey(stat.form) : 'Normal';
        const pogoTypes = typesByPidForm.get(makePidFormKey(sp.id, formKey)) || sp.pokeApiTypes;
        const moveset = movesByPidForm.get(makePidFormKey(sp.id, formKey));

        const baseAttack = stat?.base_attack ?? null;
        const baseDefense = stat?.base_defense ?? null;
        const baseStamina = stat?.base_stamina ?? null;

        const maxCp40 =
          baseAttack !== null && baseDefense !== null && baseStamina !== null
            ? calculateMaxCp(baseAttack, baseDefense, baseStamina, 40)
            : null;
        const maxCp50 =
          baseAttack !== null && baseDefense !== null && baseStamina !== null
            ? calculateMaxCp(baseAttack, baseDefense, baseStamina, 50)
            : null;

        const isReleased = releasedIds.has(sp.id);
        let raidScore = 0;
        if (isReleased && baseAttack !== null && baseDefense !== null && baseStamina !== null && moveset) {
          const pairs = buildMovePairs(
            baseAttack,
            baseDefense,
            baseStamina,
            pogoTypes,
            moveset,
            fastMoveMap,
            chargedMoveMap,
            false
          );
          if (pairs.length > 0) {
            raidScore = pairs[0].er;
          }
        }

        const allForms = statsByPidAll.get(sp.id) || [];
        const hasRegional = allForms.some((f) =>
          /Alola|Galarian|Hisuian|Paldea/i.test(f.form || '')
        );

        const summary: PokemonSummary = {
          id: sp.id,
          nameEn: sp.nameEn,
          nameKo: sp.nameKo,
          generation: sp.generation,
          regionKo: GENERATION_REGIONS_KO[sp.generation] || `${sp.generation}세대`,
          types: pogoTypes,
          baseAttack,
          baseDefense,
          baseStamina,
          maxCp40,
          maxCp50,
          rarity: rarityByPid.get(sp.id) || 'Standard',
          isReleased,
          hasMega: megaByPid.has(sp.id),
          hasShadow: shadowIds.has(sp.id),
          hasDynamax: DYNAMAX_POKEMON_IDS.has(sp.id),
          hasGigantamax: GIGANTAMAX_POKEMON_IDS.has(sp.id),
          hasRegional,
          raidScore,
          evolutionFamilyNames: evolutionFamilyMap.get(sp.id) || [sp.nameKo, sp.nameEn],
          imageUrl: getArtworkUrl(sp.id),
        };

        summaries.push(summary);
        summaryById.set(sp.id, summary);
      }

      // Build Raid Boss list (current first, then notable previous T5/Mega)
      const raidBosses: RaidBossEntry[] = [];
      const seenBossKey = new Set<string>();
      const pushRaidBucket = (bucket: Record<string, RawRaidBoss[]> | undefined, isCurrent: boolean) => {
        if (!bucket) return;
        for (const [tierKey, list] of Object.entries(bucket)) {
          for (const b of list || []) {
            const key = `${b.id}:${b.form || 'Normal'}:${tierKey}:${isCurrent}`;
            if (seenBossKey.has(key)) continue;
            seenBossKey.add(key);
            const sp = speciesMap.get(b.id);
            const types = (b.type || [])
              .map((t) => normalizeTypeKey(t))
              .filter((t): t is PokemonTypeKey => Boolean(t));
            raidBosses.push({
              id: b.id,
              nameEn: b.name,
              nameKo: sp?.nameKo || b.name,
              form: b.form || 'Normal',
              tier: String(b.tier || tierKey),
              tierLabelKo: TIER_KO[String(b.tier || tierKey)] || `${b.tier || tierKey}성 레이드`,
              types: types.length > 0 ? types : sp?.pokeApiTypes || ['Normal'],
              boostedWeather: b.boosted_weather || [],
              minUnboostedCp: b.min_unboosted_cp ?? null,
              maxUnboostedCp: b.max_unboosted_cp ?? null,
              minBoostedCp: b.min_boosted_cp ?? null,
              maxBoostedCp: b.max_boosted_cp ?? null,
              possibleShiny: Boolean(b.possible_shiny),
              isCurrent,
              imageUrl: getArtworkUrl(b.id),
            });
          }
        }
      };

      pushRaidBucket(rawRaids.current, true);
      pushRaidBucket(rawRaids.previous, false);

      datasetCache = {
        loadedAt: Date.now(),
        isLive: true,
        lastUpdated: new Date().toISOString(),
        source: 'PoGOAPI.net & PokéAPI (v2/GraphQL)',
        speciesMap,
        evolutionFamilyMap,
        statsByPidForm,
        statsByPidAll,
        typesByPidForm,
        movesByPidForm,
        fastMoveMap,
        chargedMoveMap,
        pvpFastMoveMap,
        pvpChargedMoveMap,
        megaByPid,
        evolutionsByPid,
        shadowIds,
        releasedIds,
        rarityByPid,
        raidBosses,
        summaries,
        summaryById,
        descriptionCache: new Map<number, string>(),
      };

      return datasetCache;
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

export async function getPokedexSummary(): Promise<{ meta: PokedexMeta; pokemon: PokemonSummary[] }> {
  const ds = await loadDataset();
  return {
    meta: {
      source: ds.source,
      lastUpdated: ds.lastUpdated,
      isLive: ds.isLive,
      totalCount: ds.summaries.length,
      releasedCount: ds.summaries.filter((p) => p.isReleased).length,
    },
    pokemon: ds.summaries,
  };
}

export async function refreshPokedexCache(): Promise<PokedexMeta> {
  const ds = await loadDataset(true);
  return {
    source: ds.source,
    lastUpdated: ds.lastUpdated,
    isLive: ds.isLive,
    totalCount: ds.summaries.length,
    releasedCount: ds.summaries.filter((p) => p.isReleased).length,
  };
}

async function fetchSpeciesDescriptionKo(ds: CachedDataset, id: number): Promise<string | null> {
  if (ds.descriptionCache.has(id)) {
    return ds.descriptionCache.get(id)!;
  }
  try {
    const data = await fetchJsonWithTimeout<{
      flavor_text_entries: Array<{
        flavor_text: string;
        language: { name: string };
      }>;
    }>(`https://pokeapi.co/api/v2/pokemon-species/${id}`, undefined, 6000);
    const koEntry = data.flavor_text_entries.find((e) => e.language.name === 'ko');
    const enEntry = data.flavor_text_entries.find((e) => e.language.name === 'en');
    const raw = (koEntry || enEntry)?.flavor_text?.replace(/[\f\n\r]+/g, ' ').trim() || null;
    if (raw) {
      ds.descriptionCache.set(id, raw);
    }
    return raw;
  } catch {
    return null;
  }
}

function buildPvpRecommendation(
  types: PokemonTypeKey[],
  moveset: RawPogoMoveset | undefined,
  pvpFastMap: Map<string, RawPvpMove>,
  pvpChargedMap: Map<string, RawPvpMove>
): PvpMoveRecommendation | null {
  if (!moveset) return null;

  const fastList = [
    ...(moveset.fast_moves || []).map((name) => ({ name, legacy: false })),
    ...(moveset.elite_fast_moves || []).map((name) => ({ name, legacy: true })),
  ]
    .map((item) => {
      const m = pvpFastMap.get(item.name);
      if (!m) return null;
      const turns = Math.max(1, m.turn_duration || 1);
      const stab = types.includes((normalizeTypeKey(m.type) || 'Normal') as PokemonTypeKey) ? 1.2 : 1.0;
      const dpt = (m.power * stab) / turns;
      const ept = m.energy_delta / turns;
      return { ...item, move: m, score: dpt * 1.1 + ept * 1.6 };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.score - a.score);

  const chargedList = [
    ...(moveset.charged_moves || []).map((name) => ({ name, legacy: false })),
    ...(moveset.elite_charged_moves || []).map((name) => ({ name, legacy: true })),
  ]
    .filter((item) => item.name !== 'Frustration' && item.name !== 'Return')
    .map((item) => {
      const m = pvpChargedMap.get(item.name);
      if (!m) return null;
      const energy = Math.max(35, Math.abs(m.energy_delta || -50));
      const stab = types.includes((normalizeTypeKey(m.type) || 'Normal') as PokemonTypeKey) ? 1.2 : 1.0;
      const dpe = (m.power * stab) / energy;
      // Favor versatile mid/low-cost + nuke combo
      const baitBonus = energy <= 45 ? 0.35 : 0;
      return { ...item, move: m, score: dpe + baitBonus };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.score - a.score);

  if (fastList.length === 0 || chargedList.length === 0) return null;

  const bestFast = fastList[0];
  const c1 = chargedList[0];
  // Pick second charged move preferably of a different type for coverage
  const c2 =
    chargedList.find((c) => c.move.type !== c1.move.type) || chargedList[1] || undefined;

  return {
    fastMove: bestFast.move.name,
    fastMoveKo: translateMoveToKo(bestFast.move.name),
    fastType: (normalizeTypeKey(bestFast.move.type) || 'Normal') as PokemonTypeKey,
    fastLegacy: bestFast.legacy,
    chargedMove1: c1.move.name,
    chargedMove1Ko: translateMoveToKo(c1.move.name),
    chargedType1: (normalizeTypeKey(c1.move.type) || 'Normal') as PokemonTypeKey,
    charged1Legacy: c1.legacy,
    chargedMove2: c2?.move.name,
    chargedMove2Ko: c2 ? translateMoveToKo(c2.move.name) : undefined,
    chargedType2: c2 ? ((normalizeTypeKey(c2.move.type) || 'Normal') as PokemonTypeKey) : undefined,
    charged2Legacy: c2?.legacy,
    note: 'PvP 턴당 에너지 수급(EPT) 및 위력 효율(DPE) · 타입 커버리지 기준 산출',
  };
}

function buildMovesList(
  types: PokemonTypeKey[],
  moveset: RawPogoMoveset | undefined,
  fastMap: Map<string, RawPogoFastMove>,
  chargedMap: Map<string, RawPogoChargedMove>,
  pvpFastMap: Map<string, RawPvpMove>,
  pvpChargedMap: Map<string, RawPvpMove>
): { fastMoves: MovePerformance[]; chargedMoves: MovePerformance[] } {
  if (!moveset) return { fastMoves: [], chargedMoves: [] };

  const fastRaw = [
    ...(moveset.fast_moves || []).map((name) => ({ name, legacy: false })),
    ...(moveset.elite_fast_moves || []).map((name) => ({ name, legacy: true })),
  ];
  const chargedRaw = [
    ...(moveset.charged_moves || []).map((name) => ({ name, legacy: false })),
    ...(moveset.elite_charged_moves || []).map((name) => ({ name, legacy: true })),
  ];

  const fastMoves: MovePerformance[] = [];
  const seenFast = new Set<string>();
  for (const item of fastRaw) {
    if (seenFast.has(item.name)) continue;
    seenFast.add(item.name);
    const pve = fastMap.get(item.name);
    const pvp = pvpFastMap.get(item.name);
    const moveType = (normalizeTypeKey(pve?.type || pvp?.type || 'Normal') || 'Normal') as PokemonTypeKey;
    const stab = types.includes(moveType);
    const durSec = pve ? Math.max(0.2, pve.duration / 1000) : 0.5;
    const turns = pvp ? Math.max(1, pvp.turn_duration || 1) : 1;

    fastMoves.push({
      nameEn: item.name,
      nameKo: translateMoveToKo(item.name),
      type: moveType,
      category: 'fast',
      isLegacy: item.legacy,
      stab,
      pve: pve
        ? {
            power: pve.power,
            energyDelta: pve.energy_delta,
            durationMs: pve.duration,
            dps: Number(((pve.power * (stab ? 1.2 : 1.0)) / durSec).toFixed(1)),
          }
        : null,
      pvp: pvp
        ? {
            power: pvp.power,
            energyDelta: pvp.energy_delta,
            turns,
            dpt: Number(((pvp.power * (stab ? 1.2 : 1.0)) / turns).toFixed(2)),
            ept: Number((pvp.energy_delta / turns).toFixed(2)),
          }
        : null,
    });
  }

  const chargedMoves: MovePerformance[] = [];
  const seenCharged = new Set<string>();
  for (const item of chargedRaw) {
    if (seenCharged.has(item.name)) continue;
    seenCharged.add(item.name);
    const pve = chargedMap.get(item.name);
    const pvp = pvpChargedMap.get(item.name);
    const moveType = (normalizeTypeKey(pve?.type || pvp?.type || 'Normal') || 'Normal') as PokemonTypeKey;
    const stab = types.includes(moveType);
    const durSec = pve ? Math.max(0.5, pve.duration / 1000) : 2.0;

    chargedMoves.push({
      nameEn: item.name,
      nameKo: translateMoveToKo(item.name),
      type: moveType,
      category: 'charged',
      isLegacy: item.legacy,
      stab,
      pve: pve
        ? {
            power: pve.power,
            energyDelta: Math.abs(pve.energy_delta),
            durationMs: pve.duration,
            dps: Number(((pve.power * (stab ? 1.2 : 1.0)) / durSec).toFixed(1)),
          }
        : null,
      pvp: pvp
        ? {
            power: pvp.power,
            energyDelta: Math.abs(pvp.energy_delta),
            turns: pvp.turn_duration || 1,
            dpt: Number(((pvp.power * (stab ? 1.2 : 1.0)) / Math.max(35, Math.abs(pvp.energy_delta))).toFixed(2)),
            ept: Math.abs(pvp.energy_delta),
          }
        : null,
    });
  }

  return { fastMoves, chargedMoves };
}

function evaluateInvestmentAndTrade(
  summary: PokemonSummary,
  forms: PokemonFormVariant[],
  evolutions: EvolutionBranch[]
): { investment: InvestmentEvaluation; trade: TradeEvaluation } {
  if (!summary.isReleased || summary.baseAttack === null || summary.maxCp40 === null) {
    return {
      investment: {
        overallGrade: '미평가',
        raidGrade: '미평가',
        greatLeagueGrade: '미평가',
        hyperLeagueGrade: '미평가',
        masterLeagueGrade: '미평가',
        megaGrade: summary.hasMega ? 'B' : '미평가',
        maxBattleGrade: summary.hasDynamax || summary.hasGigantamax ? 'B' : '미평가',
        rarityLabel: summary.rarity === 'Legendary' ? '전설' : summary.rarity === 'Mythic' ? '환상' : summary.rarity === 'Ultra beast' ? '울트라비스트' : '일반',
        efficiencyNote: '포켓몬 GO 미출시 또는 공식 능력치 데이터가 확인되지 않아 미평가로 표시됩니다.',
        reasons: ['현재 PoGOAPI 기준 게임 내 미출시 또는 능력치 데이터 미확인 상태입니다.'],
        dataVerified: false,
      },
      trade: {
        raidValue: '미평가',
        pvpValue: '미평가',
        luckyPriority: '미평가',
        rarityNote: '미출시 또는 데이터 미확인',
        tradeEvolutionBenefit: false,
        isSpecialTrade: summary.rarity !== 'Standard',
        canTrade: summary.isReleased && summary.rarity !== 'Mythic',
        restrictionReason: !summary.isReleased ? '게임 내 미출시 포켓몬' : summary.rarity === 'Mythic' ? '환상의 포켓몬은 교환 불가(멜탄 제외)' : null,
        recommendation: '확인 가능한 게임 내 출시 데이터가 확보된 후 평가 가능합니다.',
      },
    };
  }

  const raidScore = summary.raidScore;
  const raidGrade: GuideGrade =
    raidScore >= 24 ? 'S' : raidScore >= 20 ? 'A' : raidScore >= 16 ? 'B' : raidScore >= 12 ? 'C' : 'D';

  const max50 = summary.maxCp50 || 0;
  const defStaProduct = ((summary.baseDefense || 100) * (summary.baseStamina || 100)) / (summary.baseAttack || 100);

  const glGrade: GuideGrade =
    max50 >= 1450 && max50 <= 2300 && defStaProduct >= 165
      ? 'S'
      : max50 >= 1450 && defStaProduct >= 120
      ? 'A'
      : max50 >= 1350
      ? 'B'
      : 'C';

  const ulGrade: GuideGrade =
    max50 >= 2400 && max50 <= 3200 && defStaProduct >= 150
      ? 'S'
      : max50 >= 2350 && defStaProduct >= 115
      ? 'A'
      : max50 >= 2200
      ? 'B'
      : 'C';

  const mlGrade: GuideGrade =
    max50 >= 4100
      ? 'S'
      : max50 >= 3600
      ? 'A'
      : max50 >= 3100
      ? 'B'
      : 'C';

  const megaForm = forms.find((f) => f.formType === 'mega');
  const megaGrade: GuideGrade = megaForm
    ? (megaForm.bestRaidPairs[0]?.er || 0) >= 26
      ? 'S'
      : 'A'
    : '미평가';

  const maxBattleGrade: GuideGrade = summary.hasGigantamax
    ? 'S'
    : summary.hasDynamax
    ? raidScore >= 19
      ? 'A'
      : 'B'
    : '미평가';

  const gradeRank: Record<GuideGrade, number> = { S: 5, A: 4, B: 3, C: 2, D: 1, '미평가': 0 };
  const topScore = Math.max(
    gradeRank[raidGrade],
    gradeRank[glGrade],
    gradeRank[ulGrade],
    gradeRank[mlGrade],
    gradeRank[megaGrade],
    gradeRank[maxBattleGrade]
  );
  const overallGrade: GuideGrade =
    topScore >= 5 ? 'S' : topScore === 4 ? 'A' : topScore === 3 ? 'B' : topScore === 2 ? 'C' : 'D';

  const reasons: string[] = [];
  if (raidGrade === 'S' || raidGrade === 'A') {
    reasons.push(`레이드 공격 성능 지표(ER ${raidScore})가 최상위권으로 레이드 파티 핵심 전력입니다.`);
  }
  if (summary.hasMega) {
    reasons.push('메가진화가 가능하여 팀 공격력 부스트 및 사탕 보너스 효율이 뛰어납니다.');
  }
  if (summary.hasShadow) {
    reasons.push('그림자 형태가 구현되어 공격력 +20% 보너스를 활용한 고화력 레이드 운영이 가능합니다.');
  }
  if (summary.hasGigantamax || summary.hasDynamax) {
    reasons.push(
      summary.hasGigantamax
        ? '거다이맥스 개체가 구현되어 맥스배틀에서 최우선 육성 가치가 있습니다.'
        : '다이맥스 개체가 구현되어 맥스배틀 콘텐츠에서 활용 가능합니다.'
    );
  }
  if (mlGrade === 'S') {
    reasons.push(`레벨 50 최대 CP가 ${max50.toLocaleString()}에 달해 마스터리그에서 높은 경쟁력을 보입니다.`);
  } else if (glGrade === 'S' || ulGrade === 'S') {
    reasons.push('방어·체력 종족값 비율이 우수하여 CP 제한 리그(슈퍼/하이퍼리그)에서 높은 내구 효율을 발휘합니다.');
  }
  if (reasons.length === 0) {
    reasons.push('실전 메타 활용도는 제한적이나 도감 완성, 컬렉션 또는 특정 타입 보완용으로 수집 가치가 있습니다.');
  }

  const rarityLabel =
    summary.rarity === 'Legendary'
      ? '전설의 포켓몬'
      : summary.rarity === 'Mythic'
      ? '환상의 포켓몬'
      : summary.rarity === 'Ultra beast'
      ? '울트라비스트'
      : '일반';

  const efficiencyNote =
    overallGrade === 'S'
      ? '별의모래·사탕 투자 최우선 권장 대상'
      : overallGrade === 'A'
      ? '고개체 또는 반짝반짝 확보 시 적극 육성 권장'
      : overallGrade === 'B'
      ? '보유 자원 여유 시 타입 보강용으로 육성'
      : '도감 등록 및 수집 위주 권장 (과도한 별의모래 투자 비권장)';

  const hasTradeEvo = evolutions.some((e) => e.tradeEvolveDiscount);
  const isMythicException = summary.id === 808 || summary.id === 809; // Meltan/Melmetal
  const canTrade = summary.rarity !== 'Mythic' || isMythicException;
  const isSpecialTrade = summary.rarity !== 'Standard';

  const luckyPriority: GuideGrade =
    !canTrade
      ? 'D'
      : raidGrade === 'S' || mlGrade === 'S' || summary.hasMega
      ? 'S'
      : raidGrade === 'A' || mlGrade === 'A'
      ? 'A'
      : hasTradeEvo
      ? 'B'
      : 'C';

  let recommendation = '';
  if (!canTrade) {
    recommendation = '환상의 포켓몬은 교환이 불가능합니다(멜탄·멜메탈 예외).';
  } else if (luckyPriority === 'S') {
    recommendation = '반짝반짝 프렌드 교환 최우선 추천 대상입니다. 별의모래 절반 비용으로 레이드/마스터리그 고개체를 노리세요.';
  } else if (hasTradeEvo) {
    recommendation = '교환 시 진화 사탕이 무료가 되는 교환 진화 대상이므로 일반 교환으로도 높은 효율을 얻을 수 있습니다.';
  } else if (glGrade === 'S' || ulGrade === 'S') {
    recommendation = '슈퍼/하이퍼리그용 낮은 공격 IV 재추첨(리롤)을 위해 일반 교환이 유리할 수 있습니다.';
  } else {
    recommendation = '사탕 XL 확보 및 도감/반짝반짝 등록 목적의 교환에 적합합니다.';
  }

  return {
    investment: {
      overallGrade,
      raidGrade,
      greatLeagueGrade: glGrade,
      hyperLeagueGrade: ulGrade,
      masterLeagueGrade: mlGrade,
      megaGrade,
      maxBattleGrade,
      rarityLabel,
      efficiencyNote,
      reasons,
      dataVerified: true,
    },
    trade: {
      raidValue: raidGrade === 'S' || raidGrade === 'A' ? '높음 (즉시 전력감)' : raidGrade === 'B' ? '보통' : '낮음',
      pvpValue: glGrade === 'S' || ulGrade === 'S' || mlGrade === 'S' ? '높음 (리그 핵심)' : '보통 이하',
      luckyPriority,
      rarityNote: isSpecialTrade ? `${rarityLabel} (특별한 교환 필요)` : '일반 교환 가능',
      tradeEvolutionBenefit: hasTradeEvo,
      isSpecialTrade,
      canTrade,
      restrictionReason: !canTrade ? '환상의 포켓몬 교환 제한' : null,
      recommendation,
    },
  };
}

export async function getPokemonDetail(id: number): Promise<PokemonDetail | null> {
  const ds = await loadDataset();
  const summary = ds.summaryById.get(id);
  if (!summary) return null;

  const descriptionKo = await fetchSpeciesDescriptionKo(ds, id);
  const allStats = ds.statsByPidAll.get(id) || [];

  const forms: PokemonFormVariant[] = [];
  const addedKeys = new Set<string>();

  const formOrder = allStats.slice().sort((a, b) => {
    const fa = normalizeFormKey(a.form);
    const fb = normalizeFormKey(b.form);
    if (fa === 'Normal') return -1;
    if (fb === 'Normal') return 1;
    return fa.localeCompare(fb);
  });

  // Base normal stats fallback
  const baseStat = formOrder[0];

  for (const st of formOrder) {
    const formName = normalizeFormKey(st.form);
    if (/Shadow/i.test(formName)) continue; // handled below as explicit Shadow variant
    if (/Fall_2019|Costume|Clone|Copy/i.test(formName) && addedKeys.has('normal')) continue;

    const isNormal = formName === 'Normal';
    const isRegional = /Alola|Galarian|Hisuian|Paldea/i.test(formName);
    const formKey = isNormal ? 'normal' : formName.toLowerCase();
    if (addedKeys.has(formKey)) continue;
    addedKeys.add(formKey);

    const types = ds.typesByPidForm.get(makePidFormKey(id, formName)) || summary.types;
    const moveset =
      ds.movesByPidForm.get(makePidFormKey(id, formName)) ||
      ds.movesByPidForm.get(makePidFormKey(id, 'Normal'));

    const { fastMoves, chargedMoves } = buildMovesList(
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      ds.pvpFastMoveMap,
      ds.pvpChargedMoveMap
    );

    const bestRaidPairs = buildMovePairs(
      st.base_attack,
      st.base_defense,
      st.base_stamina,
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      false
    ).slice(0, 5);

    const bestPvpCombo = buildPvpRecommendation(types, moveset, ds.pvpFastMoveMap, ds.pvpChargedMoveMap);

    let labelKo = '일반 형태';
    if (formName === 'Alola') labelKo = '알로라 리전폼';
    else if (formName === 'Galarian') labelKo = '가라르 리전폼';
    else if (formName === 'Hisuian') labelKo = '히스이 리전폼';
    else if (formName === 'Paldea') labelKo = '팔데아 리전폼';
    else if (id === 150 && formName === 'A') labelKo = '아머드 뮤츠';
    else if (!isNormal) labelKo = formName.replace(/_/g, ' ');

    forms.push({
      key: formKey,
      labelKo,
      formType: isNormal ? 'normal' : isRegional ? 'regional' : 'special',
      types,
      baseAttack: st.base_attack,
      baseDefense: st.base_defense,
      baseStamina: st.base_stamina,
      maxCp40: calculateMaxCp(st.base_attack, st.base_defense, st.base_stamina, 40),
      maxCp50: calculateMaxCp(st.base_attack, st.base_defense, st.base_stamina, 50),
      usableInRaids: summary.isReleased,
      usableInMaxBattles: isNormal && summary.hasDynamax,
      usableInPvp: summary.isReleased,
      availabilityNote: summary.isReleased
        ? isNormal && summary.hasDynamax
          ? '일반 레이드 · PvP · 맥스배틀(다이맥스 별도 포획 개체) 활용 가능'
          : '일반 레이드 및 GO 배틀리그 활용 가능'
        : '게임 내 미출시 형태',
      imageUrl: summary.imageUrl,
      fastMoves,
      chargedMoves,
      bestRaidPairs,
      bestPvpCombo,
    });
  }

  // If no stats at all (unreleased Gen 9), still provide an unverified placeholder form
  if (forms.length === 0) {
    forms.push({
      key: 'normal',
      labelKo: '일반 형태',
      formType: 'normal',
      types: summary.types,
      baseAttack: null,
      baseDefense: null,
      baseStamina: null,
      maxCp40: null,
      maxCp50: null,
      usableInRaids: false,
      usableInMaxBattles: false,
      usableInPvp: false,
      availabilityNote: '포켓몬 GO 미출시 또는 능력치 데이터 미확인',
      imageUrl: summary.imageUrl,
      fastMoves: [],
      chargedMoves: [],
      bestRaidPairs: [],
      bestPvpCombo: null,
    });
  }

  // Shadow variant
  if (summary.hasShadow && baseStat) {
    const types = ds.typesByPidForm.get(makePidFormKey(id, 'Normal')) || summary.types;
    const moveset = ds.movesByPidForm.get(makePidFormKey(id, 'Normal'));
    const { fastMoves, chargedMoves } = buildMovesList(
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      ds.pvpFastMoveMap,
      ds.pvpChargedMoveMap
    );
    const bestRaidPairs = buildMovePairs(
      baseStat.base_attack,
      baseStat.base_defense,
      baseStat.base_stamina,
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      true
    ).slice(0, 5);
    const bestPvpCombo = buildPvpRecommendation(types, moveset, ds.pvpFastMoveMap, ds.pvpChargedMoveMap);

    forms.push({
      key: 'shadow',
      labelKo: '그림자',
      formType: 'shadow',
      types,
      baseAttack: Math.round(baseStat.base_attack * 1.2),
      baseDefense: Math.round(baseStat.base_defense / 1.2),
      baseStamina: baseStat.base_stamina,
      maxCp40: calculateMaxCp(baseStat.base_attack, baseStat.base_defense, baseStat.base_stamina, 40),
      maxCp50: calculateMaxCp(baseStat.base_attack, baseStat.base_defense, baseStat.base_stamina, 50),
      usableInRaids: true,
      usableInMaxBattles: false,
      usableInPvp: true,
      availabilityNote: '공격력 +20% / 방어력 -16.7% 보정 적용 · 맥스배틀 참여 불가 · 메가진화 불가',
      imageUrl: summary.imageUrl,
      fastMoves,
      chargedMoves,
      bestRaidPairs,
      bestPvpCombo,
    });
  }

  // Mega variants
  const megaList = ds.megaByPid.get(id) || [];
  const megaEvolutions: MegaEvolutionInfo[] = [];
  for (const mega of megaList) {
    const megaTypes = (mega.type || [])
      .map((t) => normalizeTypeKey(t))
      .filter((t): t is PokemonTypeKey => Boolean(t));
    const moveset = ds.movesByPidForm.get(makePidFormKey(id, mega.form || 'Normal'));
    const { fastMoves, chargedMoves } = buildMovesList(
      megaTypes,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      ds.pvpFastMoveMap,
      ds.pvpChargedMoveMap
    );
    const bestRaidPairs = buildMovePairs(
      mega.stats.base_attack,
      mega.stats.base_defense,
      mega.stats.base_stamina,
      megaTypes,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      false
    ).slice(0, 5);

    const maxCp40 = calculateMaxCp(mega.stats.base_attack, mega.stats.base_defense, mega.stats.base_stamina, 40);
    const maxCp50 = calculateMaxCp(mega.stats.base_attack, mega.stats.base_defense, mega.stats.base_stamina, 50);

    const prefixKo = mega.mega_name.startsWith('Primal ') ? '원시' : '메가';
    const suffixMatch = mega.mega_name.match(/\s(X|Y)$/);
    const megaNameKo = `${prefixKo} ${summary.nameKo}${suffixMatch ? ` ${suffixMatch[1]}` : ''}`;

    megaEvolutions.push({
      megaNameEn: mega.mega_name,
      megaNameKo,
      types: megaTypes,
      firstEnergy: mega.first_time_mega_energy_required,
      repeatEnergy: mega.mega_energy_required,
      baseAttack: mega.stats.base_attack,
      baseDefense: mega.stats.base_defense,
      baseStamina: mega.stats.base_stamina,
      maxCp40,
      maxCp50,
      imageUrl: summary.imageUrl,
    });

    forms.push({
      key: `mega-${mega.mega_name.toLowerCase().replace(/\s+/g, '-')}`,
      labelKo: megaNameKo,
      formType: 'mega',
      types: megaTypes,
      baseAttack: mega.stats.base_attack,
      baseDefense: mega.stats.base_defense,
      baseStamina: mega.stats.base_stamina,
      maxCp40,
      maxCp50,
      megaEnergyFirst: mega.first_time_mega_energy_required,
      megaEnergyRepeat: mega.mega_energy_required,
      usableInRaids: true,
      usableInMaxBattles: false,
      usableInPvp: false,
      availabilityNote: `최초 메가에너지 ${mega.first_time_mega_energy_required} (재진화 ${mega.mega_energy_required}) · 레이드 아군 타입 부스트 · 맥스배틀/일반 리그 제한`,
      imageUrl: summary.imageUrl,
      fastMoves,
      chargedMoves,
      bestRaidPairs,
      bestPvpCombo: null,
    });
  }

  // Dynamax / Gigantamax variants
  if (summary.hasDynamax && baseStat) {
    const types = ds.typesByPidForm.get(makePidFormKey(id, 'Normal')) || summary.types;
    const moveset = ds.movesByPidForm.get(makePidFormKey(id, 'Normal'));
    const { fastMoves, chargedMoves } = buildMovesList(
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      ds.pvpFastMoveMap,
      ds.pvpChargedMoveMap
    );
    const bestRaidPairs = buildMovePairs(
      baseStat.base_attack,
      baseStat.base_defense,
      baseStat.base_stamina,
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      false
    ).slice(0, 5);

    forms.push({
      key: 'dynamax',
      labelKo: '다이맥스',
      formType: 'dynamax',
      types,
      baseAttack: baseStat.base_attack,
      baseDefense: baseStat.base_defense,
      baseStamina: baseStat.base_stamina,
      maxCp40: summary.maxCp40,
      maxCp50: summary.maxCp50,
      usableInRaids: true,
      usableInMaxBattles: true,
      usableInPvp: true,
      availabilityNote: '맥스배틀 전용 개체 · 맥스 기술(공격/리커버/가드)은 노말 기술 타입을 따름 · 일반 레이드/PvP도 겸용 가능',
      imageUrl: summary.imageUrl,
      fastMoves,
      chargedMoves,
      bestRaidPairs,
      bestPvpCombo: null,
    });
  }

  if (summary.hasGigantamax && baseStat) {
    const types = ds.typesByPidForm.get(makePidFormKey(id, 'Normal')) || summary.types;
    const moveset = ds.movesByPidForm.get(makePidFormKey(id, 'Normal'));
    const { fastMoves, chargedMoves } = buildMovesList(
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      ds.pvpFastMoveMap,
      ds.pvpChargedMoveMap
    );
    const bestRaidPairs = buildMovePairs(
      baseStat.base_attack,
      baseStat.base_defense,
      baseStat.base_stamina,
      types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      false
    ).slice(0, 5);

    forms.push({
      key: 'gigantamax',
      labelKo: '거다이맥스',
      formType: 'gigantamax',
      types,
      baseAttack: baseStat.base_attack,
      baseDefense: baseStat.base_defense,
      baseStamina: baseStat.base_stamina,
      maxCp40: summary.maxCp40,
      maxCp50: summary.maxCp50,
      usableInRaids: true,
      usableInMaxBattles: true,
      usableInPvp: true,
      availabilityNote: '고유 거다이맥스 기술 보유 · 일반 다이맥스 대비 맥스배틀 공격 위력이 크게 상승 · 일반 레이드도 겸용 가능',
      imageUrl: summary.imageUrl,
      fastMoves,
      chargedMoves,
      bestRaidPairs,
      bestPvpCombo: null,
    });
  }

  // Build Evolution Chain across family
  const sp = ds.speciesMap.get(id);
  const familyIds: number[] = [];
  if (sp?.evolutionChainId) {
    for (const candidate of ds.speciesMap.values()) {
      if (candidate.evolutionChainId === sp.evolutionChainId) {
        familyIds.push(candidate.id);
      }
    }
  } else {
    familyIds.push(id);
  }

  const evolutions: EvolutionBranch[] = [];
  const seenEvoEdge = new Set<string>();
  for (const fid of familyIds.sort((a, b) => a - b)) {
    const entries = ds.evolutionsByPid.get(fid) || [];
    for (const entry of entries) {
      if (entry.form && entry.form !== 'Normal') continue;
      for (const target of entry.evolutions || []) {
        const edgeKey = `${fid}->${target.pokemon_id}`;
        if (seenEvoEdge.has(edgeKey)) continue;
        seenEvoEdge.add(edgeKey);
        const fromSp = ds.speciesMap.get(fid);
        const toSp = ds.speciesMap.get(target.pokemon_id);

        const condParts: string[] = [];
        if (target.must_be_buddy_to_evolve) condParts.push('파트너 설정 필요');
        if (target.only_evolves_in_daytime) condParts.push('낮 시간대 진화');
        if (target.only_evolves_in_nighttime) condParts.push('밤 시간대 진화');
        if (target.gender_required) condParts.push(`${target.gender_required} 성별 제한`);
        if (target.upside_down) condParts.push('기기 거꾸로 들기');

        evolutions.push({
          fromId: fid,
          fromNameKo: fromSp?.nameKo || entry.pokemon_name,
          fromNameEn: fromSp?.nameEn || entry.pokemon_name,
          fromImageUrl: getArtworkUrl(fid),
          toId: target.pokemon_id,
          toNameKo: toSp?.nameKo || target.pokemon_name,
          toNameEn: toSp?.nameEn || target.pokemon_name,
          toImageUrl: getArtworkUrl(target.pokemon_id),
          candyRequired: target.candy_required ?? null,
          itemRequired: target.item_required || null,
          lureRequired: target.lure_required || null,
          buddyDistanceKm: target.buddy_distance_required ?? null,
          tradeEvolveDiscount: Boolean(target.no_candy_cost_if_traded),
          specialCondition: condParts.length > 0 ? condParts.join(' · ') : null,
        });
      }
    }
  }

  const { investment, trade } = evaluateInvestmentAndTrade(summary, forms, evolutions);

  return {
    summary,
    descriptionKo,
    forms,
    evolutions,
    megaEvolutions,
    investment,
    trade,
    dataSource: ds.source,
    lastUpdated: ds.lastUpdated,
    isLive: ds.isLive,
  };
}

export async function getRaidBosses(): Promise<{
  current: RaidBossEntry[];
  previous: RaidBossEntry[];
  source: string;
  lastUpdated: string;
}> {
  const ds = await loadDataset();
  return {
    current: ds.raidBosses.filter((b) => b.isCurrent),
    previous: ds.raidBosses.filter((b) => !b.isCurrent).slice(0, 48),
    source: ds.source,
    lastUpdated: ds.lastUpdated,
  };
}

export async function getRaidCounters(bossId: number): Promise<RaidCountersResponse | null> {
  const ds = await loadDataset();
  const bossSummary = ds.summaryById.get(bossId);
  if (!bossSummary) return null;

  const bossTypes = bossSummary.types;
  const bossDefense = bossSummary.baseDefense ?? 185;
  const matchups = calculateDefenseMatchups(bossTypes);

  const recommendedAttackTypes: PokemonTypeKey[] = [
    ...matchups.doubleWeak.map((w) => w.type),
    ...matchups.weak.map((w) => w.type),
  ];

  const counters: RaidCounterItem[] = [];

  for (const attacker of ds.summaries) {
    if (!attacker.isReleased || attacker.baseAttack === null || attacker.baseDefense === null || attacker.baseStamina === null) {
      continue;
    }
    if (attacker.id === bossId && attacker.rarity === 'Standard' && (attacker.maxCp40 || 0) < 2200) {
      continue;
    }

    const moveset = ds.movesByPidForm.get(makePidFormKey(attacker.id, 'Normal'));
    if (!moveset) continue;

    // Evaluate Normal
    const normalPairs = buildMovePairs(
      attacker.baseAttack,
      attacker.baseDefense,
      attacker.baseStamina,
      attacker.types,
      moveset,
      ds.fastMoveMap,
      ds.chargedMoveMap,
      false,
      bossDefense,
      bossTypes
    );
    if (normalPairs.length > 0) {
      const top = normalPairs[0];
      const eff = getSingleTypeEffectiveness(top.chargedType, bossTypes);
      if (eff > 1.0 || top.dps >= 18) {
        counters.push({
          id: attacker.id,
          nameEn: attacker.nameEn,
          nameKo: attacker.nameKo,
          variant: 'normal',
          variantLabelKo: '일반',
          types: attacker.types,
          fastMoveEn: top.fastMove,
          fastMoveKo: top.fastMoveKo,
          fastType: top.fastType,
          fastLegacy: top.fastLegacy,
          chargedMoveEn: top.chargedMove,
          chargedMoveKo: top.chargedMoveKo,
          chargedType: top.chargedType,
          chargedLegacy: top.chargedLegacy,
          dps: top.dps,
          tdo: top.tdo,
          score: top.er,
          effectivenessMultiplier: Number(eff.toFixed(2)),
          performanceNote: eff >= 2.0 ? '이중 약점 공략' : eff > 1.0 ? '약점 공략' : '범용 고화력',
          imageUrl: attacker.imageUrl,
        });
      }
    }

    // Evaluate Shadow
    if (attacker.hasShadow) {
      const shadowPairs = buildMovePairs(
        attacker.baseAttack,
        attacker.baseDefense,
        attacker.baseStamina,
        attacker.types,
        moveset,
        ds.fastMoveMap,
        ds.chargedMoveMap,
        true,
        bossDefense,
        bossTypes
      );
      if (shadowPairs.length > 0) {
        const top = shadowPairs[0];
        const eff = getSingleTypeEffectiveness(top.chargedType, bossTypes);
        if (eff > 1.0 || top.dps >= 20) {
          counters.push({
            id: attacker.id,
            nameEn: `Shadow ${attacker.nameEn}`,
            nameKo: `그림자 ${attacker.nameKo}`,
            variant: 'shadow',
            variantLabelKo: '그림자',
            types: attacker.types,
            fastMoveEn: top.fastMove,
            fastMoveKo: top.fastMoveKo,
            fastType: top.fastType,
            fastLegacy: top.fastLegacy,
            chargedMoveEn: top.chargedMove,
            chargedMoveKo: top.chargedMoveKo,
            chargedType: top.chargedType,
            chargedLegacy: top.chargedLegacy,
            dps: top.dps,
            tdo: top.tdo,
            score: top.er,
            effectivenessMultiplier: Number(eff.toFixed(2)),
            performanceNote: '그림자 공격력 +20%',
            imageUrl: attacker.imageUrl,
          });
        }
      }
    }

    // Evaluate Mega
    const megas = ds.megaByPid.get(attacker.id) || [];
    for (const mega of megas) {
      const megaTypes = (mega.type || [])
        .map((t) => normalizeTypeKey(t))
        .filter((t): t is PokemonTypeKey => Boolean(t));
      const megaMoveset = ds.movesByPidForm.get(makePidFormKey(attacker.id, mega.form || 'Normal')) || moveset;
      const megaPairs = buildMovePairs(
        mega.stats.base_attack,
        mega.stats.base_defense,
        mega.stats.base_stamina,
        megaTypes,
        megaMoveset,
        ds.fastMoveMap,
        ds.chargedMoveMap,
        false,
        bossDefense,
        bossTypes
      );
      if (megaPairs.length > 0) {
        const top = megaPairs[0];
        const eff = getSingleTypeEffectiveness(top.chargedType, bossTypes);
        if (eff > 1.0 || top.dps >= 22) {
          const prefixKo = mega.mega_name.startsWith('Primal ') ? '원시' : '메가';
          const suffixMatch = mega.mega_name.match(/\s(X|Y)$/);
          const megaNameKo = `${prefixKo} ${attacker.nameKo}${suffixMatch ? ` ${suffixMatch[1]}` : ''}`;
          counters.push({
            id: attacker.id,
            nameEn: mega.mega_name,
            nameKo: megaNameKo,
            variant: 'mega',
            variantLabelKo: '메가/원시',
            types: megaTypes,
            fastMoveEn: top.fastMove,
            fastMoveKo: top.fastMoveKo,
            fastType: top.fastType,
            fastLegacy: top.fastLegacy,
            chargedMoveEn: top.chargedMove,
            chargedMoveKo: top.chargedMoveKo,
            chargedType: top.chargedType,
            chargedLegacy: top.chargedLegacy,
            dps: top.dps,
            tdo: top.tdo,
            score: top.er,
            effectivenessMultiplier: Number(eff.toFixed(2)),
            performanceNote: '메가 부스트(+10~30%)',
            imageUrl: attacker.imageUrl,
          });
        }
      }
    }
  }

  counters.sort((a, b) => b.score - a.score);

  return {
    boss: {
      id: bossSummary.id,
      nameEn: bossSummary.nameEn,
      nameKo: bossSummary.nameKo,
      types: bossSummary.types,
      baseAttack: bossSummary.baseAttack,
      baseDefense: bossSummary.baseDefense,
      baseStamina: bossSummary.baseStamina,
      imageUrl: bossSummary.imageUrl,
    },
    weaknesses: {
      doubleWeak: matchups.doubleWeak.map((w) => w.type),
      weak: matchups.weak.map((w) => w.type),
    },
    recommendedAttackTypes,
    counters: counters.slice(0, 60), // frontend filters top 10 per category or overall top 10
    dataSource: ds.source,
    lastUpdated: ds.lastUpdated,
  };
}

export async function analyzeRaidParty(req: RaidAnalysisRequest): Promise<RaidAnalysisResponse> {
  const ds = await loadDataset();
  const boss = ds.summaryById.get(req.bossId);
  const counterData = await getRaidCounters(req.bossId);

  const tierHpMap: Record<string, { hp: number; timer: number }> = {
    '1': { hp: 600, timer: 180 },
    '2': { hp: 1800, timer: 180 },
    '3': { hp: 3600, timer: 180 },
    '4': { hp: 9000, timer: 180 },
    mega: { hp: 9000, timer: 300 },
    '5': { hp: 15000, timer: 300 },
    '6': { hp: 22500, timer: 300 },
    mega_legendary: { hp: 22500, timer: 300 },
  };
  const tierSpec = tierHpMap[req.tier] || tierHpMap['5'];

  if (!boss || !counterData || boss.baseDefense === null) {
    return {
      analyzable: false,
      reasonIfUnavailable: '선택한 레이드 보스의 공식 방어력 또는 기술 데이터가 부족하여 분석할 수 없습니다. 추가 정보가 필요합니다.',
      bossNameKo: boss?.nameKo || '미확인 포켓몬',
      tierLabelKo: TIER_KO[req.tier] || `${req.tier}성 레이드`,
      raidTimerSec: tierSpec.timer,
      estimatedTimeSec: null,
      estimatedClearProbability: '분석 불가',
      clearVerdict: '분석 불가',
      needsReinforcement: true,
      totalEstimatedDps: null,
      requiredDps: null,
      recommendedParty: counterData?.counters.slice(0, 6) || [],
      assumptionsNote: '공식 능력치 데이터가 없는 포켓몬은 추정치를 산출하지 않습니다.',
    };
  }

  if (!req.trainers || req.trainers < 1) {
    return {
      analyzable: false,
      reasonIfUnavailable: '참여 인원 정보가 1명 이상 입력되어야 분석이 가능합니다.',
      bossNameKo: boss.nameKo,
      tierLabelKo: TIER_KO[req.tier] || `${req.tier}성 레이드`,
      raidTimerSec: tierSpec.timer,
      estimatedTimeSec: null,
      estimatedClearProbability: '분석 불가',
      clearVerdict: '분석 불가',
      needsReinforcement: true,
      totalEstimatedDps: null,
      requiredDps: null,
      recommendedParty: counterData.counters.slice(0, 6),
      assumptionsNote: '입력 조건 부족으로 분석 불가',
    };
  }

  const friendBonusMap: Record<RaidAnalysisRequest['friendshipLevel'], number> = {
    none: 1.0,
    good: 1.03,
    great: 1.05,
    ultra: 1.07,
    best: 1.1,
  };
  const friendMult = req.trainers > 1 ? friendBonusMap[req.friendshipLevel] : 1.0;
  const weatherMult = req.weatherBoost ? 1.2 : 1.0;
  const megaMult = req.megaBonus ? 1.18 : 1.0;

  let avgTrainerDps = 0;

  if (req.party && req.party.length > 0) {
    let sumDps = 0;
    let validCount = 0;

    for (const member of req.party) {
      const sp = ds.summaryById.get(member.pokemonId);
      if (!sp || sp.baseAttack === null) continue;

      const levelScale = member.level
        ? Math.min(1.08, Math.max(0.6, member.level / 40))
        : member.cp && sp.maxCp40
        ? Math.min(1.08, Math.max(0.55, Math.sqrt(member.cp / sp.maxCp40)))
        : 0.92;

      const moveset = ds.movesByPidForm.get(makePidFormKey(sp.id, 'Normal'));
      let memberDps = 0;

      if (member.fastMove && member.chargedMove) {
        const fm = ds.fastMoveMap.get(member.fastMove);
        const cm = ds.chargedMoveMap.get(member.chargedMove);
        if (fm && cm) {
          memberDps = computeWeaveDps(
            sp.baseAttack,
            sp.types,
            fm,
            cm,
            boss.baseDefense,
            boss.types,
            member.variant === 'shadow'
          ).dps;
        }
      }

      if (memberDps === 0 && moveset) {
        const best = buildMovePairs(
          sp.baseAttack,
          sp.baseDefense || 150,
          sp.baseStamina || 150,
          sp.types,
          moveset,
          ds.fastMoveMap,
          ds.chargedMoveMap,
          member.variant === 'shadow',
          boss.baseDefense,
          boss.types
        )[0];
        if (best) memberDps = best.dps;
      }

      if (memberDps > 0) {
        sumDps += memberDps * levelScale;
        validCount++;
      }
    }

    if (validCount > 0) {
      avgTrainerDps = sumDps / validCount;
    }
  }

  // Fallback to conservative top-12 counter average at Lv35 if user hasn't picked a custom party yet
  if (avgTrainerDps === 0) {
    const topCounters = counterData.counters.slice(0, 6);
    if (topCounters.length === 0) {
      return {
        analyzable: false,
        reasonIfUnavailable: '유효한 카운터 데이터가 부족하여 클리어 시간을 추정할 수 없습니다.',
        bossNameKo: boss.nameKo,
        tierLabelKo: TIER_KO[req.tier] || `${req.tier}성 레이드`,
        raidTimerSec: tierSpec.timer,
        estimatedTimeSec: null,
        estimatedClearProbability: '분석 불가',
        clearVerdict: '분석 불가',
        needsReinforcement: true,
        totalEstimatedDps: null,
        requiredDps: null,
        recommendedParty: [],
        assumptionsNote: '데이터 부족',
      };
    }
    avgTrainerDps = (topCounters.reduce((acc, c) => acc + c.dps, 0) / topCounters.length) * 0.88;
  }

  // Account for ~6% relobby/rejoin overhead
  const totalEstimatedDps = Number((avgTrainerDps * req.trainers * friendMult * weatherMult * megaMult * 0.94).toFixed(1));
  const requiredDps = Number((tierSpec.hp / tierSpec.timer).toFixed(1));
  const estimatedTimeSec = Math.round(tierSpec.hp / Math.max(1, totalEstimatedDps));
  const ratio = totalEstimatedDps / requiredDps;

  let clearVerdict: RaidAnalysisResponse['clearVerdict'];
  let estimatedClearProbability: string;
  let needsReinforcement = false;

  if (ratio >= 1.35) {
    clearVerdict = '여유 클리어 예상';
    estimatedClearProbability = '높음 (추정 90% 이상)';
  } else if (ratio >= 1.08) {
    clearVerdict = '클리어 가능권 (조건부)';
    estimatedClearProbability = '양호 (추정 70~89%)';
  } else if (ratio >= 0.92) {
    clearVerdict = '아슬아슬함 · 전력 보강 권장';
    estimatedClearProbability = '경계선 (추정 40~65%)';
    needsReinforcement = true;
  } else {
    clearVerdict = '클리어 어려움 · 인원/전력 보강 필요';
    estimatedClearProbability = '낮음 (추정 35% 미만)';
    needsReinforcement = true;
  }

  return {
    analyzable: true,
    bossNameKo: boss.nameKo,
    tierLabelKo: TIER_KO[req.tier] || `${req.tier}성 레이드`,
    raidTimerSec: tierSpec.timer,
    estimatedTimeSec,
    estimatedClearProbability,
    clearVerdict,
    needsReinforcement,
    totalEstimatedDps,
    requiredDps,
    recommendedParty: counterData.counters.slice(0, 6),
    assumptionsNote:
      req.party.length > 0
        ? '입력된 보유 포켓몬 CP/레벨·기술·날씨·프렌드·메가 보너스 기반 추정치이며, 실제 레이드 보스 기술과 회피 여부에 따라 달라질 수 있습니다.'
        : '파티 미입력으로 상위 추천 카운터(35레벨 기준)를 가정한 추정치입니다. 보유 포켓몬을 추가하면 더 정밀한 추정이 가능합니다.',
  };
}
