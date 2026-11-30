import React, { useMemo, useRef, useState } from 'react';
import { Plus, Trash2, Download, Upload, Star, Edit3, X } from 'lucide-react';
import { CollectionEntry, PokemonSummary } from '../types/pokemon.ts';
import { matchesKoreanQuery } from '../lib/koreanSearch.ts';
import { PokemonArtwork } from './PokemonArtwork.tsx';
import { TypeBadge } from './TypeBadge.tsx';

interface CollectionViewProps {
  allPokemon: PokemonSummary[];
  collection: CollectionEntry[];
  onSaveEntry: (entry: CollectionEntry) => void;
  onDeleteEntry: (uid: string) => void;
  onImportCollection: (entries: CollectionEntry[]) => void;
  onSelectPokemon: (id: number) => void;
  prefillPokemonId?: number | null;
  onClearPrefill?: () => void;
}

const CATEGORIES: CollectionEntry['categories'] = [
  '즐겨찾기',
  '육성예정',
  '교환예정',
  '레이드용',
  'PvP용',
];

const SPECIAL_FORMS: CollectionEntry['specialForm'][] = [
  '일반',
  '그림자',
  '반짝반짝',
  '정화',
  '메가',
  '다이맥스',
  '거다이맥스',
];

export const CollectionView: React.FC<CollectionViewProps> = ({
  allPokemon,
  collection,
  onSaveEntry,
  onDeleteEntry,
  onImportCollection,
  onSelectPokemon,
  prefillPokemonId,
  onClearPrefill,
}) => {
  const [filterCategory, setFilterCategory] = useState<'전체' | CollectionEntry['categories'][number]>('전체');
  const [modalOpen, setModalOpen] = useState<boolean>(Boolean(prefillPokemonId));
  const [editingUid, setEditingUid] = useState<string | null>(null);

  const initialSpecies = prefillPokemonId
    ? allPokemon.find((p) => p.id === prefillPokemonId) || null
    : null;

  const [speciesQuery, setSpeciesQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<PokemonSummary | null>(initialSpecies);
  const [cp, setCp] = useState<number>(2500);
  const [ivAtk, setIvAtk] = useState<number>(15);
  const [ivDef, setIvDef] = useState<number>(15);
  const [ivSta, setIvSta] = useState<number>(15);
  const [level, setLevel] = useState<number>(40);
  const [fastMove, setFastMove] = useState('');
  const [chargedMove, setChargedMove] = useState('');
  const [specialForm, setSpecialForm] = useState<CollectionEntry['specialForm']>('일반');
  const [categories, setCategories] = useState<CollectionEntry['categories']>(['레이드용']);
  const [memo, setMemo] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (prefillPokemonId) {
      const sp = allPokemon.find((p) => p.id === prefillPokemonId);
      if (sp) {
        setEditingUid(null);
        setSelectedSpecies(sp);
        setCp(sp.maxCp40 || 2500);
        setIvAtk(15);
        setIvDef(15);
        setIvSta(15);
        setLevel(40);
        setFastMove('');
        setChargedMove('');
        setSpecialForm('일반');
        setCategories(['레이드용']);
        setMemo('');
        setModalOpen(true);
      }
      onClearPrefill?.();
    }
  }, [prefillPokemonId, allPokemon, onClearPrefill]);

  const ivPercent = useMemo(() => {
    return Number((((ivAtk + ivDef + ivSta) / 45) * 100).toFixed(1));
  }, [ivAtk, ivDef, ivSta]);

  const speciesMatches = useMemo(() => {
    const q = speciesQuery.trim();
    if (!q) return [];
    return allPokemon
      .filter(
        (p) =>
          matchesKoreanQuery(p.nameKo, q) ||
          p.nameEn.toLowerCase().includes(q.toLowerCase()) ||
          String(p.id) === q.replace('#', '')
      )
      .slice(0, 6);
  }, [allPokemon, speciesQuery]);

  const filteredCollection = useMemo(() => {
    if (filterCategory === '전체') return collection;
    return collection.filter((item) => item.categories.includes(filterCategory));
  }, [collection, filterCategory]);

  const openNewModal = () => {
    setEditingUid(null);
    setSelectedSpecies(allPokemon.find((p) => p.id === 150) || allPokemon[0] || null);
    setSpeciesQuery('');
    setCp(2500);
    setIvAtk(15);
    setIvDef(15);
    setIvSta(15);
    setLevel(40);
    setFastMove('');
    setChargedMove('');
    setSpecialForm('일반');
    setCategories(['레이드용']);
    setMemo('');
    setModalOpen(true);
  };

  const openEditModal = (entry: CollectionEntry) => {
    setEditingUid(entry.uid);
    const sp = allPokemon.find((p) => p.id === entry.pokemonId) || {
      id: entry.pokemonId,
      nameKo: entry.nameKo,
      nameEn: entry.nameEn,
      types: entry.types,
      imageUrl: entry.imageUrl,
      generation: 1,
      regionKo: '',
      baseAttack: null,
      baseDefense: null,
      baseStamina: null,
      maxCp40: null,
      maxCp50: null,
      rarity: 'Standard',
      isReleased: true,
      hasMega: false,
      hasShadow: false,
      hasDynamax: false,
      hasGigantamax: false,
      hasRegional: false,
      raidScore: 0,
      evolutionFamilyNames: [],
    };
    setSelectedSpecies(sp);
    setCp(entry.cp);
    setIvAtk(entry.ivAtk);
    setIvDef(entry.ivDef);
    setIvSta(entry.ivSta);
    setLevel(entry.level);
    setFastMove(entry.fastMove);
    setChargedMove(entry.chargedMove);
    setSpecialForm(entry.specialForm);
    setCategories(entry.categories);
    setMemo(entry.memo);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpecies) return;
    const entry: CollectionEntry = {
      uid: editingUid || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      pokemonId: selectedSpecies.id,
      nameKo: selectedSpecies.nameKo,
      nameEn: selectedSpecies.nameEn,
      types: selectedSpecies.types,
      imageUrl: selectedSpecies.imageUrl,
      cp: Math.max(10, cp),
      ivAtk: Math.max(0, Math.min(15, ivAtk)),
      ivDef: Math.max(0, Math.min(15, ivDef)),
      ivSta: Math.max(0, Math.min(15, ivSta)),
      ivPercent,
      level: Math.max(1, Math.min(51, level)),
      fastMove: fastMove.trim(),
      chargedMove: chargedMove.trim(),
      specialForm,
      categories,
      memo: memo.trim(),
      createdAt: new Date().toISOString(),
    };
    onSaveEntry(entry);
    setModalOpen(false);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `go-dex-collection-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('JSON 배열 형식이 아닙니다.');
      const valid = parsed.filter(
        (item) => typeof item?.pokemonId === 'number' && typeof item?.cp === 'number'
      ) as CollectionEntry[];
      onImportCollection(valid);
      setImportFeedback(`${valid.length}마리의 포켓몬 데이터를 가져왔습니다.`);
    } catch {
      setImportFeedback('유효한 GO DEX 컬렉션 JSON 파일이 아닙니다.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 pt-24 pb-24 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            나의 컬렉션
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            회원가입 없이 브라우저(LocalStorage)에 안전하게 저장되며 JSON 파일로 백업·이동할 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={collection.length === 0}
            className="h-10 px-3.5 rounded-xl liquid-glass text-xs font-medium text-zinc-200 hover:text-white disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON 내보내기</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-3.5 rounded-xl liquid-glass text-xs font-medium text-zinc-200 hover:text-white inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>JSON 가져오기</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={openNewModal}
            className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>포켓몬 등록</span>
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="rounded-2xl bg-purple-500/15 border border-purple-400/35 px-4 py-3 text-xs text-purple-100 flex items-center justify-between">
          <span>{importFeedback}</span>
          <button type="button" onClick={() => setImportFeedback(null)} className="text-zinc-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['전체', ...CATEGORIES] as const).map((cat) => {
          const active = filterCategory === cat;
          const count =
            cat === '전체'
              ? collection.length
              : collection.filter((item) => item.categories.includes(cat)).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`h-9 px-3.5 rounded-xl text-xs font-medium border transition-colors ${
                active
                  ? 'bg-purple-600 border-purple-400 text-white'
                  : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
              }`}
            >
              {cat} <span className="font-mono-num opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Collection List or Empty State */}
      {filteredCollection.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-12 text-center space-y-4">
          <div className="text-base font-medium text-white">등록된 포켓몬이 없습니다</div>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            보유 중인 포켓몬의 CP, 개체값(IV), 기술, 특수 형태를 등록해 레이드 파티 분석과 육성 계획에 활용해 보세요.
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="h-11 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-medium text-white inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>첫 포켓몬 등록하기</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCollection.map((entry) => (
            <div key={entry.uid} className="liquid-glass rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectPokemon(entry.pokemonId)}
                  className="flex items-center gap-3.5 text-left hover:opacity-90"
                >
                  <PokemonArtwork
                    src={entry.imageUrl}
                    alt={entry.nameKo}
                    id={entry.pokemonId}
                    className="w-16 h-16 object-contain shrink-0"
                  />
                  <div>
                    <div className="text-xs text-zinc-400 font-mono-num">
                      #{String(entry.pokemonId).padStart(4, '0')} · {entry.specialForm} · Lv.{entry.level}
                    </div>
                    <div className="text-base font-semibold text-white">{entry.nameKo}</div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {entry.types.map((t) => (
                        <TypeBadge key={t} type={t} size="xs" />
                      ))}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(entry)}
                    aria-label="수정"
                    className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.uid)}
                    aria-label="삭제"
                    className="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/[0.03] border border-white/10 p-3 text-center">
                <div>
                  <div className="text-[11px] text-zinc-400">CP</div>
                  <div className="font-mono-num text-sm font-semibold text-white">
                    {entry.cp.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-400">개체값 (공/방/체)</div>
                  <div className="font-mono-num text-sm font-semibold text-purple-200">
                    {entry.ivAtk}/{entry.ivDef}/{entry.ivSta}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-400">IV %</div>
                  <div className="font-mono-num text-sm font-semibold text-fuchsia-300">
                    {entry.ivPercent}%
                  </div>
                </div>
              </div>

              {(entry.fastMove || entry.chargedMove) && (
                <div className="text-xs text-zinc-300">
                  기술: {entry.fastMove || '미입력'} / {entry.chargedMove || '미입력'}
                </div>
              )}

              {entry.memo && <p className="text-xs text-zinc-400">{entry.memo}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-zinc-400">
                <span>{entry.categories.join(' · ') || '미분류'}</span>
                {entry.categories.includes('즐겨찾기') && (
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-3xl liquid-glass-elevated p-6 sm:p-7 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                {editingUid ? '컬렉션 포켓몬 수정' : '새 포켓몬 등록'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Species Picker */}
            <div className="space-y-1.5 relative">
              <label className="text-xs text-zinc-400">포켓몬 종류</label>
              <input
                type="text"
                value={speciesQuery}
                onChange={(e) => setSpeciesQuery(e.target.value)}
                placeholder={
                  selectedSpecies
                    ? `선택됨: ${selectedSpecies.nameKo} (${selectedSpecies.nameEn}) - 변경하려면 검색`
                    : '포켓몬 이름 검색...'
                }
                className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white placeholder:text-zinc-400"
              />
              {speciesMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-16 z-40 rounded-xl bg-[#171124] border border-white/15 p-1.5 space-y-1 shadow-xl">
                  {speciesMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedSpecies(m);
                        setSpeciesQuery('');
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-white text-left"
                    >
                      <PokemonArtwork src={m.imageUrl} alt={m.nameKo} id={m.id} className="w-6 h-6 object-contain" />
                      <span>{m.nameKo}</span>
                      <span className="text-zinc-400">({m.nameEn})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">CP</label>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  value={cp}
                  onChange={(e) => setCp(Number(e.target.value) || 10)}
                  className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white font-mono-num"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">레벨</label>
                <input
                  type="number"
                  min={1}
                  max={51}
                  step={0.5}
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value) || 1)}
                  className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white font-mono-num"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">특수 형태</label>
                <select
                  value={specialForm}
                  onChange={(e) => setSpecialForm(e.target.value as CollectionEntry['specialForm'])}
                  className="w-full h-10 px-2 rounded-xl bg-[#171124] border border-white/12 text-xs text-white"
                >
                  {SPECIAL_FORMS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* IV Inputs */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">개체값 (0~15)</span>
                <span className="font-mono-num text-purple-300 font-semibold">자동 계산: {ivPercent}%</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: '공격', val: ivAtk, set: setIvAtk },
                  { label: '방어', val: ivDef, set: setIvDef },
                  { label: '체력', val: ivSta, set: setIvSta },
                ].map((iv) => (
                  <div key={iv.label} className="space-y-1">
                    <span className="text-[11px] text-zinc-400">{iv.label}</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={iv.val}
                      onChange={(e) => iv.set(Math.max(0, Math.min(15, Number(e.target.value) || 0)))}
                      className="w-full h-9 px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white font-mono-num"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Moves */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">노말 기술</label>
                <input
                  type="text"
                  value={fastMove}
                  onChange={(e) => setFastMove(e.target.value)}
                  placeholder="예: 사이코커터"
                  className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">스페셜 기술</label>
                <input
                  type="text"
                  value={chargedMove}
                  onChange={(e) => setChargedMove(e.target.value)}
                  placeholder="예: 사이코브레이크"
                  className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white"
                />
              </div>
            </div>

            {/* Categories */}
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400">분류 태그</label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setCategories((prev) =>
                          prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat]
                        )
                      }
                      className={`h-8 px-3 rounded-lg text-xs border ${
                        active
                          ? 'bg-purple-600/35 border-purple-400 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Memo */}
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">메모</label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="육성 목표, 교환 상대 메모 등..."
                className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/12 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300"
              >
                취소
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white"
              >
                저장하기
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
