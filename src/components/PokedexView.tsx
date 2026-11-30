import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  Star,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { PokemonSummary, PokemonTypeKey, PokedexMeta } from '../types/pokemon.ts';
import { POKEMON_TYPES, TYPE_META_MAP } from '../lib/pogoTypes.ts';
import { matchesKoreanQuery } from '../lib/koreanSearch.ts';
import { PokemonArtwork } from './PokemonArtwork.tsx';
import { TypeBadge } from './TypeBadge.tsx';

export type SortKey = 'id' | 'name' | 'cp' | 'attack' | 'defense' | 'stamina' | 'raid';

interface PokedexViewProps {
  pokemon: PokemonSummary[];
  meta: PokedexMeta | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  favorites: Set<number>;
  onToggleFavorite: (id: number) => void;
  onSelectPokemon: (id: number) => void;
  initialQuery?: string;
}

const PAGE_SIZE = 36;

export const PokedexView: React.FC<PokedexViewProps> = ({
  pokemon,
  meta,
  loading,
  error,
  onRetry,
  favorites,
  onToggleFavorite,
  onSelectPokemon,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [selectedTypes, setSelectedTypes] = useState<PokemonTypeKey[]>([]);
  const [selectedGens, setSelectedGens] = useState<number[]>([]);
  const [minCp, setMinCp] = useState<number>(0);

  const [onlyLegendary, setOnlyLegendary] = useState(false);
  const [onlyMythic, setOnlyMythic] = useState(false);
  const [onlyUltraBeast, setOnlyUltraBeast] = useState(false);
  const [onlyMega, setOnlyMega] = useState(false);
  const [onlyDynamax, setOnlyDynamax] = useState(false);
  const [onlyGigantamax, setOnlyGigantamax] = useState(false);
  const [onlyShadow, setOnlyShadow] = useState(false);
  const [releasedFilter, setReleasedFilter] = useState<'all' | 'released' | 'unreleased'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [sortBy, setSortBy] = useState<SortKey>('id');
  const [page, setPage] = useState(1);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowAutocomplete(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleType = (t: PokemonTypeKey) => {
    setPage(1);
    setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const toggleGen = (g: number) => {
    setPage(1);
    setSelectedGens((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const resetFilters = () => {
    setQuery('');
    setSelectedTypes([]);
    setSelectedGens([]);
    setMinCp(0);
    setOnlyLegendary(false);
    setOnlyMythic(false);
    setOnlyUltraBeast(false);
    setOnlyMega(false);
    setOnlyDynamax(false);
    setOnlyGigantamax(false);
    setOnlyShadow(false);
    setReleasedFilter('all');
    setOnlyFavorites(false);
    setSortBy('id');
    setPage(1);
  };

  const activeFilterCount =
    selectedTypes.length +
    selectedGens.length +
    (minCp > 0 ? 1 : 0) +
    (onlyLegendary ? 1 : 0) +
    (onlyMythic ? 1 : 0) +
    (onlyUltraBeast ? 1 : 0) +
    (onlyMega ? 1 : 0) +
    (onlyDynamax ? 1 : 0) +
    (onlyGigantamax ? 1 : 0) +
    (onlyShadow ? 1 : 0) +
    (releasedFilter !== 'all' ? 1 : 0) +
    (onlyFavorites ? 1 : 0);

  const autocompleteMatches = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const numQ = Number(q.replace('#', ''));
    return pokemon
      .filter((p) => {
        if (!Number.isNaN(numQ) && numQ > 0 && String(p.id).includes(String(numQ))) return true;
        if (matchesKoreanQuery(p.nameKo, q)) return true;
        if (p.nameEn.toLowerCase().includes(q.toLowerCase())) return true;
        return false;
      })
      .slice(0, 6);
  }, [pokemon, query]);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim();
    const numQ = Number(q.replace('#', ''));

    const filtered = pokemon.filter((p) => {
      if (q) {
        const directId = !Number.isNaN(numQ) && numQ > 0 && String(p.id).includes(String(numQ));
        const directKo = matchesKoreanQuery(p.nameKo, q);
        const directEn = p.nameEn.toLowerCase().includes(q.toLowerCase());
        const familyMatch = p.evolutionFamilyNames.some(
          (fn) => matchesKoreanQuery(fn, q) || fn.toLowerCase().includes(q.toLowerCase())
        );
        if (!directId && !directKo && !directEn && !familyMatch) return false;
      }

      if (selectedTypes.length > 0 && !selectedTypes.every((t) => p.types.includes(t))) {
        return false;
      }
      if (selectedGens.length > 0 && !selectedGens.includes(p.generation)) {
        return false;
      }
      if (minCp > 0 && (p.maxCp40 || 0) < minCp) {
        return false;
      }
      if (onlyLegendary && p.rarity !== 'Legendary') return false;
      if (onlyMythic && p.rarity !== 'Mythic') return false;
      if (onlyUltraBeast && p.rarity !== 'Ultra beast') return false;
      if (onlyMega && !p.hasMega) return false;
      if (onlyDynamax && !p.hasDynamax) return false;
      if (onlyGigantamax && !p.hasGigantamax) return false;
      if (onlyShadow && !p.hasShadow) return false;
      if (releasedFilter === 'released' && !p.isReleased) return false;
      if (releasedFilter === 'unreleased' && p.isReleased) return false;
      if (onlyFavorites && !favorites.has(p.id)) return false;

      return true;
    });

    const sorted = filtered.slice();
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.nameKo.localeCompare(b.nameKo, 'ko');
        case 'cp':
          return (b.maxCp50 || 0) - (a.maxCp50 || 0);
        case 'attack':
          return (b.baseAttack || 0) - (a.baseAttack || 0);
        case 'defense':
          return (b.baseDefense || 0) - (a.baseDefense || 0);
        case 'stamina':
          return (b.baseStamina || 0) - (a.baseStamina || 0);
        case 'raid':
          return b.raidScore - a.raidScore;
        case 'id':
        default:
          return a.id - b.id;
      }
    });

    return sorted;
  }, [
    pokemon,
    query,
    selectedTypes,
    selectedGens,
    minCp,
    onlyLegendary,
    onlyMythic,
    onlyUltraBeast,
    onlyMega,
    onlyDynamax,
    onlyGigantamax,
    onlyShadow,
    releasedFilter,
    onlyFavorites,
    favorites,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredAndSorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 pt-24 pb-24 space-y-6">
      {/* Header & Source Attribution */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            포켓몬 통합 도감
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            한글·영문·도감번호·초성·진화 계열 검색과 포켓몬 GO 전용 능력치 및 형태 필터를 제공합니다.
          </p>
        </div>
        {meta && (
          <div className="text-xs text-zinc-400 flex flex-wrap items-center gap-2">
            <span>출처: {meta.source}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              출시 {meta.releasedCount.toLocaleString()} / 전체 {meta.totalCount.toLocaleString()}종
            </span>
          </div>
        )}
      </div>

      {/* Search & Controls Bar */}
      <div className="liquid-glass rounded-2xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search input with autocomplete */}
          <div ref={searchContainerRef} className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
                setShowAutocomplete(true);
              }}
              onFocus={() => setShowAutocomplete(true)}
              placeholder="포켓몬 이름, 영문명, 번호(#150), 초성(ㅁㅊ), 진화 전후 이름 검색..."
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-400/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {showAutocomplete && autocompleteMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-30 rounded-2xl liquid-glass-elevated p-2 space-y-1">
                {autocompleteMatches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setShowAutocomplete(false);
                      onSelectPokemon(item.id);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-white/10 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PokemonArtwork
                        src={item.imageUrl}
                        alt={item.nameKo}
                        id={item.id}
                        className="w-9 h-9 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {item.nameKo}{' '}
                          <span className="text-xs text-zinc-400 font-normal">({item.nameEn})</span>
                        </div>
                        <div className="text-xs text-zinc-400 font-mono-num">
                          #{String(item.id).padStart(4, '0')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.types.map((t) => (
                        <TypeBadge key={t} type={t} size="xs" />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sort & Filter Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <select
              aria-label="정렬 기준"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortKey);
                setPage(1);
              }}
              className="h-11 px-3.5 rounded-xl bg-[#171124] border border-white/12 text-sm text-zinc-100 focus:outline-none focus:border-purple-400"
            >
              <option value="id">도감 번호순</option>
              <option value="name">이름순 (가나다)</option>
              <option value="cp">최대 CP순 (Lv.50)</option>
              <option value="raid">레이드 성능순</option>
              <option value="attack">기본 공격력순</option>
              <option value="defense">기본 방어력순</option>
              <option value="stamina">기본 체력순</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`h-11 px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                showFilters || activeFilterCount > 0
                  ? 'bg-purple-600/25 border-purple-400/50 text-purple-100'
                  : 'bg-white/5 border-white/12 text-zinc-200 hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>필터</span>
              {activeFilterCount > 0 && (
                <span className="font-mono-num text-xs text-purple-200">({activeFilterCount})</span>
              )}
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                aria-label="필터 초기화"
                className="h-11 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white inline-flex items-center gap-1.5 text-sm shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">초기화</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Multi-Filter Panel */}
        {showFilters && (
          <div className="pt-4 border-t border-white/10 space-y-5">
            {/* Special & Form Filters */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-zinc-400">특수 분류 · 진화 형태 · 상태</div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: '즐겨찾기', active: onlyFavorites, toggle: () => setOnlyFavorites((v) => !v) },
                  { label: '전설의 포켓몬', active: onlyLegendary, toggle: () => setOnlyLegendary((v) => !v) },
                  { label: '환상의 포켓몬', active: onlyMythic, toggle: () => setOnlyMythic((v) => !v) },
                  { label: '울트라비스트', active: onlyUltraBeast, toggle: () => setOnlyUltraBeast((v) => !v) },
                  { label: '메가진화', active: onlyMega, toggle: () => setOnlyMega((v) => !v) },
                  { label: '다이맥스', active: onlyDynamax, toggle: () => setOnlyDynamax((v) => !v) },
                  { label: '거다이맥스', active: onlyGigantamax, toggle: () => setOnlyGigantamax((v) => !v) },
                  { label: '그림자 포켓몬', active: onlyShadow, toggle: () => setOnlyShadow((v) => !v) },
                ].map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => {
                      f.toggle();
                      setPage(1);
                    }}
                    className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      f.active
                        ? 'bg-purple-500/30 border-purple-400/60 text-white'
                        : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Release Status & Min CP */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-zinc-400">포켓몬 GO 출시 여부</div>
                <div className="inline-flex p-1 rounded-xl bg-white/5 border border-white/10">
                  {[
                    { key: 'all', label: '전체' },
                    { key: 'released', label: '출시됨' },
                    { key: 'unreleased', label: '미출시' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setReleasedFilter(opt.key as 'all' | 'released' | 'unreleased');
                        setPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        releasedFilter === opt.key
                          ? 'bg-purple-600 text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-400">최소 최대 CP (Lv.40 기준)</span>
                  <span className="font-mono-num text-purple-300">
                    {minCp > 0 ? `${minCp.toLocaleString()} CP 이상` : '제한 없음'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4000}
                  step={250}
                  value={minCp}
                  onChange={(e) => {
                    setMinCp(Number(e.target.value));
                    setPage(1);
                  }}
                  className="w-full accent-purple-500"
                />
              </div>
            </div>

            {/* Generations */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-zinc-400">세대 (다중 선택)</div>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((gen) => {
                  const active = selectedGens.includes(gen);
                  return (
                    <button
                      key={gen}
                      type="button"
                      onClick={() => toggleGen(gen)}
                      className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-purple-500/30 border-purple-400/60 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {gen}세대
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 18 Types */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-zinc-400">타입 (최대 2개 이상 교차 필터 가능)</div>
              <div className="flex flex-wrap gap-1.5">
                {POKEMON_TYPES.map((t) => {
                  const active = selectedTypes.includes(t.key);
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => toggleType(t.key)}
                      className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                        active
                          ? 'text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                      style={
                        active
                          ? { backgroundColor: t.bgTint, borderColor: t.hex }
                          : undefined
                      }
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: t.hex }}
                        aria-hidden="true"
                      />
                      <span>{t.ko}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Count */}
      {!loading && !error && (
        <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
          <span>
            검색 결과 <strong className="text-zinc-200 font-mono-num">{filteredAndSorted.length.toLocaleString()}</strong>종
          </span>
          <span className="font-mono-num">
            {safePage} / {totalPages} 페이지
          </span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="liquid-glass rounded-2xl p-8 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <div className="text-base font-medium text-white">{error}</div>
          <button
            type="button"
            onClick={onRetry}
            className="h-10 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium"
          >
            다시 시도
          </button>
        </div>
      )}

      {/* Skeleton Loading State */}
      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="liquid-glass rounded-2xl p-4 h-60 animate-pulse space-y-3">
              <div className="h-3 w-16 bg-white/10 rounded" />
              <div className="h-24 w-24 mx-auto bg-white/5 rounded-full" />
              <div className="h-4 w-24 bg-white/10 rounded" />
              <div className="h-3 w-20 bg-white/5 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && pageItems.length === 0 && (
        <div className="liquid-glass rounded-2xl p-12 text-center space-y-3">
          <div className="text-base font-medium text-white">조건에 일치하는 포켓몬이 없습니다</div>
          <p className="text-sm text-zinc-400">검색어를 변경하거나 필터를 초기화해 보세요.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-sm text-white"
          >
            필터 초기화
          </button>
        </div>
      )}

      {/* Pokémon Card Grid */}
      {!loading && !error && pageItems.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {pageItems.map((p) => {
            const primaryType = p.types[0] || 'Normal';
            const typeMeta = TYPE_META_MAP[primaryType];
            const isFav = favorites.has(p.id);

            const metaTags: string[] = [];
            if (p.rarity === 'Legendary') metaTags.push('전설');
            else if (p.rarity === 'Mythic') metaTags.push('환상');
            else if (p.rarity === 'Ultra beast') metaTags.push('울트라비스트');
            if (p.hasMega) metaTags.push('메가');
            if (p.hasGigantamax) metaTags.push('거다이');
            else if (p.hasDynamax) metaTags.push('다이맥스');

            return (
              <div
                key={p.id}
                onClick={() => onSelectPokemon(p.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPokemon(p.id);
                  }
                }}
                className="group relative liquid-glass rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 flex flex-col justify-between"
              >
                {/* Hover type-colored aura */}
                <div
                  className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 50% 35%, ${typeMeta.glowRgba} 0%, transparent 70%)`,
                  }}
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  {/* Top metadata row: Dex # + Favorite button */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono-num text-xs text-zinc-400">
                      #{String(p.id).padStart(4, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(p.id);
                      }}
                      aria-label={isFav ? `${p.nameKo} 즐겨찾기 해제` : `${p.nameKo} 즐겨찾기`}
                      className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-amber-300 transition-colors"
                    >
                      <Star
                        className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`}
                      />
                    </button>
                  </div>

                  {/* Artwork */}
                  <div className="h-28 flex items-center justify-center my-1">
                    <PokemonArtwork
                      src={p.imageUrl}
                      alt={p.nameKo}
                      id={p.id}
                      className={`w-24 h-24 object-contain transition-transform duration-200 group-hover:scale-105 ${
                        !p.isReleased ? 'opacity-65 grayscale-[35%]' : ''
                      }`}
                    />
                  </div>

                  {/* Names */}
                  <div className="mt-2">
                    <div className="flex items-baseline justify-between gap-1">
                      <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                        {p.nameKo}
                      </h3>
                      {!p.isReleased && (
                        <span className="text-[11px] text-amber-300/90 shrink-0">미출시</span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 truncate">{p.nameEn}</p>
                  </div>

                  {/* Types */}
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {p.types.map((t) => (
                      <TypeBadge key={t} type={t} size="xs" />
                    ))}
                  </div>
                </div>

                {/* Bottom clean text metadata */}
                <div className="relative z-10 mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                  <span className="truncate">
                    {metaTags.length > 0 ? metaTags.join(' · ') : `${p.generation}세대`}
                  </span>
                  <span className="font-mono-num text-zinc-200 shrink-0">
                    {p.maxCp40 ? `CP ${p.maxCp40.toLocaleString()}` : 'CP 미확인'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="h-10 px-4 rounded-xl liquid-glass text-sm text-zinc-200 disabled:opacity-40 inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>이전</span>
          </button>

          <span className="font-mono-num text-sm text-zinc-300 px-2">
            {safePage} / {totalPages}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="h-10 px-4 rounded-xl liquid-glass text-sm text-zinc-200 disabled:opacity-40 inline-flex items-center gap-1"
          >
            <span>다음</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
