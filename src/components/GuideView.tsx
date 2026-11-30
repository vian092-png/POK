import React, { useEffect, useMemo, useState } from 'react';
import { Search, AlertCircle, ArrowRight } from 'lucide-react';
import { GuideGrade, PokemonDetail, PokemonSummary } from '../types/pokemon.ts';
import { matchesKoreanQuery } from '../lib/koreanSearch.ts';
import { PokemonArtwork } from './PokemonArtwork.tsx';
import { TypeBadge } from './TypeBadge.tsx';

interface GuideViewProps {
  allPokemon: PokemonSummary[];
  onSelectPokemonDetail: (id: number) => void;
}

const FEATURED_GUIDE_IDS = [150, 384, 382, 383, 248, 445, 94, 68, 376, 6];

function GradeChip({ grade }: { grade: GuideGrade }) {
  const styleMap: Record<GuideGrade, string> = {
    S: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200',
    A: 'bg-purple-500/20 border-purple-400/45 text-purple-200',
    B: 'bg-sky-500/15 border-sky-400/35 text-sky-200',
    C: 'bg-zinc-500/15 border-zinc-400/30 text-zinc-300',
    D: 'bg-zinc-700/25 border-zinc-600/35 text-zinc-400',
    '미평가': 'bg-white/5 border-white/10 text-zinc-500',
  };

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[34px] h-7 px-2 rounded-lg border font-mono-num text-xs font-semibold ${styleMap[grade]}`}
    >
      {grade}
    </span>
  );
}

export const GuideView: React.FC<GuideViewProps> = ({ allPokemon, onSelectPokemonDetail }) => {
  const [selectedId, setSelectedId] = useState<number>(150);
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<PokemonDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchMatches = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return allPokemon
      .filter(
        (p) =>
          matchesKoreanQuery(p.nameKo, q) ||
          p.nameEn.toLowerCase().includes(q.toLowerCase()) ||
          String(p.id) === q.replace('#', '')
      )
      .slice(0, 7);
  }, [allPokemon, query]);

  const featuredList = useMemo(() => {
    return FEATURED_GUIDE_IDS.map((id) => allPokemon.find((p) => p.id === id)).filter(
      (p): p is PokemonSummary => Boolean(p)
    );
  }, [allPokemon]);

  const loadGuideDetail = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/pokedex/${id}`);
      if (!res.ok) throw new Error('육성·교환 데이터를 불러오지 못했습니다.');
      const data: PokemonDetail = await res.json();
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGuideDetail(selectedId);
  }, [selectedId]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 pt-24 pb-24 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
          육성 및 교환 가이드
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          레이드·PvP·메가·맥스배틀 활용 목적별 육성 우선순위(S~D)와 반짝반짝/특별한 교환 가치를 분석합니다.
        </p>
      </div>

      {/* Selector */}
      <section className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="분석할 포켓몬 검색 (예: 뮤츠, 괴력몬, ㄱㅇㄱ)..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-400"
          />
          {searchMatches.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-30 rounded-2xl liquid-glass-elevated p-2 space-y-1">
              {searchMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(m.id);
                    setQuery('');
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

        {featuredList.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {featuredList.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs shrink-0 transition-colors ${
                  p.id === selectedId
                    ? 'bg-purple-600/30 border-purple-400 text-white'
                    : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <PokemonArtwork src={p.imageUrl} alt={p.nameKo} id={p.id} className="w-6 h-6 object-contain" />
                <span>{p.nameKo}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {loading ? (
        <div className="liquid-glass rounded-3xl p-8 h-64 animate-pulse" />
      ) : error ? (
        <div className="liquid-glass rounded-3xl p-8 text-center space-y-3">
          <AlertCircle className="w-7 h-7 text-rose-400 mx-auto" />
          <div className="text-sm text-white">{error}</div>
          <button
            type="button"
            onClick={() => loadGuideDetail(selectedId)}
            className="h-9 px-4 rounded-xl bg-purple-600 text-xs text-white"
          >
            다시 시도
          </button>
        </div>
      ) : (
        detail && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Investment Value Panel */}
            <section className="lg:col-span-7 liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <PokemonArtwork
                    src={detail.summary.imageUrl}
                    alt={detail.summary.nameKo}
                    id={detail.summary.id}
                    className="w-20 h-20 object-contain shrink-0"
                  />
                  <div>
                    <div className="text-xs text-zinc-400 font-mono-num">
                      #{String(detail.summary.id).padStart(4, '0')} · {detail.investment.rarityLabel}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-white">
                      {detail.summary.nameKo}
                    </h2>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {detail.summary.types.map((t) => (
                        <TypeBadge key={t} type={t} size="xs" />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-zinc-400 mb-1">종합 육성 우선순위</div>
                  <GradeChip grade={detail.investment.overallGrade} />
                </div>
              </div>

              <div className="rounded-2xl bg-purple-500/[0.08] border border-purple-400/25 p-4 text-sm text-purple-100">
                {detail.investment.efficiencyNote}
              </div>

              {/* Purpose Grades */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: '레이드 공격수', grade: detail.investment.raidGrade },
                  { label: '슈퍼리그 (1500)', grade: detail.investment.greatLeagueGrade },
                  { label: '하이퍼리그 (2500)', grade: detail.investment.hyperLeagueGrade },
                  { label: '마스터리그 (무제한)', grade: detail.investment.masterLeagueGrade },
                  { label: '메가진화', grade: detail.investment.megaGrade },
                  { label: '맥스배틀', grade: detail.investment.maxBattleGrade },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs text-zinc-300">{item.label}</span>
                    <GradeChip grade={item.grade} />
                  </div>
                ))}
              </div>

              {/* Evaluation Reasoning */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-zinc-400">평가 근거</div>
                <ul className="space-y-2">
                  {detail.investment.reasons.map((r, i) => (
                    <li key={i} className="text-sm text-zinc-200 leading-relaxed flex gap-2">
                      <span className="text-purple-400 shrink-0">·</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  type="button"
                  onClick={() => onSelectPokemonDetail(detail.summary.id)}
                  className="text-xs font-medium text-purple-300 hover:text-purple-200 inline-flex items-center gap-1"
                >
                  <span>상세 기술·능력치 페이지로 이동</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Trade Value Panel */}
            <section className="lg:col-span-5 liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">교환 가치 분석</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    프렌드 교환 · 반짝반짝 포켓몬 육성 · 특별한 교환 여부 안내
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-zinc-400 mb-1">반짝반짝 우선도</div>
                  <GradeChip grade={detail.trade.luckyPriority} />
                </div>
              </div>

              <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.02]">
                {[
                  { label: '교환 가능 여부', value: detail.trade.canTrade ? '교환 가능' : `교환 제한 (${detail.trade.restrictionReason})` },
                  { label: '특별한 교환 해당', value: detail.trade.isSpecialTrade ? '해당 (1일 제한 · 별의모래 추가)' : '일반 교환' },
                  { label: '레이드 활용 가치', value: detail.trade.raidValue },
                  { label: 'PvP 개체값 리롤 가치', value: detail.trade.pvpValue },
                  { label: '교환 진화 사탕 혜택', value: detail.trade.tradeEvolutionBenefit ? '있음 (교환 시 진화 사탕 0)' : '해당 없음' },
                  { label: '희소성 및 분류', value: detail.trade.rarityNote },
                ].map((row) => (
                  <div key={row.label} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                    <span className="text-zinc-400 shrink-0">{row.label}</span>
                    <span className="text-zinc-100 font-medium text-right">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-1.5">
                <div className="text-xs font-medium text-fuchsia-300">교환 추천 사유</div>
                <p className="text-sm text-zinc-200 leading-relaxed">{detail.trade.recommendation}</p>
              </div>
            </section>
          </div>
        )
      )}
    </div>
  );
};
