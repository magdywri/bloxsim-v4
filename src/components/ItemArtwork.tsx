import React, { useEffect, useState } from 'react';
import type { BannerOption } from '../types/app';
import { resolveBundledAsset } from '../assets/bundleAssets';

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const LOCAL_EXTRACTED_AVATARS: Record<string, string> = {
  sxb_1: '/assets/extracted/avatar-sxb1.png',
  xxzezogg: '/assets/extracted/avatar-sxb1.png',
  tusirena96: '/assets/extracted/avatar-tusirena96.png',
  l1_bluewins: '/assets/extracted/avatar-L1_blueWINS.png',
  hearts4_razz: '/assets/extracted/avatar-HEARTS4_RAZZ.png',
  princessqueenwwwwww: '/assets/extracted/avatar-HEARTS4_RAZZ.png',
  '112': '/assets/extracted/avatar-112.png',
  rose3339356: '/assets/extracted/avatar-112.png',
};

const AVATAR_PALETTES = [
  { bg: '#EAECEF', skin: '#F4C9A8', hair: '#1E1B24', shirt: '#1E293B', accent: '#335FFF' },
  { bg: '#EEF0F4', skin: '#E9B996', hair: '#3B1D5A', shirt: '#111827', accent: '#A855F7' },
  { bg: '#E9F2F0', skin: '#F6D5B8', hair: '#27272A', shirt: '#0F766E', accent: '#14B8A6' },
  { bg: '#F4EFE6', skin: '#E2A87E', hair: '#451A03', shirt: '#1D4ED8', accent: '#F59E0B' },
  { bg: '#F2EBF0', skin: '#F7D2BE', hair: '#831843', shirt: '#18181B', accent: '#EC4899' },
  { bg: '#E8F0F6', skin: '#F2C5A0', hair: '#0F172A', shirt: '#334155', accent: '#0EA5E9' },
];

export const UserAvatar = React.memo(function UserAvatar({
  seed,
  avatarUrl,
  size = 36,
  className = '',
}: {
  seed: string;
  avatarUrl?: string;
  size?: number;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const lower = (seed || 'player').toLowerCase();
  const candidateSrc = resolveBundledAsset(avatarUrl || LOCAL_EXTRACTED_AVATARS[lower]);

  useEffect(() => {
    setImgFailed(false);
  }, [candidateSrc]);

  const resolvedSrc = !imgFailed ? candidateSrc : undefined;

  if (resolvedSrc) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-full overflow-hidden shrink-0 bg-[#ECEEF2] dark:bg-[#272A32] border border-black/[0.06] dark:border-white/10 ${className}`}
      >
        <img
          src={resolvedSrc}
          alt={seed}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const h = hashSeed(lower);
  const pal = AVATAR_PALETTES[h % AVATAR_PALETTES.length];

  return (
    <div
      style={{ width: size, height: size, backgroundColor: pal.bg }}
      className={`rounded-full overflow-hidden shrink-0 flex items-center justify-center border border-black/10 dark:border-white/10 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill={pal.bg} />
        <path d="M14 64C14 46 21 41 32 41C43 41 50 46 50 64Z" fill={pal.shirt} />
        <rect x="27" y="42" width="10" height="22" rx="2" fill={pal.accent} opacity="0.85" />
        <rect x="22.5" y="17" width="19" height="21" rx="8" fill={pal.skin} />
        {h % 3 === 0 ? (
          <path d="M20 25C20 14 25 11 32 11C39 11 44 14 44 25L41 21H23Z" fill={pal.hair} />
        ) : h % 3 === 1 ? (
          <path d="M21 22C21 14 26 12 32 12C38 12 43 14 43 22H21Z" fill={pal.accent} />
        ) : (
          <path d="M21 26C21 14 27 11 32 11C37 11 43 14 43 26C41 21 37 19 32 19C27 19 23 21 21 26Z" fill={pal.hair} />
        )}
        <circle cx="28.5" cy="27" r="1.5" fill="#111216" />
        <circle cx="35.5" cy="27" r="1.5" fill="#111216" />
        <path d="M29 32.2Q32 34.5 35 32.2" stroke="#111216" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
});

export function BannerArtwork({
  banner,
  compact = false,
}: {
  banner: BannerOption;
  compact?: boolean;
}) {
  const thumbSrc = resolveBundledAsset(banner.thumbSrc);
  const heroSrc = resolveBundledAsset(banner.heroSrc);

  const [thumbFailed, setThumbFailed] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);

  useEffect(() => {
    setThumbFailed(false);
    setHeroFailed(false);
  }, [thumbSrc, heroSrc]);

  if (compact) {
    return (
      <div
        className="w-[64px] h-[38px] rounded-md overflow-hidden relative shrink-0 border border-black/15 flex items-center justify-center"
        style={{
          background: `linear-gradient(120deg, ${banner.accentFrom} 0%, ${banner.accentTo} 100%)`,
        }}
      >
        {thumbSrc && !thumbFailed ? (
          <img
            src={thumbSrc}
            alt={banner.title}
            onError={() => setThumbFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-[9px] font-bold text-white/90 tracking-tight px-1 truncate">
            {banner.title}
          </span>
        )}
      </div>
    );
  }

  // Exact full-width Steal a Brainrot hero banner with clean branded gradient fallback
  if (heroSrc && !heroFailed) {
    return (
      <div className="relative w-full h-[106px] sm:h-[116px] rounded-t-xl overflow-hidden bg-[#0E1015] select-none">
        <img
          src={heroSrc}
          alt={banner.title}
          onError={() => setHeroFailed(true)}
          className="w-full h-full object-cover object-center"
        />
      </div>
    );
  }

  // Selectable banners (and hero fallback) render atmospheric gradient + cropped artwork when available
  return (
    <div
      className="relative w-full h-[106px] sm:h-[116px] rounded-t-xl overflow-hidden flex items-center justify-between px-5 sm:px-6 select-none"
      style={{
        background: `linear-gradient(105deg, ${banner.accentFrom} 0%, ${banner.accentTo} 68%, #0E1015 100%)`,
      }}
    >
      {thumbSrc && !thumbFailed && (
        <img
          src={thumbSrc}
          alt=""
          aria-hidden="true"
          onError={() => setThumbFailed(true)}
          className="absolute right-0 top-0 h-full w-[58%] object-cover opacity-55 [mask-image:linear-gradient(to_right,transparent,black_40%)]"
        />
      )}
      <div className="relative z-10 flex items-center gap-4">
        <div
          className="w-[74px] h-[46px] rounded-lg overflow-hidden border border-white/20 shadow-lg shrink-0 flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, ${banner.accentTo} 0%, #0E1015 100%)`,
          }}
        >
          {thumbSrc && !thumbFailed ? (
            <img
              src={thumbSrc}
              alt={banner.title}
              onError={() => setThumbFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[10px] font-extrabold text-white/90 tracking-wide">ROBLOX</span>
          )}
        </div>
        <div>
          <div className="text-white font-bold text-[15px] sm:text-[16px] leading-snug tracking-tight drop-shadow">
            {banner.title}
          </div>
          <div className="text-white/85 text-[13px] font-medium mt-0.5 drop-shadow">
            {banner.subtitle}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BannerBadgeIcon({
  banner,
}: {
  banner: BannerOption;
}) {
  const thumbSrc = resolveBundledAsset(banner.thumbSrc);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [thumbSrc]);

  return (
    <div
      className="w-full h-full overflow-hidden flex items-center justify-center"
      style={{
        background: `linear-gradient(135deg, ${banner.accentFrom} 0%, ${banner.accentTo} 100%)`,
      }}
    >
      {thumbSrc && !failed ? (
        <img
          src={thumbSrc}
          alt={banner.title}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-[9px] font-extrabold text-white/90 tracking-tight">RBX</span>
      )}
    </div>
  );
}

/**
 * Renders the real cropped Roblox 3D item PNGs bundled via Vite with clean placeholder fallback.
 */
export const MarketplaceItemArtwork = React.memo(function MarketplaceItemArtwork({
  imageSrc,
  alt = 'Marketplace item',
  size = 'card',
}: {
  imageSrc: string;
  alt?: string;
  size?: 'card' | 'hero' | 'mini';
}) {
  const resolvedSrc = resolveBundledAsset(imageSrc);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (failed || !resolvedSrc) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-[#F2F4F7] dark:bg-[#23262E] text-[#8C929C] px-2 text-center">
        <span className="text-[11px] font-extrabold tracking-wider">ROBLOX</span>
        {size !== 'mini' && alt && (
          <span className="text-[10px] font-medium text-[#9CA3AF] line-clamp-1 max-w-full">
            {alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={size === 'hero' ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={`w-full h-full select-none ${
        size === 'hero' ? 'object-contain' : 'object-cover'
      }`}
    />
  );
});
