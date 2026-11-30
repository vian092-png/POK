import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { PokemonTypeKey } from '../types/pokemon.ts';
import {
  POKEMON_TYPES,
  TYPE_META_MAP,
  POGO_TYPE_CHART,
  calculateDefenseMatchups,
} from '../lib/pogoTypes.ts';
import { TypeBadge } from './TypeBadge.tsx';

export const TypeChartView: React.FC = () => {
  const [selectedDefTypes, setSelectedDefTypes] = useState<PokemonTypeKey[]>(['Fire', 'Dark']);
  const [hoveredCell, setHoveredCell] = useState<{ atk: PokemonTypeKey; def: PokemonTypeKey } | null>(
    null
  );

  const toggleDefenseType = (t: PokemonTypeKey) => {
    setSelectedDefTypes((prev) => {
      if (prev.includes(t)) return prev.filter((x) => x !== t);
      if (prev.length >= 2) return [prev[1], t];
      return [...prev, t];
    });
  };

  const matchups = useMemo(() => calculateDefenseMatchups(selectedDefTypes), [selectedDefTypes]);

  const recommendedAttackTypes = useMemo(() => {
    return [...matchups.doubleWeak, ...matchups.weak];
  }, [matchups]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 pt-24 pb-24 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
          타입 상성 분석 (포켓몬 GO)
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          포켓몬 GO의 공식 배율(1.6배 · 2.56배 · 0.625배 · 0.391배 · 0.244배)을 적용한 복합 타입 계산기 및 18타입 상성표입니다.
        </p>
      </div>

      {/* Dual-Type Calculator & Attack Type Recommendation */}
      <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">복합 타입 방어 상성 계산기</h2>
            <p className="text-xs text-zinc-400 mt-1">
              상대 포켓몬의 방어 타입을 최대 2개까지 선택하면 약점·저항 및 추천 공격 타입을 자동으로 계산합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedDefTypes([])}
            className="h-9 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>선택 초기화</span>
          </button>
        </div>

        {/* 18 Type Selector */}
        <div className="flex flex-wrap gap-2">
          {POKEMON_TYPES.map((t) => {
            const active = selectedDefTypes.includes(t.key);
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => toggleDefenseType(t.key)}
                className={`h-9 px-3 rounded-xl text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                  active ? 'text-white' : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
                style={
                  active
                    ? { backgroundColor: t.bgTint, borderColor: t.hex, boxShadow: `0 0 16px -4px ${t.glowRgba}` }
                    : undefined
                }
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.hex }} aria-hidden="true" />
                <span>{t.ko}</span>
              </button>
            );
          })}
        </div>

        {/* Active Selected Display */}
        {selectedDefTypes.length === 0 ? (
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-6 text-sm text-zinc-400">
            위에서 방어 타입을 1~2개 선택해 주세요.
          </div>
        ) : (
          <div className="space-y-6 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-zinc-400">선택한 방어 타입:</span>
              {selectedDefTypes.map((t) => (
                <TypeBadge key={t} type={t} size="md" />
              ))}
            </div>

            {/* Recommended Attack Types */}
            <div className="rounded-2xl bg-purple-500/[0.08] border border-purple-400/25 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-purple-200">
                추천 공격 타입 (가장 효과적인 카운터 기술)
              </div>
              {recommendedAttackTypes.length === 0 ? (
                <p className="text-sm text-zinc-300">약점이 없는 조합입니다. 자속(STAB) 고화력 타입을 사용하세요.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recommendedAttackTypes.map((item) => (
                    <div
                      key={item.type}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 border border-white/10 pr-2.5"
                    >
                      <TypeBadge type={item.type} size="sm" />
                      <span
                        className={`font-mono-num text-xs font-semibold ${
                          item.multiplier > 2 ? 'text-rose-300' : 'text-zinc-200'
                        }`}
                      >
                        {item.multiplier}×
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Full Breakdown Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-3">
                <div className="text-xs font-medium text-rose-300">약점 (받는 피해 증가)</div>
                {matchups.doubleWeak.length > 0 && (
                  <div className="rounded-2xl bg-rose-500/12 border border-rose-400/40 p-4 space-y-2">
                    <div className="font-mono-num text-xs font-semibold text-rose-200">이중 약점 · 2.56×</div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.doubleWeak.map((w) => (
                        <TypeBadge key={w.type} type={w.type} />
                      ))}
                    </div>
                  </div>
                )}
                {matchups.weak.length > 0 && (
                  <div className="rounded-2xl bg-rose-500/[0.06] border border-rose-400/20 p-4 space-y-2">
                    <div className="font-mono-num text-xs font-medium text-rose-300">일반 약점 · 1.6×</div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.weak.map((w) => (
                        <TypeBadge key={w.type} type={w.type} />
                      ))}
                    </div>
                  </div>
                )}
                {matchups.doubleWeak.length === 0 && matchups.weak.length === 0 && (
                  <p className="text-sm text-zinc-500">해당 없음</p>
                )}
              </div>

              <div className="space-y-3">
                <div className="text-xs font-medium text-teal-300">저항 (받는 피해 감소)</div>
                {matchups.tripleResist.length > 0 && (
                  <div className="rounded-2xl bg-teal-500/12 border border-teal-400/35 p-4 space-y-2">
                    <div className="font-mono-num text-xs font-semibold text-teal-200">복합 저항 · 0.244×</div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.tripleResist.map((r) => (
                        <TypeBadge key={r.type} type={r.type} />
                      ))}
                    </div>
                  </div>
                )}
                {matchups.doubleResist.length > 0 && (
                  <div className="rounded-2xl bg-teal-500/10 border border-teal-400/25 p-4 space-y-2">
                    <div className="font-mono-num text-xs font-medium text-teal-200">이중/무효 보정 저항 · 0.391×</div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.doubleResist.map((r) => (
                        <TypeBadge key={r.type} type={r.type} />
                      ))}
                    </div>
                  </div>
                )}
                {matchups.resist.length > 0 && (
                  <div className="rounded-2xl bg-teal-500/[0.05] border border-teal-400/15 p-4 space-y-2">
                    <div className="font-mono-num text-xs font-medium text-teal-300">일반 저항 · 0.625×</div>
                    <div className="flex flex-wrap gap-2">
                      {matchups.resist.map((r) => (
                        <TypeBadge key={r.type} type={r.type} />
                      ))}
                    </div>
                  </div>
                )}
                {matchups.tripleResist.length === 0 &&
                  matchups.doubleResist.length === 0 &&
                  matchups.resist.length === 0 && <p className="text-sm text-zinc-500">해당 없음</p>}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 18x18 Matrix */}
      <section className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">18타입 전체 상성표</h2>
            <p className="text-xs text-zinc-400 mt-1">
              행(왼쪽)은 공격 타입, 열(위쪽)은 방어 타입입니다. 셀에 마우스를 올리면 교차 하이라이트가 표시됩니다.
            </p>
          </div>
          {hoveredCell && (
            <div className="text-xs text-zinc-200 font-mono-num">
              {TYPE_META_MAP[hoveredCell.atk].ko} 공격 → {TYPE_META_MAP[hoveredCell.def].ko} 방어:{' '}
              <strong>
                {Number((POGO_TYPE_CHART[hoveredCell.atk]?.[hoveredCell.def] ?? 1.0).toFixed(3))}×
              </strong>
            </div>
          )}
        </div>

        <div className="overflow-x-auto pb-2">
          <table className="border-collapse text-[11px] min-w-[780px] w-full">
            <thead>
              <tr>
                <th className="p-2 text-left text-zinc-400 font-medium border-b border-white/10">
                  공격 \ 방어
                </th>
                {POKEMON_TYPES.map((def) => (
                  <th
                    key={def.key}
                    className={`p-1.5 text-center font-medium border-b border-white/10 transition-colors ${
                      hoveredCell?.def === def.key ? 'bg-white/10 text-white' : 'text-zinc-300'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: def.hex }}
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">{def.ko}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {POKEMON_TYPES.map((atk) => (
                <tr key={atk.key} className="border-b border-white/5">
                  <th
                    className={`p-2 text-left font-medium whitespace-nowrap transition-colors ${
                      hoveredCell?.atk === atk.key ? 'bg-white/10 text-white' : 'text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: atk.hex }}
                        aria-hidden="true"
                      />
                      <span>{atk.ko}</span>
                    </div>
                  </th>
                  {POKEMON_TYPES.map((def) => {
                    const mult = POGO_TYPE_CHART[atk.key]?.[def.key] ?? 1.0;
                    const isHighlighted =
                      hoveredCell?.atk === atk.key || hoveredCell?.def === def.key;

                    let cellStyle = 'text-zinc-600';
                    let label = '·';
                    if (mult > 1.2) {
                      cellStyle = 'bg-rose-500/20 text-rose-200 font-semibold';
                      label = '1.6';
                    } else if (mult < 0.45) {
                      cellStyle = 'bg-teal-500/25 text-teal-200 font-semibold';
                      label = '.39';
                    } else if (mult < 0.9) {
                      cellStyle = 'bg-teal-500/12 text-teal-300';
                      label = '.63';
                    }

                    return (
                      <td
                        key={def.key}
                        onMouseEnter={() => setHoveredCell({ atk: atk.key, def: def.key })}
                        onMouseLeave={() => setHoveredCell(null)}
                        className={`p-1.5 text-center font-mono-num transition-colors ${cellStyle} ${
                          isHighlighted ? 'ring-1 ring-inset ring-white/20' : ''
                        }`}
                      >
                        {label}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
