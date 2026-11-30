import React, { useState } from 'react';
import { Search, Menu, X, Compass, Swords, Grid3X3, Award, Bookmark } from 'lucide-react';

export type NavTab = 'home' | 'pokedex' | 'types' | 'raids' | 'guide' | 'collection';

interface NavbarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: Array<{ key: NavTab; label: string }> = [
  { key: 'home', label: '홈' },
  { key: 'pokedex', label: '포켓몬 도감' },
  { key: 'types', label: '타입 상성' },
  { key: 'raids', label: '레이드 공략' },
  { key: 'guide', label: '육성 가이드' },
  { key: 'collection', label: '나의 컬렉션' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onNavigate, onOpenSearch }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (tab: NavTab) => {
    onNavigate(tab);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-6 lg:px-10 pt-3 pointer-events-none">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-8 h-14 pointer-events-auto">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 rounded-lg px-1"
          >
            <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0" aria-hidden="true">
              <path d="M2 14a12 12 0 0 1 24 0H2z" fill="#A855F7" />
              <path d="M2 14a12 12 0 0 0 24 0H2z" fill="#F4F4F5" />
              <circle cx="8" cy="8.5" rx="2.5" ry="2" r="2.2" fill="#E879F9" />
              <circle cx="20" cy="8.5" rx="2.5" ry="2" r="2.2" fill="#E879F9" />
              <rect x="2" y="13" width="24" height="2" fill="#090711" />
              <circle cx="14" cy="14" r="4" fill="#090711" />
              <circle cx="14" cy="14" r="2.1" fill="#FFFFFF" />
            </svg>
            <span>GO DEX</span>
          </button>

          {/* Zone 2: Liquid Glass Floating Navigation Bar (Desktop) */}
          <nav
            aria-label="주요 메뉴"
            className="hidden lg:flex items-center gap-6 px-6 h-11 rounded-2xl canvas-hud-glass"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelect(item.key)}
                  className={`relative text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 rounded ${
                    isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full bg-gradient-to-r from-purple-400 to-fuchsia-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Search & Explore Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="빠른 포켓몬 검색"
              className="h-10 w-10 sm:w-auto sm:px-3.5 rounded-xl canvas-hud-glass flex items-center justify-center gap-2 text-sm text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">검색</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('pokedex')}
              className="hidden sm:inline-flex items-center justify-center h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 shadow-[0_6px_20px_-6px_rgba(168,85,247,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
            >
              도감 탐색
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
              className="lg:hidden h-10 w-10 rounded-xl canvas-hud-glass flex items-center justify-center text-zinc-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Full Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 p-3 rounded-2xl liquid-glass-elevated pointer-events-auto max-w-md ml-auto">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelect(item.key)}
                    className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-purple-500/20 text-white'
                        : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Compact Bottom Navigation Bar (under 15% viewport height) */}
      <nav
        aria-label="모바일 빠른 메뉴"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0f0b1a]/95 border-t border-white/10 px-2 flex items-center justify-around"
      >
        {[
          { key: 'pokedex' as NavTab, label: '도감', icon: Compass },
          { key: 'types' as NavTab, label: '상성', icon: Grid3X3 },
          { key: 'raids' as NavTab, label: '레이드', icon: Swords },
          { key: 'guide' as NavTab, label: '육성', icon: Award },
          { key: 'collection' as NavTab, label: '컬렉션', icon: Bookmark },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSelect(item.key)}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-11 rounded-lg text-[11px] font-medium transition-colors ${
                active ? 'text-purple-300' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
