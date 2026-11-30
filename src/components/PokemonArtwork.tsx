import React, { useState } from 'react';

interface PokemonArtworkProps {
  src: string;
  alt: string;
  id: number;
  className?: string;
  priority?: boolean;
}

export const PokemonArtwork: React.FC<PokemonArtworkProps> = ({
  src,
  alt,
  id,
  className = '',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-purple-950/50 via-[#171124] to-[#090711] border border-white/10 text-zinc-400 select-none ${className}`}
        aria-label={alt}
      >
        <svg viewBox="0 0 64 64" className="w-10 h-10 opacity-60 mb-1" aria-hidden="true">
          <path d="M8 32a24 24 0 0 1 48 0H8z" fill="#7E22CE" />
          <path d="M8 32a24 24 0 0 0 48 0H8z" fill="#E4E4E7" />
          <rect x="8" y="30" width="48" height="4" fill="#181226" />
          <circle cx="32" cy="32" r="7" fill="#181226" />
          <circle cx="32" cy="32" r="4" fill="#FFFFFF" />
        </svg>
        <span className="font-mono-num text-[11px] text-zinc-500">#{String(id).padStart(4, '0')}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
