import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { PokemonSummary } from '../types/pokemon.ts';
import { matchesKoreanQuery } from '../lib/koreanSearch.ts';
import { PokemonArtwork } from './PokemonArtwork.tsx';
import { TypeBadge } from './TypeBadge.tsx';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  allPokemon: PokemonSummary[];
  onSelectPokemon: (id: number) => void;
  onSearchInPokedex: (query: string) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  onClose,
  allPokemon,
  onSelectPokemon,
  onSearchInPokedex,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) {
      return [150, 384, 382, 383, 248, 445, 94, 6].map((id) =>
        allPokemon.find((p) => p.id === id)
      ).filter((p): p is PokemonSummary => Boolean(p));
    }
    const numQ = Number(q.replace('#', ''));
    return allPokemon
      .filter((p) => {
        if (!Number.isNaN(numQ) && numQ > 0 && String(p.id).includes(String(numQ))) return true;
        if (matchesKoreanQuery(p.nameKo, q)) return true;
        if (p.nameEn.toLowerCase().includes(q.toLowerCase())) return true;
        if (p.evolutionFamilyNames.some((fn) => matchesKoreanQuery(fn, q))) return true;
        return false;
      })
      .slice(0, 8);
  }, [allPokemon, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl liquid-glass-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <Search className="w-4 h-4 text-purple-300 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                onSearchInPokedex(query.trim());
                onClose();
              }
            }}
            placeholder="이름, 영문, 번호, 초성(ㅁㅊ), 진화 계열 검색..."
            className="flex-1 h-9 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="검색창 닫기"
            className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2 max-h-[60vh] overflow-y-auto space-y-1">
          <div className="px-3 py-1 text-[11px] text-zinc-400">
            {query.trim() ? '검색 결과' : '인기 포켓몬 빠른 이동'}
          </div>
          {matches.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-zinc-400">
              일치하는 포켓몬이 없습니다.
            </div>
          ) : (
            matches.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectPokemon(item.id);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-white/10 text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PokemonArtwork
                    src={item.imageUrl}
                    alt={item.nameKo}
                    id={item.id}
                    className="w-10 h-10 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">
                      {item.nameKo}{' '}
                      <span className="text-xs text-zinc-400 font-normal">({item.nameEn})</span>
                    </div>
                    <div className="text-xs text-zinc-400 font-mono-num">
                      #{String(item.id).padStart(4, '0')} ·{' '}
                      {item.maxCp40 ? `Max CP ${item.maxCp40.toLocaleString()}` : '미확인'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.types.map((t) => (
                    <TypeBadge key={t} type={t} size="xs" />
                  ))}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
