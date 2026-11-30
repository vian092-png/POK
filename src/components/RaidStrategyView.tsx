import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Swords,
  Users,
  Copy,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  Sliders,
} from 'lucide-react';
import {
  PokemonSummary,
  PokemonTypeKey,
  RaidBossEntry,
  RaidCountersResponse,
  RaidAnalysisResponse,
  RaidPartyMemberInput,
  CollectionEntry,
} from '../types/pokemon.ts';
import { POKEMON_TYPES } from '../lib/pogoTypes.ts';
import { matchesKoreanQuery } from '../lib/koreanSearch.ts';
import { TIER_KO, WEATHER_KO } from '../lib/pogoTranslations.ts';
import { PokemonArtwork } from './PokemonArtwork.tsx';
import { TypeBadge } from './TypeBadge.tsx';

interface RaidStrategyViewProps {
  allPokemon: PokemonSummary[];
  currentRaids: RaidBossEntry[];
  previousRaids: RaidBossEntry[];
  initialBossId?: number;
  collection: CollectionEntry[];
  onSelectPokemon: (id: number) => void;
}

type RaidSubTab = 'counters' | 'analyzer' | 'searchString';

export const RaidStrategyView: React.FC<RaidStrategyViewProps> = ({
  allPokemon,
  currentRaids,
  previousRaids,
  initialBossId,
  collection,
  onSelectPokemon,
}) => {
  const [subTab, setSubTab] = useState<RaidSubTab>('counters');

  // Boss selection & counters state
  const defaultBossId = initialBossId || currentRaids.find((r) => r.tier === '5')?.id || 150;
  const [selectedBossId, setSelectedBossId] = useState<number>(defaultBossId);
  const [bossQuery, setBossQuery] = useState('');
  const [counterVariantFilter, setCounterVariantFilter] = useState<'all' | 'normal' | 'mega' | 'shadow'>('all');
  const [countersData, setCountersData] = useState<RaidCountersResponse | null>(null);
  const [countersLoading, setCountersLoading] = useState(false);
  const [countersError, setCountersError] = useState<string | null>(null);

  // Party analyzer state
  const [raidTier, setRaidTier] = useState<string>('5');
  const [trainers, setTrainers] = useState<number>(3);
  const [weatherBoost, setWeatherBoost] = useState<boolean>(false);
  const [friendshipLevel, setFriendshipLevel] = useState<'none' | 'good' | 'great' | 'ultra' | 'best'>('best');
  const [megaBonus, setMegaBonus] = useState<boolean>(true);
  const [party, setParty] = useState<RaidPartyMemberInput[]>([]);
  const [partyAddQuery, setPartyAddQuery] = useState('');
  const [partyAddCp, setPartyAddCp] = useState<number>(3500);
  const [partyAddVariant, setPartyAddVariant] = useState<'normal' | 'mega' | 'shadow'>('normal');
  const [analysisResult, setAnalysisResult] = useState<RaidAnalysisResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Search string generator state
  const [searchLang, setSearchLang] = useState<'ko' | 'en'>('ko');
  const [genTypes, setGenTypes] = useState<PokemonTypeKey[]>([]);
  const [genMoveTypes, setGenMoveTypes] = useState<PokemonTypeKey[]>([]);
  const [genIv, setGenIv] = useState<string[]>([]);
  const [genCpMin, setGenCpMin] = useState<string>('');
  const [genCpMax, setGenCpMax] = useState<string>('');
  const [genFlags, setGenFlags] = useState<{
    legendary: boolean;
    mythical: boolean;
    ultraBeast: boolean;
    shadow: boolean;
    dynamax: boolean;
    gigantamax: boolean;
    traded: boolean;
    lucky: boolean;
  }>({
    legendary: false,
    mythical: false,
    ultraBeast: false,
    shadow: false,
    dynamax: false,
    gigantamax: false,
    traded: false,
    lucky: false,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialBossId) {
      setSelectedBossId(initialBossId);
      setSubTab('counters');
    }
  }, [initialBossId]);

  const loadCounters = async (bossId: number) => {
    setCountersLoading(true);
    setCountersError(null);
    try {
      const res = await fetch(`/api/raids/counters/${bossId}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || '카운터 분석 데이터를 불러오지 못했습니다.');
      }
      const data: RaidCountersResponse = await res.json();
      setCountersData(data);
    } catch (err) {
      setCountersError(err instanceof Error ? err.message : '오류가 발생했습니다.');
    } finally {
      setCountersLoading(false);
    }
  };

  useEffect(() => {
    loadCounters(selectedBossId);
  }, [selectedBossId]);

  const bossMatches = useMemo(() => {
    const q = bossQuery.trim();
    if (!q) return [];
    return allPokemon
      .filter(
        (p) =>
          matchesKoreanQuery(p.nameKo, q) ||
          p.nameEn.toLowerCase().includes(q.toLowerCase()) ||
          String(p.id) === q.replace('#', '')
      )
      .slice(0, 8);
  }, [allPokemon, bossQuery]);

  const partyAddMatches = useMemo(() => {
    const q = partyAddQuery.trim();
    if (!q) return [];
    return allPokemon
      .filter(
        (p) =>
          p.isReleased &&
          (matchesKoreanQuery(p.nameKo, q) || p.nameEn.toLowerCase().includes(q.toLowerCase()))
      )
      .slice(0, 6);
  }, [allPokemon, partyAddQuery]);

  const filteredTop10Counters = useMemo(() => {
    if (!countersData) return [];
    const list =
      counterVariantFilter === 'all'
        ? countersData.counters
        : countersData.counters.filter((c) => c.variant === counterVariantFilter);
    return list.slice(0, 10);
  }, [countersData, counterVariantFilter]);

  const activeBossEntry = useMemo(() => {
    return (
      currentRaids.find((r) => r.id === selectedBossId) ||
      previousRaids.find((r) => r.id === selectedBossId) ||
      null
    );
  }, [currentRaids, previousRaids, selectedBossId]);

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/raids/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bossId: selectedBossId,
          tier: raidTier,
          trainers,
          weatherBoost,
          friendshipLevel,
          megaBonus,
          party,
        }),
      });
      const data: RaidAnalysisResponse = await res.json();
      setAnalysisResult(data);
    } catch {
      setAnalysisResult({
        analyzable: false,
        reasonIfUnavailable: '서버 분석 요청 중 오류가 발생했습니다.',
        bossNameKo: countersData?.boss.nameKo || '보스',
        tierLabelKo: TIER_KO[raidTier] || raidTier,
        raidTimerSec: 300,
        estimatedTimeSec: null,
        estimatedClearProbability: '분석 불가',
        clearVerdict: '분석 불가',
        needsReinforcement: true,
        totalEstimatedDps: null,
        requiredDps: null,
        recommendedParty: [],
        assumptionsNote: '네트워크 오류',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1800);
  };

  // Build authentic PoGO Search String
  const generatedSearchString = useMemo(() => {
    const parts: string[] = [];
    const getTypeTerm = (k: PokemonTypeKey) => {
      const meta = POKEMON_TYPES.find((t) => t.key === k);
      return searchLang === 'ko' ? meta?.searchKo || k : meta?.searchEn || k.toLowerCase();
    };

    if (genTypes.length > 0) {
      parts.push(genTypes.map(getTypeTerm).join(','));
    }

    if (genMoveTypes.length > 0) {
      // PoGO syntax: @1type,@2type matches fast or charged move of that type (or @type)
      const moveQueries = genMoveTypes.map((t) => `@${getTypeTerm(t)}`);
      parts.push(moveQueries.join(','));
    }

    if (genIv.length > 0) {
      parts.push(genIv.join(','));
    }

    if (genCpMin || genCpMax) {
      const minStr = genCpMin.trim();
      const maxStr = genCpMax.trim();
      if (minStr && maxStr) parts.push(`cp${minStr}-${maxStr}`);
      else if (minStr) parts.push(`cp${minStr}-`);
      else if (maxStr) parts.push(`cp-${maxStr}`);
    }

    const flagTokens: Array<[boolean, string, string]> = [
      [genFlags.legendary, '전설', 'legendary'],
      [genFlags.mythical, '환상', 'mythical'],
      [genFlags.ultraBeast, '울트라비스트', 'ultrabeast'],
      [genFlags.shadow, '그림자', 'shadow'],
      [genFlags.dynamax, '다이맥스', 'dynamax'],
      [genFlags.gigantamax, '거다이맥스', 'gigantamax'],
      [genFlags.traded, '교환', 'traded'],
      [genFlags.lucky, '반짝반짝', 'lucky'],
    ];

    for (const [enabled, koTerm, enTerm] of flagTokens) {
      if (enabled) parts.push(searchLang === 'ko' ? koTerm : enTerm);
    }

    return parts.join('&');
  }, [searchLang, genTypes, genMoveTypes, genIv, genCpMin, genCpMax, genFlags]);

  // Boss-specific counter search string separating Move Type (@)
  const bossCounterSearchString = useMemo(() => {
    if (!countersData || countersData.recommendedAttackTypes.length === 0) return '';
    const moveTokens = countersData.recommendedAttackTypes.slice(0, 4).map((t) => {
      const meta = POKEMON_TYPES.find((x) => x.key === t);
      const term = searchLang === 'ko' ? meta?.searchKo || t : meta?.searchEn || t.toLowerCase();
      return `@${term}`;
    });
    const ivFilter = searchLang === 'ko' ? '3*,4*' : '3*,4*';
    return `${moveTokens.join(',')}&${ivFilter}`;
  }, [countersData, searchLang]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 pt-24 pb-24 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            레이드 공략 &amp; 검색식 생성기
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            검증된 기술 성능 기반 카운터 TOP 10, 인원 클리어 추정 분석, 보관함용 검색식을 한 번에 제공합니다.
          </p>
        </div>

        {/* Sub-Navigation */}
        <div className="inline-flex p-1 rounded-2xl bg-white/5 border border-white/10 self-start">
          {[
            { key: 'counters', label: '보스 · 카운터 TOP 10', icon: Swords },
            { key: 'analyzer', label: '인원 · 클리어 분석', icon: Users },
            { key: 'searchString', label: '검색식 생성기', icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubTab(tab.key as RaidSubTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  active ? 'bg-purple-600 text-white' : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Boss Selector & Live Raids Bar */}
      <section className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={bossQuery}
              onChange={(e) => setBossQuery(e.target.value)}
              placeholder="공략할 레이드 보스 이름 검색 (예: 뮤츠, 레쿠쟈, ㅂㅋ)..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-400"
            />
            {bossMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-30 rounded-2xl liquid-glass-elevated p-2 space-y-1">
                {bossMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedBossId(m.id);
                      setBossQuery('');
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-white/10 text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <PokemonArtwork
                        src={m.imageUrl}
                        alt={m.nameKo}
                        id={m.id}
                        className="w-8 h-8 object-contain"
                      />
                      <span className="text-sm font-medium text-white">{m.nameKo}</span>
                      <span className="text-xs text-zinc-400">{m.nameEn}</span>
                    </div>
                    <div className="flex gap-1">
                      {m.types.map((t) => (
                        <TypeBadge key={t} type={t} size="xs" />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="text-xs text-zinc-400">현재 로테이션 레이드 보스 빠른 선택</div>
        </div>

        {/* Current Raids Quick Chips */}
        {currentRaids.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {currentRaids
              .filter((b) => b.tier === '5' || b.tier === 'mega' || b.tier === 'mega_legendary' || b.tier === '6' || b.tier === '3')
              .slice(0, 12)
              .map((boss) => {
                const active = boss.id === selectedBossId;
                return (
                  <button
                    key={`${boss.id}-${boss.tier}`}
                    type="button"
                    onClick={() => {
                      setSelectedBossId(boss.id);
                      setRaidTier(boss.tier);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left shrink-0 transition-colors ${
                      active
                        ? 'bg-purple-600/30 border-purple-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    <PokemonArtwork
                      src={boss.imageUrl}
                      alt={boss.nameKo}
                      id={boss.id}
                      className="w-7 h-7 object-contain"
                    />
                    <div>
                      <div className="text-xs font-medium whitespace-nowrap">{boss.nameKo}</div>
                      <div className="text-[10px] text-zinc-400 whitespace-nowrap">{boss.tierLabelKo}</div>
                    </div>
                  </button>
                );
              })}
          </div>
        )}
      </section>

      {/* TAB 1: Boss Details & Top 10 Counters */}
      {subTab === 'counters' && (
        <div className="space-y-6">
          {countersLoading ? (
            <div className="liquid-glass rounded-3xl p-8 h-64 animate-pulse" />
          ) : countersError ? (
            <div className="liquid-glass rounded-3xl p-8 text-center space-y-3">
              <AlertCircle className="w-7 h-7 text-rose-400 mx-auto" />
              <div className="text-sm text-white">{countersError}</div>
              <button
                type="button"
                onClick={() => loadCounters(selectedBossId)}
                className="h-9 px-4 rounded-xl bg-purple-600 text-xs text-white"
              >
                다시 시도
              </button>
            </div>
          ) : (
            countersData && (
              <>
                {/* Boss Summary Card */}
                <section className="liquid-glass rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-4 flex items-center gap-5">
                    <PokemonArtwork
                      src={countersData.boss.imageUrl}
                      alt={countersData.boss.nameKo}
                      id={countersData.boss.id}
                      className="w-24 h-24 sm:w-28 sm:h-28 object-contain shrink-0"
                    />
                    <div>
                      <div className="text-xs text-zinc-400 font-mono-num">
                        #{String(countersData.boss.id).padStart(4, '0')}
                        {activeBossEntry ? ` · ${activeBossEntry.tierLabelKo}` : ''}
                      </div>
                      <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                        {countersData.boss.nameKo}
                      </h2>
                      <div className="text-xs text-zinc-400 mb-2">{countersData.boss.nameEn}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {countersData.boss.types.map((t) => (
                          <TypeBadge key={t} type={t} size="sm" />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <div className="text-xs font-medium text-zinc-400">보스 약점 및 추천 공격 타입</div>
                    <div className="flex flex-wrap gap-2">
                      {countersData.weaknesses.doubleWeak.map((t) => (
                        <div
                          key={t}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/15 border border-rose-400/40 pr-2"
                        >
                          <TypeBadge type={t} size="xs" />
                          <span className="font-mono-num text-[11px] font-semibold text-rose-200">
                            2.56×
                          </span>
                        </div>
                      ))}
                      {countersData.weaknesses.weak.map((t) => (
                        <div
                          key={t}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/[0.06] border border-rose-400/20 pr-2"
                        >
                          <TypeBadge type={t} size="xs" />
                          <span className="font-mono-num text-[11px] text-rose-300">1.6×</span>
                        </div>
                      ))}
                    </div>
                    {activeBossEntry && (
                      <div className="text-xs text-zinc-400 space-y-1">
                        {activeBossEntry.maxUnboostedCp && (
                          <div className="font-mono-num">
                            100% 개체값 CP: Lv.20 {activeBossEntry.maxUnboostedCp} · 날씨부스트 Lv.25{' '}
                            {activeBossEntry.maxBoostedCp}
                          </div>
                        )}
                        {activeBossEntry.boostedWeather.length > 0 && (
                          <div>
                            부스트 날씨:{' '}
                            {activeBossEntry.boostedWeather.map((w) => WEATHER_KO[w] || w).join(', ')}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-3 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectPokemon(countersData.boss.id)}
                      className="h-10 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-white"
                    >
                      보스 상세 도감 보기
                    </button>
                    {bossCounterSearchString && (
                      <button
                        type="button"
                        onClick={() => handleCopy(bossCounterSearchString, 'boss-counter-str')}
                        className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5"
                      >
                        {copiedId === 'boss-counter-str' ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>카운터 검색식 복사됨</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>카운터 검색식 복사</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </section>

                {/* Top 10 Counters */}
                <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-white">
                        추천 카운터 TOP 10
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">
                        실제 기술 위력·지속시간·에너지·자속(1.2×)·상성 배율 및 보스 방어력 기준 산출 (ER 순)
                      </p>
                    </div>

                    <div className="inline-flex p-1 rounded-xl bg-white/5 border border-white/10 self-start">
                      {[
                        { key: 'all', label: '전체' },
                        { key: 'normal', label: '일반' },
                        { key: 'mega', label: '메가·원시' },
                        { key: 'shadow', label: '그림자' },
                      ].map((v) => (
                        <button
                          key={v.key}
                          type="button"
                          onClick={() => setCounterVariantFilter(v.key as typeof counterVariantFilter)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            counterVariantFilter === v.key
                              ? 'bg-purple-600 text-white'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredTop10Counters.length === 0 ? (
                    <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-6 text-sm text-zinc-400">
                      해당 조건에서 검증된 카운터 데이터가 부족합니다.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-white/10 text-xs text-zinc-400">
                            <th className="py-3 pr-3 font-medium">순위</th>
                            <th className="py-3 pr-4 font-medium">포켓몬</th>
                            <th className="py-3 pr-4 font-medium">형태</th>
                            <th className="py-3 pr-4 font-medium">추천 기술 조합</th>
                            <th className="py-3 px-3 text-right font-medium">DPS</th>
                            <th className="py-3 px-3 text-right font-medium">TDO</th>
                            <th className="py-3 pl-3 font-medium">공략 지표</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {filteredTop10Counters.map((c, idx) => (
                            <tr
                              key={`${c.id}-${c.variant}-${c.nameEn}-${idx}`}
                              onClick={() => onSelectPokemon(c.id)}
                              className="hover:bg-white/[0.04] cursor-pointer transition-colors"
                            >
                              <td className="py-3 pr-3 font-mono-num text-zinc-400">{idx + 1}</td>
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-3">
                                  <PokemonArtwork
                                    src={c.imageUrl}
                                    alt={c.nameKo}
                                    id={c.id}
                                    className="w-10 h-10 object-contain shrink-0"
                                  />
                                  <div>
                                    <div className="font-semibold text-white">{c.nameKo}</div>
                                    <div className="text-xs text-zinc-400">{c.nameEn}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 pr-4 text-xs text-zinc-300 whitespace-nowrap">
                                {c.variantLabelKo}
                              </td>
                              <td className="py-3 pr-4">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                  <TypeBadge type={c.fastType} size="xs" />
                                  <span className="text-zinc-200">{c.fastMoveKo}</span>
                                  <span className="text-zinc-500">+</span>
                                  <TypeBadge type={c.chargedType} size="xs" />
                                  <span className="text-white font-medium">{c.chargedMoveKo}</span>
                                  {(c.fastLegacy || c.chargedLegacy) && (
                                    <span className="text-[11px] text-amber-300">레거시</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num font-semibold text-purple-200">
                                {c.dps.toFixed(1)}
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num text-zinc-200">
                                {c.tdo.toFixed(1)}
                              </td>
                              <td className="py-3 pl-3 text-xs text-zinc-300 whitespace-nowrap">
                                {c.performanceNote} ({c.effectivenessMultiplier}×)
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )
          )}
        </div>
      )}

      {/* TAB 2: Raid Party & Clear Possibility Analyzer */}
      {subTab === 'analyzer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Panel */}
          <section className="lg:col-span-6 liquid-glass rounded-3xl p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">레이드 조건 및 파티 입력</h2>
              <p className="text-xs text-zinc-400 mt-1">
                선택된 보스: <strong className="text-white">{countersData?.boss.nameKo || '로딩 중'}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400">레이드 난이도 (성급)</label>
                <select
                  value={raidTier}
                  onChange={(e) => setRaidTier(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#171124] border border-white/12 text-sm text-white"
                >
                  <option value="1">1성 레이드 (180초)</option>
                  <option value="3">3성 레이드 (180초)</option>
                  <option value="mega">4성 / 메가 레이드 (300초)</option>
                  <option value="5">5성 전설 레이드 (300초)</option>
                  <option value="6">6성 원시/엘리트 레이드 (300초)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400">참여 인원 수 (명)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={trainers}
                  onChange={(e) => setTrainers(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  className="w-full h-11 px-3.5 rounded-xl bg-white/5 border border-white/12 text-sm text-white font-mono-num"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400">프렌드 공격력 보너스</label>
                <select
                  value={friendshipLevel}
                  onChange={(e) => setFriendshipLevel(e.target.value as typeof friendshipLevel)}
                  className="w-full h-11 px-3 rounded-xl bg-[#171124] border border-white/12 text-sm text-white"
                >
                  <option value="none">없음 (솔로 / 0%)</option>
                  <option value="good">굿 프렌드 (+3%)</option>
                  <option value="great">그레이트 프렌드 (+5%)</option>
                  <option value="ultra">울트라 프렌드 (+7%)</option>
                  <option value="best">베스트 프렌드 (+10%)</option>
                </select>
              </div>

              <div className="flex flex-col justify-end gap-2.5 pb-1">
                <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={weatherBoost}
                    onChange={(e) => setWeatherBoost(e.target.checked)}
                    className="accent-purple-500 w-4 h-4"
                  />
                  <span>공격 기술 날씨 부스트 (+20%)</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={megaBonus}
                    onChange={(e) => setMegaBonus(e.target.checked)}
                    className="accent-purple-500 w-4 h-4"
                  />
                  <span>메가진화 아군 부스트 적용</span>
                </label>
              </div>
            </div>

            {/* Party Builder */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  보유 포켓몬 파티 ({party.length}/6)
                </span>
                {collection.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const imported: RaidPartyMemberInput[] = collection.slice(0, 6).map((c) => ({
                        pokemonId: c.pokemonId,
                        nameKo: c.nameKo,
                        cp: c.cp,
                        level: c.level,
                        fastMove: c.fastMove,
                        chargedMove: c.chargedMove,
                        variant: c.specialForm === '그림자' ? 'shadow' : c.specialForm === '메가' ? 'mega' : 'normal',
                      }));
                      setParty(imported);
                    }}
                    className="text-xs text-purple-300 hover:text-purple-200"
                  >
                    내 컬렉션에서 가져오기
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6 relative">
                  <input
                    type="text"
                    value={partyAddQuery}
                    onChange={(e) => setPartyAddQuery(e.target.value)}
                    placeholder="파티에 추가할 포켓몬 검색..."
                    className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-zinc-500"
                  />
                  {partyAddMatches.length > 0 && (
                    <div className="absolute left-0 right-0 top-11 z-30 rounded-xl liquid-glass-elevated p-1.5 space-y-1">
                      {partyAddMatches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (party.length < 6) {
                              setParty((prev) => [
                                ...prev,
                                {
                                  pokemonId: m.id,
                                  nameKo: m.nameKo,
                                  cp: partyAddCp,
                                  variant: partyAddVariant,
                                },
                              ]);
                            }
                            setPartyAddQuery('');
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-white"
                        >
                          <span>{m.nameKo}</span>
                          <Plus className="w-3.5 h-3.5 text-purple-300" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <input
                  type="number"
                  value={partyAddCp}
                  onChange={(e) => setPartyAddCp(Number(e.target.value) || 2500)}
                  placeholder="CP"
                  className="sm:col-span-3 h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white font-mono-num"
                />

                <select
                  value={partyAddVariant}
                  onChange={(e) => setPartyAddVariant(e.target.value as typeof partyAddVariant)}
                  className="sm:col-span-3 h-10 px-2 rounded-xl bg-[#171124] border border-white/10 text-xs text-white"
                >
                  <option value="normal">일반</option>
                  <option value="shadow">그림자</option>
                  <option value="mega">메가</option>
                </select>
              </div>

              {party.length > 0 && (
                <div className="space-y-1.5">
                  {party.map((member, idx) => (
                    <div
                      key={`${member.pokemonId}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-xs"
                    >
                      <span className="text-white font-medium">
                        {member.nameKo || `#${member.pokemonId}`} · CP {member.cp || '미입력'} (
                        {member.variant === 'shadow' ? '그림자' : member.variant === 'mega' ? '메가' : '일반'})
                      </span>
                      <button
                        type="button"
                        onClick={() => setParty((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="파티에서 제거"
                        className="text-zinc-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={analyzing}
              className="w-full h-12 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {analyzing ? '클리어 가능성 계산 중...' : '예상 클리어 가능성 분석하기'}
            </button>
          </section>

          {/* Analysis Result Panel */}
          <section className="lg:col-span-6 liquid-glass rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-xl font-semibold text-white">분석 결과 (조건부 추정치)</h2>

            {!analysisResult ? (
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-8 text-sm text-zinc-400 leading-relaxed">
                왼쪽에서 보스 난이도, 참여 인원, 보너스 조건 및 보유 포켓몬 파티를 입력한 뒤 분석 버튼을 눌러 주세요.
              </div>
            ) : !analysisResult.analyzable ? (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-6 space-y-2">
                <div className="font-semibold text-amber-200">{analysisResult.clearVerdict}</div>
                <p className="text-sm text-zinc-300">{analysisResult.reasonIfUnavailable}</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-2xl bg-white/[0.04] border border-purple-400/30 p-5 space-y-2">
                  <div className="text-xs text-zinc-400">
                    {analysisResult.bossNameKo} · {analysisResult.tierLabelKo}
                  </div>
                  <div className="text-2xl font-display font-semibold text-white">
                    {analysisResult.clearVerdict}
                  </div>
                  <div className="text-sm text-purple-200">{analysisResult.estimatedClearProbability}</div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                    <div className="text-[11px] text-zinc-400">예상 소요 시간</div>
                    <div className="font-mono-num text-xl font-semibold text-white mt-1">
                      {analysisResult.estimatedTimeSec}초
                    </div>
                    <div className="font-mono-num text-[11px] text-zinc-400">
                      제한 {analysisResult.raidTimerSec}초
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                    <div className="text-[11px] text-zinc-400">추정 파티 합산 DPS</div>
                    <div className="font-mono-num text-xl font-semibold text-purple-200 mt-1">
                      {analysisResult.totalEstimatedDps}
                    </div>
                    <div className="font-mono-num text-[11px] text-zinc-400">
                      요구 {analysisResult.requiredDps}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 col-span-2 sm:col-span-1">
                    <div className="text-[11px] text-zinc-400">전력 보강 여부</div>
                    <div
                      className={`text-sm font-semibold mt-1.5 ${
                        analysisResult.needsReinforcement ? 'text-amber-300' : 'text-emerald-300'
                      }`}
                    >
                      {analysisResult.needsReinforcement ? '보강 권장' : '현 전력 충분'}
                    </div>
                  </div>
                </div>

                {analysisResult.recommendedParty.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-zinc-300">추천 배틀 파티 (상위 6종)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {analysisResult.recommendedParty.map((rec, i) => (
                        <div
                          key={`${rec.id}-${rec.variant}-${i}`}
                          className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex items-center gap-2.5"
                        >
                          <PokemonArtwork
                            src={rec.imageUrl}
                            alt={rec.nameKo}
                            id={rec.id}
                            className="w-9 h-9 object-contain shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{rec.nameKo}</div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {rec.fastMoveKo}+{rec.chargedMoveKo}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-xs text-zinc-400 leading-relaxed">{analysisResult.assumptionsNote}</p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: PoGO Search String Generator */}
      {subTab === 'searchString' && (
        <div className="space-y-6">
          {/* Generated Output */}
          <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">포켓몬 GO 검색식 생성기</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  게임 내 포켓몬 보관함 검색창에 붙여넣어 조건에 맞는 포켓몬만 즉시 필터링할 수 있습니다.
                </p>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-white/5 border border-white/10 self-start">
                <button
                  type="button"
                  onClick={() => setSearchLang('ko')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    searchLang === 'ko' ? 'bg-purple-600 text-white' : 'text-zinc-400'
                  }`}
                >
                  한국어 앱
                </button>
                <button
                  type="button"
                  onClick={() => setSearchLang('en')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    searchLang === 'en' ? 'bg-purple-600 text-white' : 'text-zinc-400'
                  }`}
                >
                  영문 앱
                </button>
              </div>
            </div>

            {/* Output Box */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 rounded-2xl bg-[#090711] border border-purple-400/35 p-4">
              <code className="flex-1 font-mono-num text-sm text-purple-200 break-all">
                {generatedSearchString || '아래에서 조건을 선택하면 공식 검색식이 자동 생성됩니다.'}
              </code>
              <button
                type="button"
                disabled={!generatedSearchString}
                onClick={() => handleCopy(generatedSearchString, 'custom-str')}
                className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                {copiedId === 'custom-str' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>복사 완료</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>복사</span>
                  </>
                )}
              </button>
            </div>

            {/* Raid Boss Preset Search String */}
            {countersData && bossCounterSearchString && (
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-fuchsia-300">
                    {countersData.boss.nameKo} 레이드 맞춤 카운터 기술 검색식 (기술 타입 @ 구분 적용)
                  </div>
                  <code className="font-mono-num text-xs text-zinc-200 mt-1 block">
                    {bossCounterSearchString}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(bossCounterSearchString, 'preset-raid-str')}
                  className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white inline-flex items-center gap-1.5 shrink-0"
                >
                  {copiedId === 'preset-raid-str' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>복사</span>
                </button>
              </div>
            )}
          </section>

          {/* Builder Controls */}
          <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
            {/* Pokemon Type vs Move Type */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-300">포켓몬 자체 타입</div>
                <div className="flex flex-wrap gap-1.5">
                  {POKEMON_TYPES.map((t) => {
                    const active = genTypes.includes(t.key);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() =>
                          setGenTypes((prev) =>
                            prev.includes(t.key) ? prev.filter((x) => x !== t.key) : [...prev, t.key]
                          )
                        }
                        className={`h-8 px-2.5 rounded-lg text-xs border transition-colors ${
                          active
                            ? 'bg-purple-600/35 border-purple-400 text-white'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        {t.ko}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-300">보유 공격 기술 타입 (@문법 분리 적용)</div>
                <div className="flex flex-wrap gap-1.5">
                  {POKEMON_TYPES.map((t) => {
                    const active = genMoveTypes.includes(t.key);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() =>
                          setGenMoveTypes((prev) =>
                            prev.includes(t.key) ? prev.filter((x) => x !== t.key) : [...prev, t.key]
                          )
                        }
                        className={`h-8 px-2.5 rounded-lg text-xs border transition-colors ${
                          active
                            ? 'bg-fuchsia-600/35 border-fuchsia-400 text-white'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        @{t.ko}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* IV & CP Range */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-300">개체값(IV) 등급</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { code: '4*', label: '4* (100%)' },
                    { code: '3*', label: '3* (82~98%)' },
                    { code: '2*', label: '2*' },
                    { code: '1*', label: '1*' },
                    { code: '0*', label: '0*' },
                    { code: searchLang === 'ko' ? '공격4' : '4attack', label: '공격 15' },
                    { code: searchLang === 'ko' ? '방어4' : '4defense', label: '방어 15' },
                    { code: searchLang === 'ko' ? 'hp4' : '4hp', label: '체력 15' },
                  ].map((iv) => {
                    const active = genIv.includes(iv.code);
                    return (
                      <button
                        key={iv.code}
                        type="button"
                        onClick={() =>
                          setGenIv((prev) =>
                            prev.includes(iv.code) ? prev.filter((x) => x !== iv.code) : [...prev, iv.code]
                          )
                        }
                        className={`h-8 px-3 rounded-lg text-xs border ${
                          active
                            ? 'bg-purple-600/35 border-purple-400 text-white'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        {iv.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-300">CP 범위</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={genCpMin}
                    onChange={(e) => setGenCpMin(e.target.value)}
                    placeholder="최소 CP (예: 1500)"
                    className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white font-mono-num"
                  />
                  <span className="text-zinc-500">~</span>
                  <input
                    type="number"
                    value={genCpMax}
                    onChange={(e) => setGenCpMax(e.target.value)}
                    placeholder="최대 CP (예: 2500)"
                    className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white font-mono-num"
                  />
                </div>
              </div>
            </div>

            {/* Special Flags */}
            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <div className="text-xs font-medium text-zinc-300">특수 조건</div>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'legendary', label: '전설' },
                  { key: 'mythical', label: '환상' },
                  { key: 'ultraBeast', label: '울트라비스트' },
                  { key: 'shadow', label: '그림자' },
                  { key: 'dynamax', label: '다이맥스' },
                  { key: 'gigantamax', label: '거다이맥스' },
                  { key: 'traded', label: '교환됨' },
                  { key: 'lucky', label: '반짝반짝' },
                ].map((flag) => {
                  const k = flag.key as keyof typeof genFlags;
                  const active = genFlags[k];
                  return (
                    <button
                      key={flag.key}
                      type="button"
                      onClick={() => setGenFlags((prev) => ({ ...prev, [k]: !prev[k] }))}
                      className={`h-8 px-3 rounded-lg text-xs border ${
                        active
                          ? 'bg-purple-600/35 border-purple-400 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300'
                      }`}
                    >
                      {flag.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
