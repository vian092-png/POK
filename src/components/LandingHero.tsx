import React from 'react';
import { ArrowRight, Swords, Search } from 'lucide-react';
import { MasterBall3D } from './MasterBall3D.tsx';
import { RaidBossEntry } from '../types/pokemon.ts';
import { PokemonArtwork } from './PokemonArtwork.tsx';
import { TypeBadge } from './TypeBadge.tsx';
import { NavTab } from './Navbar.tsx';

interface LandingHeroProps {
  onNavigate: (tab: NavTab) => void;
  onSelectRaidBoss: (bossId: number) => void;
  onOpenSearch: () => void;
  currentRaids: RaidBossEntry[];
}

export const LandingHero: React.FC<LandingHeroProps> = ({
  onNavigate,
  onSelectRaidBoss,
  onOpenSearch,
  currentRaids,
}) => {
  const featuredRaids = currentRaids
    .filter((b) => b.tier === '5' || b.tier === 'mega' || b.tier === 'mega_legendary' || b.tier === '6')
    .slice(0, 4);

  const displayRaids = featuredRaids.length > 0 ? featuredRaids : currentRaids.slice(0, 4);

  return (
    <div className="w-full">
      {/* Full-viewport 100dvh Cosmic Master Ball Hero */}
      <section className="relative w-full h-[100dvh] min-h-[640px] overflow-hidden cosmic-bg">
        {/* Background ambient light layers */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 68% 45%, rgba(168,85,247,0.22) 0%, rgba(232,121,249,0.06) 34%, transparent 64%)',
          }}
          aria-hidden="true"
        />

        {/* 3D Master Ball Stage (centered-right on desktop) */}
        <div className="absolute inset-0 z-0">
          <MasterBall3D />
        </div>

        {/* Contrast gradient scrim at bottom-left so hero copy stays 100% legible */}
        <div
          className="absolute inset-x-0 bottom-0 h-2/3 pointer-events-none z-10"
          style={{
            background:
              'linear-gradient(15deg, rgba(9,7,17,0.92) 0%, rgba(9,7,17,0.55) 45%, transparent 78%)',
          }}
          aria-hidden="true"
        />

        {/* Hero Copy (Bottom-Left) */}
        <div className="relative z-20 h-full max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10 pb-20 lg:pb-16 flex flex-col justify-end pointer-events-none">
          <div className="max-w-xl pointer-events-auto">
            <p className="font-display text-xs sm:text-sm font-medium tracking-[0.22em] text-purple-300/90 mb-3">
              THE ULTIMATE TRAINER&apos;S GUIDE
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.12] text-white [text-wrap:balance] mb-5">
              모든 포켓몬,
              <br />
              하나의 도감.
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-md mb-8">
              포켓몬의 숨겨진 가능성을 발견하세요.
              <br />
              타입과 약점부터 레이드 전략, 진화와 육성까지.
              <br />
              당신의 포켓몬 GO 여정을 함께합니다.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('pokedex')}
                className="h-12 px-6 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-[0_12px_32px_-8px_rgba(168,85,247,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
              >
                <span>도감 탐색하기</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('raids')}
                className="h-12 px-6 rounded-2xl canvas-hud-glass text-zinc-100 hover:text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              >
                <Swords className="w-4 h-4 text-fuchsia-300" />
                <span>레이드 공략 보기</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Below-the-Fold Quick Command & Live Raid Overview */}
      <section className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10 py-14 space-y-12">
        {/* Quick Search Bar */}
        <div className="liquid-glass rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white mb-1.5">
              지금 바로 포켓몬 데이터 검색
            </h2>
            <p className="text-sm text-zinc-400">
              한글 이름, 영문명, 도감 번호, 한글 초성(예: ㅁㅊ, ㄹㅋㅇㅈ) 및 진화 계열명으로 즉시 찾을 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full md:w-auto h-12 px-5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-sm text-zinc-200 flex items-center justify-between md:justify-start gap-4 transition-colors shrink-0"
          >
            <span className="flex items-center gap-2.5 text-zinc-300">
              <Search className="w-4 h-4 text-purple-300" />
              <span>포켓몬 이름 또는 초성 검색...</span>
            </span>
            <span className="font-mono-num text-xs text-zinc-500 hidden sm:inline">/</span>
          </button>
        </div>

        {/* Current Live Raid Bosses Strip */}
        {displayRaids.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                  현재 주요 레이드 보스
                </h2>
                <p className="text-sm text-zinc-400 mt-1">
                  보스를 선택하면 약점, 추천 카운터 TOP 10, 클리어 인원 분석을 바로 확인할 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('raids')}
                className="text-sm font-medium text-purple-300 hover:text-purple-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>전체 레이드 공략</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {displayRaids.map((boss) => (
                <button
                  key={`${boss.id}-${boss.tier}`}
                  type="button"
                  onClick={() => onSelectRaidBoss(boss.id)}
                  className="liquid-glass rounded-2xl p-5 text-left group hover:bg-white/[0.06] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 mb-3">
                    <span>{boss.tierLabelKo}</span>
                    <span className="font-mono-num">#{String(boss.id).padStart(4, '0')}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <PokemonArtwork
                      src={boss.imageUrl}
                      alt={boss.nameKo}
                      id={boss.id}
                      className="w-16 h-16 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{boss.nameKo}</div>
                      <div className="text-xs text-zinc-400 truncate mb-2">{boss.nameEn}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {boss.types.map((t) => (
                          <TypeBadge key={t} type={t} size="xs" />
                        ))}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Core Tool Entry Bento */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={() => onNavigate('types')}
            className="liquid-glass rounded-2xl p-6 text-left hover:bg-white/[0.06] transition-colors"
          >
            <div className="text-xs text-purple-300 mb-2">01 · 상성 분석</div>
            <h3 className="text-lg font-semibold text-white mb-2">18타입 상성표 &amp; 복합 계산기</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              포켓몬 GO 고유의 1.6배, 2.56배, 0.625배, 0.391배 배율을 기준으로 복합 타입 약점과 공격 추천 타입을 즉시 산출합니다.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('raids')}
            className="liquid-glass rounded-2xl p-6 text-left hover:bg-white/[0.06] transition-colors"
          >
            <div className="text-xs text-fuchsia-300 mb-2">02 · 실전 레이드</div>
            <h3 className="text-lg font-semibold text-white mb-2">카운터 TOP 10 &amp; 검색식 생성</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              일반·메가·그림자별 DPS/TDO 순위, 인원 클리어 가능성 추정, 게임 내 보관함 복사용 검색식까지 원스톱으로 제공합니다.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="liquid-glass rounded-2xl p-6 text-left hover:bg-white/[0.06] transition-colors"
          >
            <div className="text-xs text-violet-300 mb-2">03 · 육성 &amp; 컬렉션</div>
            <h3 className="text-lg font-semibold text-white mb-2">육성·교환 가치 &amp; 로컬 보관함</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              S~D 등급 육성 우선순위, 반짝반짝 교환 추천 여부를 확인하고 보유 포켓몬을 로그인 없이 저장·내보내기 하세요.
            </p>
          </button>
        </div>
      </section>
    </div>
  );
};
