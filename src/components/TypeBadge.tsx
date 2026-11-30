import React from 'react';
import { PokemonTypeKey } from '../types/pokemon.ts';
import { TYPE_META_MAP } from '../lib/pogoTypes.ts';

interface TypeBadgeProps {
  type: PokemonTypeKey;
  size?: 'xs' | 'sm' | 'md';
}

export const TypeBadge: React.FC<TypeBadgeProps> = ({ type, size = 'sm' }) => {
  const meta = TYPE_META_MAP[type];
  if (!meta) return null;

  const sizeClass =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px]'
      : size === 'md'
      ? 'px-3 py-1 text-xs'
      : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap shrink-0 tracking-wide ${sizeClass}`}
      style={{
        backgroundColor: meta.bgTint,
        border: `1px solid ${meta.borderTint}`,
        color: '#F4F4F5',
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.hex }}
        aria-hidden="true"
      />
      <span>{meta.ko}</span>
    </span>
  );
};
