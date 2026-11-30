import { useEffect, useState, useCallback } from 'react';
import {
  CollectionEntry,
  PokedexMeta,
  PokemonDetail,
  PokemonSummary,
  RaidBossEntry,
} from './types/pokemon.ts';
import { Navbar, NavTab } from './components/Navbar.tsx';
import { LandingHero } from './components/LandingHero.tsx';
import { PokedexView } from './components/PokedexView.tsx';
import { PokemonDetailView } from './components/PokemonDetailView.tsx';
import { TypeChartView } from './components/TypeChartView.tsx';
import { RaidStrategyView } from './components/RaidStrategyView.tsx';
import { GuideView } from './components/GuideView.tsx';
import { CollectionView } from './components/CollectionView.tsx';
import { QuickSearchModal } from './components/QuickSearchModal.tsx';

const STORAGE_FAV_KEY = 'godex_favorites_v1';
const STORAGE_COLLECTION_KEY = 'godex_collection_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [detailPokemonId, setDetailPokemonId] = useState<number | null>(null);
  const [selectedRaidBossId, setSelectedRaidBossId] = useState<number | undefined>(undefined);
  const [pokedexInitialQuery, setPokedexInitialQuery] = useState('');
  const [prefillCollectionPokemonId, setPrefillCollectionPokemonId] = useState<number | null>(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);

  const [allPokemon, setAllPokemon] = useState<PokemonSummary[]>([]);
  const [pokedexMeta, setPokedexMeta] = useState<PokedexMeta | null>(null);
  const [loadingPokedex, setLoadingPokedex] = useState(true);
  const [pokedexError, setPokedexError] = useState<string | null>(null);

  const [currentRaids, setCurrentRaids] = useState<RaidBossEntry[]>([]);
  const [previousRaids, setPreviousRaids] = useState<RaidBossEntry[]>([]);

  const [favorites, setFavorites] = useState<Set<number>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FAV_KEY);
      if (saved) return new Set<number>(JSON.parse(saved));
    } catch {
      // ignore
    }
    return new Set<number>();
  });

  const [collection, setCollection] = useState<CollectionEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_COLLECTION_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const loadPokedex = useCallback(async () => {
    setLoadingPokedex(true);
    setPokedexError(null);
    try {
      const res = await fetch('/api/pokedex/summary');
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || '포켓몬 GO 데이터를 불러오지 못했습니다.');
      }
      const data = await res.json();
      setAllPokemon(data.pokemon || []);
      setPokedexMeta(data.meta || null);
    } catch (err) {
      setPokedexError(err instanceof Error ? err.message : '네트워크 오류가 발생했습니다.');
    } finally {
      setLoadingPokedex(false);
    }
  }, []);

  const loadRaids = useCallback(async () => {
    try {
      const res = await fetch('/api/raids/bosses');
      if (!res.ok) return;
      const data = await res.json();
      setCurrentRaids(data.current || []);
      setPreviousRaids(data.previous || []);
    } catch {
      // silent non-blocking failure for secondary raid strip
    }
  }, []);

  useEffect(() => {
    loadPokedex();
    loadRaids();
  }, [loadPokedex, loadRaids]);

  // '/' shortcut for quick search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setQuickSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleFavorite = (id: number) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_FAV_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSaveCollectionEntry = (entry: CollectionEntry) => {
    setCollection((prev) => {
      const exists = prev.some((c) => c.uid === entry.uid);
      const next = exists ? prev.map((c) => (c.uid === entry.uid ? entry : c)) : [entry, ...prev];
      try {
        localStorage.setItem(STORAGE_COLLECTION_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleDeleteCollectionEntry = (uid: string) => {
    setCollection((prev) => {
      const next = prev.filter((c) => c.uid !== uid);
      try {
        localStorage.setItem(STORAGE_COLLECTION_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleImportCollection = (entries: CollectionEntry[]) => {
    setCollection((prev) => {
      const merged = [...entries, ...prev];
      const unique = merged.filter(
        (item, idx, arr) => arr.findIndex((x) => x.uid === item.uid) === idx
      );
      try {
        localStorage.setItem(STORAGE_COLLECTION_KEY, JSON.stringify(unique));
      } catch {
        // ignore
      }
      return unique;
    });
  };

  const navigateToTab = (tab: NavTab) => {
    setDetailPokemonId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPokemonDetail = (id: number) => {
    setDetailPokemonId(id);
    setActiveTab('pokedex');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openRaidForBoss = (bossId: number) => {
    setDetailPokemonId(null);
    setSelectedRaidBossId(bossId);
    setActiveTab('raids');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCollectionFromDetail = (detail: PokemonDetail) => {
    setDetailPokemonId(null);
    setPrefillCollectionPokemonId(detail.summary.id);
    setActiveTab('collection');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col cosmic-bg text-white">
      <Navbar
        activeTab={activeTab}
        onNavigate={navigateToTab}
        onOpenSearch={() => setQuickSearchOpen(true)}
      />

      <main className="flex-1">
        {detailPokemonId !== null ? (
          <PokemonDetailView
            pokemonId={detailPokemonId}
            isFavorite={favorites.has(detailPokemonId)}
            onToggleFavorite={toggleFavorite}
            onBack={() => setDetailPokemonId(null)}
            onSelectPokemon={openPokemonDetail}
            onOpenRaidCounters={openRaidForBoss}
            onAddToCollection={handleAddToCollectionFromDetail}
          />
        ) : activeTab === 'home' ? (
          <LandingHero
            onNavigate={navigateToTab}
            onSelectRaidBoss={openRaidForBoss}
            onOpenSearch={() => setQuickSearchOpen(true)}
            currentRaids={currentRaids}
          />
        ) : activeTab === 'pokedex' ? (
          <PokedexView
            pokemon={allPokemon}
            meta={pokedexMeta}
            loading={loadingPokedex}
            error={pokedexError}
            onRetry={loadPokedex}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onSelectPokemon={openPokemonDetail}
            initialQuery={pokedexInitialQuery}
          />
        ) : activeTab === 'types' ? (
          <TypeChartView />
        ) : activeTab === 'raids' ? (
          <RaidStrategyView
            allPokemon={allPokemon}
            currentRaids={currentRaids}
            previousRaids={previousRaids}
            initialBossId={selectedRaidBossId}
            collection={collection}
            onSelectPokemon={openPokemonDetail}
          />
        ) : activeTab === 'guide' ? (
          <GuideView
            allPokemon={allPokemon}
            onSelectPokemonDetail={openPokemonDetail}
          />
        ) : (
          <CollectionView
            allPokemon={allPokemon}
            collection={collection}
            onSaveEntry={handleSaveCollectionEntry}
            onDeleteEntry={handleDeleteCollectionEntry}
            onImportCollection={handleImportCollection}
            onSelectPokemon={openPokemonDetail}
            prefillPokemonId={prefillCollectionPokemonId}
            onClearPrefill={() => setPrefillCollectionPokemonId(null)}
          />
        )}
      </main>

      {/* Quiet Unofficial Fan Project Disclaimer Footer */}
      <footer className="border-t border-white/10 bg-[#090711]/90 py-8 px-4 sm:px-8 mb-14 lg:mb-0">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="space-y-1">
            <div className="font-display font-semibold text-zinc-200">
              GO DEX · 모든 포켓몬, 하나의 도감.
            </div>
            <p className="text-zinc-500">
              본 웹사이트는 비공식 팬 프로젝트이며 Pokémon, Creatures, GAME FREAK, Niantic 및 Pokémon GO의 공식 서비스가 아닙니다.
            </p>
          </div>
          <div className="text-zinc-500 shrink-0">
            데이터 출처: PoGOAPI.net · PokéAPI
            {pokedexMeta?.lastUpdated && (
              <> · 갱신 {new Date(pokedexMeta.lastUpdated).toLocaleDateString('ko-KR')}</>
            )}
          </div>
        </div>
      </footer>

      <QuickSearchModal
        open={quickSearchOpen}
        onClose={() => setQuickSearchOpen(false)}
        allPokemon={allPokemon}
        onSelectPokemon={openPokemonDetail}
        onSearchInPokedex={(q) => {
          setPokedexInitialQuery(q);
          navigateToTab('pokedex');
        }}
      />
    </div>
  );
}
