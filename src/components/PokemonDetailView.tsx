import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Star,
  Swords,
  Shield,
  Heart,
  Zap,
  ArrowRight,
  BookmarkPlus,
  AlertCircle,
} from 'lucide-react';
import { PokemonDetail, PokemonFormVariant } from '../types/pokemon.ts';
import { calculateDefenseMatchups, TYPE_META_MAP } from '../lib/pogoTypes.ts';
import { PokemonArtwork } from './PokemonArtwork.tsx';
import { TypeBadge } from './TypeBadge.tsx';

interface PokemonDetailViewProps {
  pokemonId: number;
  isFavorite: boolean;
  onToggleFavorite: (id: number) => void;
  onBack: () => void;
  onSelectPokemon: (id: number) => void;
  onOpenRaidCounters: (id: number) => void;
  onAddToCollection: (detail: PokemonDetail) => void;
}

export const PokemonDetailView: React.FC<PokemonDetailViewProps> = ({
  pokemonId,
  isFavorite,
  onToggleFavorite,
  onBack,
  onSelectPokemon,
  onOpenRaidCounters,
  onAddToCollection,
}) => {
  const [detail, setDetail] = useState<PokemonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFormKey, setSelectedFormKey] = useState<string>('normal');
  const [moveMode, setMoveMode] = useState<'pve' | 'pvp'>('pve');

  const fetchDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/pokedex/${pokemonId}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || '상세 정보를 불러오지 못했습니다.');
      }
      const data: PokemonDetail = await res.json();
      setDetail(data);
      setSelectedFormKey(data.forms[0]?.key || 'normal');
    } catch (err) {
      setError(err instanceof Error ? err.message : '네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [pokemonId]);

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pt-24 pb-24 space-y-6">
        <div className="h-10 w-32 bg-white/5 rounded-xl animate-pulse" />
        <div className="liquid-glass rounded-3xl p-8 h-72 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="liquid-glass rounded-3xl p-6 h-56 animate-pulse" />
          <div className="liquid-glass rounded-3xl p-6 h-56 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pt-24 pb-24">
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-4 rounded-xl liquid-glass text-sm text-zinc-200 inline-flex items-center gap-2 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>도감으로 돌아가기</span>
        </button>
        <div className="liquid-glass rounded-3xl p-10 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <div className="text-base font-medium text-white">{error || '데이터를 찾을 수 없습니다.'}</div>
          <button
            type="button"
            onClick={fetchDetail}
            className="h-10 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm text-white"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  const activeForm: PokemonFormVariant =
    detail.forms.find((f) => f.key === selectedFormKey) || detail.forms[0];

  const matchups = calculateDefenseMatchups(activeForm.types);
  const primaryType = activeForm.types[0] || 'Normal';
  const typeMeta = TYPE_META_MAP[primaryType];

  const statMax = 350;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pt-24 pb-24 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-4 rounded-xl liquid-glass text-sm text-zinc-200 hover:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>도감 목록</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(detail.summary.id)}
            className="h-10 px-4 rounded-xl liquid-glass text-sm text-zinc-200 hover:text-white inline-flex items-center gap-2"
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span>{isFavorite ? '즐겨찾기됨' : '즐겨찾기'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenRaidCounters(detail.summary.id)}
            className="h-10 px-4 rounded-xl liquid-glass text-sm text-zinc-200 hover:text-white inline-flex items-center gap-2"
          >
            <Swords className="w-4 h-4 text-fuchsia-300" />
            <span>보스 공략 보기</span>
          </button>

          <button
            type="button"
            onClick={() => onAddToCollection(detail)}
            className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-medium text-white inline-flex items-center gap-2"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>컬렉션에 등록</span>
          </button>
        </div>
      </div>

      {/* Hero Summary Card */}
      <section className="relative liquid-glass rounded-3xl p-6 sm:p-8 overflow-hidden">
        <div
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl opacity-35 pointer-events-none"
          style={{ backgroundColor: typeMeta.hex }}
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Artwork */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <PokemonArtwork
              src={activeForm.imageUrl}
              alt={detail.summary.nameKo}
              id={detail.summary.id}
              priority
              className="w-52 h-52 sm:w-60 sm:h-60 object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.6)]"
            />
          </div>

          {/* Core Identity & Stats */}
          <div className="lg:col-span-8 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mb-2">
                <span className="font-mono-num">#{String(detail.summary.id).padStart(4, '0')}</span>
                <span aria-hidden="true">·</span>
                <span>{detail.summary.regionKo}</span>
                <span aria-hidden="true">·</span>
                <span>{detail.investment.rarityLabel}</span>
                <span aria-hidden="true">·</span>
                <span className={detail.summary.isReleased ? 'text-emerald-300' : 'text-amber-300'}>
                  {detail.summary.isReleased ? '포켓몬 GO 출시' : '미출시'}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  {detail.summary.nameKo}
                </h1>
                <span className="text-lg text-zinc-400">{detail.summary.nameEn}</span>
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                {activeForm.types.map((t) => (
                  <TypeBadge key={t} type={t} size="md" />
                ))}
              </div>
            </div>

            {detail.descriptionKo && (
              <p className="text-sm text-zinc-300 leading-relaxed">{detail.descriptionKo}</p>
            )}

            {/* Form Tabs */}
            <div className="space-y-2">
              <div className="text-xs text-zinc-400">형태별 비교 (능력치 · 기술 · 활용 가능 콘텐츠)</div>
              <div className="flex flex-wrap gap-2">
                {detail.forms.map((form) => {
                  const active = form.key === activeForm.key;
                  return (
                    <button
                      key={form.key}
                      type="button"
                      onClick={() => setSelectedFormKey(form.key)}
                      className={`h-9 px-3.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-purple-600 border-purple-400 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {form.labelKo}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-purple-200/90 pt-1">{activeForm.availabilityNote}</p>
            </div>

            {/* Max CP & Base Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-white/10">
              <div className="space-y-2">
                <div className="text-xs text-zinc-400">최대 CP (개체값 15/15/15 기준)</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3">
                    <div className="text-[11px] text-zinc-400">레벨 40</div>
                    <div className="font-mono-num text-xl font-semibold text-white mt-0.5">
                      {activeForm.maxCp40 ? activeForm.maxCp40.toLocaleString() : '미확인'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] border border-purple-400/25 px-4 py-3">
                    <div className="text-[11px] text-purple-300">레벨 50 (XL)</div>
                    <div className="font-mono-num text-xl font-semibold text-white mt-0.5">
                      {activeForm.maxCp50 ? activeForm.maxCp50.toLocaleString() : '미확인'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs text-zinc-400">포켓몬 GO 기본 능력치</div>
                {[
                  { label: '공격', value: activeForm.baseAttack, color: 'bg-rose-400', icon: Swords },
                  { label: '방어', value: activeForm.baseDefense, color: 'bg-sky-400', icon: Shield },
                  { label: '체력', value: activeForm.baseStamina, color: 'bg-emerald-400', icon: Heart },
                ].map((stat) => {
                  const pct = stat.value ? Math.min(100, Math.round((stat.value / statMax) * 100)) : 0;
                  return (
                    <div key={stat.label} className="flex items-center gap-3">
                      <span className="text-xs text-zinc-300 w-9 shrink-0">{stat.label}</span>
                      <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${stat.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-xs text-white w-9 text-right">
                        {stat.value ?? '미확인'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Content Usability Summary */}
            <div className="flex flex-wrap gap-4 text-xs text-zinc-300 pt-1">
              <span>일반 레이드: {activeForm.usableInRaids ? '활용 가능' : '제한/미출시'}</span>
              <span aria-hidden="true">·</span>
              <span>맥스배틀: {activeForm.usableInMaxBattles ? '참여 가능' : '참여 불가'}</span>
              <span aria-hidden="true">·</span>
              <span>GO 배틀리그: {activeForm.usableInPvp ? '참여 가능' : '제한'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Weaknesses & Resistances */}
      <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">약점 및 저항 (포켓몬 GO 배율)</h2>
          <p className="text-xs text-zinc-400 mt-1">
            약점은 1.6배 / 2.56배, 저항은 0.625배 / 0.391배 / 0.244배 기준으로 복합 타입 배율을 곱하여 계산합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Weaknesses (Red/Rose) */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-rose-300">약점 (피해 증가)</div>
            {matchups.doubleWeak.length === 0 && matchups.weak.length === 0 ? (
              <p className="text-sm text-zinc-400">약점 타입 없음</p>
            ) : (
              <div className="space-y-3">
                {matchups.doubleWeak.length > 0 && (
                  <div className="rounded-2xl bg-rose-500/12 border border-rose-400/40 p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-rose-200 font-mono-num">
                      이중 약점 · 2.56×
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.doubleWeak.map((w) => (
                        <TypeBadge key={w.type} type={w.type} size="sm" />
                      ))}
                    </div>
                  </div>
                )}

                {matchups.weak.length > 0 && (
                  <div className="rounded-2xl bg-rose-500/[0.06] border border-rose-400/20 p-3.5 space-y-2">
                    <div className="text-xs font-medium text-rose-300 font-mono-num">
                      일반 약점 · 1.6×
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.weak.map((w) => (
                        <TypeBadge key={w.type} type={w.type} size="sm" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Resistances (Teal/Cyan) */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-teal-300">저항 (피해 감소)</div>
            {matchups.tripleResist.length === 0 &&
            matchups.doubleResist.length === 0 &&
            matchups.resist.length === 0 ? (
              <p className="text-sm text-zinc-400">저항 타입 없음</p>
            ) : (
              <div className="space-y-2.5">
                {matchups.tripleResist.length > 0 && (
                  <div className="rounded-2xl bg-teal-500/12 border border-teal-400/35 p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-teal-200 font-mono-num">
                      복합 저항 · 0.244×
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.tripleResist.map((r) => (
                        <TypeBadge key={r.type} type={r.type} size="sm" />
                      ))}
                    </div>
                  </div>
                )}
                {matchups.doubleResist.length > 0 && (
                  <div className="rounded-2xl bg-teal-500/10 border border-teal-400/25 p-3.5 space-y-2">
                    <div className="text-xs font-medium text-teal-200 font-mono-num">
                      이중 저항 / 무효 보정 · 0.391×
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.doubleResist.map((r) => (
                        <TypeBadge key={r.type} type={r.type} size="sm" />
                      ))}
                    </div>
                  </div>
                )}
                {matchups.resist.length > 0 && (
                  <div className="rounded-2xl bg-teal-500/[0.05] border border-teal-400/15 p-3.5 space-y-2">
                    <div className="text-xs font-medium text-teal-300 font-mono-num">
                      일반 저항 · 0.625×
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.resist.map((r) => (
                        <TypeBadge key={r.type} type={r.type} size="sm" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Recommended Moves & Full Moveset (PvE vs PvP Strictly Separated) */}
      <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">추천 기술 및 성능 지표</h2>
            <p className="text-xs text-zinc-400 mt-1">
              레이드(PvE)와 GO 배틀리그(PvP)의 기술 성능 데이터를 엄격히 분리하여 제공합니다.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-white/5 border border-white/10 self-start">
            <button
              type="button"
              onClick={() => setMoveMode('pve')}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                moveMode === 'pve' ? 'bg-purple-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              레이드 (PvE)
            </button>
            <button
              type="button"
              onClick={() => setMoveMode('pvp')}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                moveMode === 'pvp' ? 'bg-purple-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              트레이너 배틀 (PvP)
            </button>
          </div>
        </div>

        {activeForm.fastMoves.length === 0 ? (
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-6 text-sm text-zinc-400">
            현재 확인 가능한 포켓몬 GO 기술 데이터가 없습니다.
          </div>
        ) : moveMode === 'pve' ? (
          <div className="space-y-6">
            {/* Best Raid Combinations */}
            {activeForm.bestRaidPairs.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-medium text-purple-300">레이드 추천 기술 조합 (DPS / TDO 기준)</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-xs text-zinc-400">
                        <th className="py-2.5 pr-4 font-medium">순위</th>
                        <th className="py-2.5 pr-4 font-medium">노말 기술</th>
                        <th className="py-2.5 pr-4 font-medium">스페셜 기술</th>
                        <th className="py-2.5 px-3 text-right font-medium">DPS</th>
                        <th className="py-2.5 px-3 text-right font-medium">TDO</th>
                        <th className="py-2.5 pl-3 text-right font-medium">ER</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {activeForm.bestRaidPairs.map((pair, idx) => (
                        <tr key={`${pair.fastMove}-${pair.chargedMove}`} className="hover:bg-white/[0.03]">
                          <td className="py-3 pr-4 font-mono-num text-zinc-400">{idx + 1}</td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <TypeBadge type={pair.fastType} size="xs" />
                              <span className="text-white font-medium">{pair.fastMoveKo}</span>
                              {pair.fastLegacy && (
                                <span className="text-[11px] text-amber-300">레거시</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <TypeBadge type={pair.chargedType} size="xs" />
                              <span className="text-white font-medium">{pair.chargedMoveKo}</span>
                              {pair.chargedLegacy && (
                                <span className="text-[11px] text-amber-300">레거시</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num text-purple-200">{pair.dps.toFixed(1)}</td>
                          <td className="py-3 px-3 text-right font-mono-num text-zinc-200">{pair.tdo.toFixed(1)}</td>
                          <td className="py-3 pl-3 text-right font-mono-num text-zinc-300">{pair.er.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Individual PvE Move Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-400">일반(노말) 기술 (PvE)</div>
                <div className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-white/[0.02]">
                  {activeForm.fastMoves.map((m) => (
                    <div key={m.nameEn} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <TypeBadge type={m.type} size="xs" />
                        <span className="text-sm text-white truncate">{m.nameKo}</span>
                        {m.isLegacy && <span className="text-[11px] text-amber-300 shrink-0">레거시</span>}
                      </div>
                      <div className="font-mono-num text-xs text-zinc-400 shrink-0">
                        {m.pve
                          ? `위력 ${m.pve.power} · E+${m.pve.energyDelta} · ${(m.pve.durationMs / 1000).toFixed(1)}s`
                          : '미확인'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-400">스페셜(차징) 기술 (PvE)</div>
                <div className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-white/[0.02]">
                  {activeForm.chargedMoves.map((m) => (
                    <div key={m.nameEn} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <TypeBadge type={m.type} size="xs" />
                        <span className="text-sm text-white truncate">{m.nameKo}</span>
                        {m.isLegacy && <span className="text-[11px] text-amber-300 shrink-0">레거시</span>}
                      </div>
                      <div className="font-mono-num text-xs text-zinc-400 shrink-0">
                        {m.pve
                          ? `위력 ${m.pve.power} · E-${m.pve.energyDelta} · ${(m.pve.durationMs / 1000).toFixed(1)}s`
                          : '미확인'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Best PvP Combo */}
            {activeForm.bestPvpCombo ? (
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 space-y-3">
                <div className="text-xs font-medium text-purple-300">GO 배틀리그 추천 기술 조합</div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400">노말</span>
                    <TypeBadge type={activeForm.bestPvpCombo.fastType} size="xs" />
                    <span className="text-sm font-semibold text-white">
                      {activeForm.bestPvpCombo.fastMoveKo}
                    </span>
                    {activeForm.bestPvpCombo.fastLegacy && (
                      <span className="text-[11px] text-amber-300">레거시</span>
                    )}
                  </div>
                  <span className="text-zinc-600">/</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400">해방1</span>
                    <TypeBadge type={activeForm.bestPvpCombo.chargedType1} size="xs" />
                    <span className="text-sm font-semibold text-white">
                      {activeForm.bestPvpCombo.chargedMove1Ko}
                    </span>
                    {activeForm.bestPvpCombo.charged1Legacy && (
                      <span className="text-[11px] text-amber-300">레거시</span>
                    )}
                  </div>
                  {activeForm.bestPvpCombo.chargedMove2Ko && activeForm.bestPvpCombo.chargedType2 && (
                    <>
                      <span className="text-zinc-600">/</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400">해방2</span>
                        <TypeBadge type={activeForm.bestPvpCombo.chargedType2} size="xs" />
                        <span className="text-sm font-semibold text-white">
                          {activeForm.bestPvpCombo.chargedMove2Ko}
                        </span>
                        {activeForm.bestPvpCombo.charged2Legacy && (
                          <span className="text-[11px] text-amber-300">레거시</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
                <p className="text-xs text-zinc-400">{activeForm.bestPvpCombo.note}</p>
              </div>
            ) : (
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 text-sm text-zinc-400">
                해당 형태는 GO 배틀리그에서 사용할 수 없거나 PvP 추천 데이터가 없습니다.
              </div>
            )}

            {/* Individual PvP Move Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-400">일반 기술 (PvP 턴 기준)</div>
                <div className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-white/[0.02]">
                  {activeForm.fastMoves.map((m) => (
                    <div key={m.nameEn} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <TypeBadge type={m.type} size="xs" />
                        <span className="text-sm text-white truncate">{m.nameKo}</span>
                        {m.isLegacy && <span className="text-[11px] text-amber-300 shrink-0">레거시</span>}
                      </div>
                      <div className="font-mono-num text-xs text-zinc-400 shrink-0">
                        {m.pvp
                          ? `DPT ${m.pvp.dpt} · EPT ${m.pvp.ept} (${m.pvp.turns}턴)`
                          : '미확인'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-400">스페셜 기술 (PvP 에너지 기준)</div>
                <div className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-white/[0.02]">
                  {activeForm.chargedMoves.map((m) => (
                    <div key={m.nameEn} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <TypeBadge type={m.type} size="xs" />
                        <span className="text-sm text-white truncate">{m.nameKo}</span>
                        {m.isLegacy && <span className="text-[11px] text-amber-300 shrink-0">레거시</span>}
                      </div>
                      <div className="font-mono-num text-xs text-zinc-400 shrink-0">
                        {m.pvp
                          ? `위력 ${m.pvp.power} · 요구 ${m.pvp.energyDelta} · DPE ${m.pvp.dpt}`
                          : '미확인'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Evolution & Mega Evolution */}
      <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
        <h2 className="font-display text-xl font-semibold text-white">진화 계보 및 메가진화</h2>

        {detail.evolutions.length === 0 ? (
          <p className="text-sm text-zinc-400">진화 단계가 없거나 확인된 진화 정보가 없습니다.</p>
        ) : (
          <div className="space-y-3">
            {detail.evolutions.map((evo) => (
              <div
                key={`${evo.fromId}-${evo.toId}`}
                className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onSelectPokemon(evo.fromId)}
                  className="flex items-center gap-3 hover:opacity-85 transition-opacity"
                >
                  <PokemonArtwork
                    src={evo.fromImageUrl}
                    alt={evo.fromNameKo}
                    id={evo.fromId}
                    className="w-14 h-14 object-contain"
                  />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-white">{evo.fromNameKo}</div>
                    <div className="text-xs text-zinc-400 font-mono-num">
                      #{String(evo.fromId).padStart(4, '0')}
                    </div>
                  </div>
                </button>

                <div className="flex flex-col items-center text-center gap-1 px-4">
                  <ArrowRight className="w-5 h-5 text-purple-300" />
                  <div className="text-xs text-zinc-200 font-medium">
                    {evo.candyRequired !== null ? `사탕 ${evo.candyRequired}개` : '진화 조건 확인'}
                  </div>
                  <div className="text-[11px] text-zinc-400 space-x-1.5">
                    {evo.itemRequired && <span>도구: {evo.itemRequired}</span>}
                    {evo.lureRequired && <span>루어모듈: {evo.lureRequired}</span>}
                    {evo.buddyDistanceKm && <span>파트너 {evo.buddyDistanceKm}km</span>}
                    {evo.tradeEvolveDiscount && <span className="text-emerald-300">교환 시 사탕 0</span>}
                    {evo.specialCondition && <span>{evo.specialCondition}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPokemon(evo.toId)}
                  className="flex items-center gap-3 hover:opacity-85 transition-opacity"
                >
                  <PokemonArtwork
                    src={evo.toImageUrl}
                    alt={evo.toNameKo}
                    id={evo.toId}
                    className="w-14 h-14 object-contain"
                  />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-white">{evo.toNameKo}</div>
                    <div className="text-xs text-zinc-400 font-mono-num">
                      #{String(evo.toId).padStart(4, '0')}
                    </div>
                  </div>
                </button>
              </div>
            ))}
          </div>
        )}

        {detail.megaEvolutions.length > 0 && (
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="text-xs font-medium text-fuchsia-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>메가진화 / 원시회귀</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {detail.megaEvolutions.map((mega) => (
                <div
                  key={mega.megaNameEn}
                  className="rounded-2xl bg-purple-500/[0.06] border border-purple-400/25 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-semibold text-white">{mega.megaNameKo}</div>
                    <div className="text-xs text-zinc-400 mb-2">{mega.megaNameEn}</div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {mega.types.map((t) => (
                        <TypeBadge key={t} type={t} size="xs" />
                      ))}
                    </div>
                    <div className="font-mono-num text-xs text-zinc-300">
                      최초 메가에너지 {mega.firstEnergy} · 재진화 {mega.repeatEnergy}
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="text-[11px] text-zinc-400">Lv.50 최대 CP</div>
                    <div className="text-lg font-semibold text-white">
                      {mega.maxCp50.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-1">
                      공 {mega.baseAttack} · 방 {mega.baseDefense} · 체 {mega.baseStamina}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Footer Attribution */}
      <div className="text-xs text-zinc-500 flex flex-wrap items-center justify-between gap-2 px-1">
        <span>데이터 출처: {detail.dataSource}</span>
        <span>최종 업데이트: {new Date(detail.lastUpdated).toLocaleString('ko-KR')}</span>
      </div>
    </div>
  );
};
