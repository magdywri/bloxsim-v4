import React, { useEffect, useState } from 'react';
import {
  Check,
  Info,
  Loader2,
  ShoppingCart,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import type { MarketplaceItem } from '../types/app';
import { RECOMMENDATIONS_PREVIEW, SPONSORED_ITEMS } from '../data/catalog';
import { formatExactRobux } from '../utils/robux';
import { AvatarTryOnIcon, RobuxIcon } from './Icons';
import { MarketplaceItemArtwork } from './ItemArtwork';
import { Footer } from './Footer';

interface ItemDetailViewProps {
  item: MarketplaceItem;
  cartCount: number;
  onAddToCart: (itemId: string) => void;
  onOpenGiftModal: (item: MarketplaceItem) => void;
  onSelectItem: (item: MarketplaceItem) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  onShowToast: (msg: string) => void;
}

export function ItemDetailView({
  item,
  cartCount,
  onAddToCart,
  onOpenGiftModal,
  onSelectItem,
  language,
  onLanguageChange,
  onShowToast,
}: ItemDetailViewProps) {
  const [loading, setLoading] = useState(true);
  const [openingGift, setOpeningGift] = useState(false);
  const [favorited, setFavorited] = useState(false);

  // Realistic brief page refresh shimmer when navigating to PDP from Marketplace
  useEffect(() => {
    setLoading(true);
    setOpeningGift(false);
    const t = window.setTimeout(() => setLoading(false), 450);
    return () => window.clearTimeout(t);
  }, [item.id]);

  const handleGiftClick = () => {
    if (openingGift) return;
    setOpeningGift(true);
    window.setTimeout(() => {
      setOpeningGift(false);
      onOpenGiftModal(item);
    }, 340);
  };

  if (loading) {
    return (
      <main className="flex-1 min-w-0 bg-white dark:bg-[#121417] px-4 sm:px-8 pt-6 relative">
        <div className="absolute top-0 left-0 right-0 h-[2.5px] bg-[#E5E7EB] dark:bg-[#23262E] overflow-hidden">
          <div className="h-full w-3/4 bg-[#335FFF] animate-pulse rounded-r-full" />
        </div>
        <div className="max-w-[980px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-6 aspect-square rounded-2xl rbx-skeleton" />
          <div className="md:col-span-6 space-y-4">
            <div className="h-9 w-2/3 rounded rbx-skeleton" />
            <div className="h-4 w-1/3 rounded rbx-skeleton" />
            <div className="h-12 w-full rounded-xl rbx-skeleton mt-8" />
            <div className="h-12 w-full rounded-xl rbx-skeleton" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 min-w-0 bg-white dark:bg-[#121417] px-4 sm:px-8 pt-6">
      <div className="max-w-[980px] mx-auto">
        {/* Top 2-Column Product Hero matching image_e059f1be.png */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Left: Square Showcase */}
          <div className="md:col-span-6">
            <div className="aspect-square rounded-lg bg-[#F0F1F4] dark:bg-[#1E2025] overflow-hidden flex items-center justify-center">
              <MarketplaceItemArtwork
                imageSrc={item.heroSrc ?? item.imageSrc}
                alt={item.name}
                size="hero"
              />
            </div>

            <button
              type="button"
              onClick={() => setFavorited((f) => !f)}
              className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111216] dark:hover:text-white"
            >
              <Star
                className={`w-4 h-4 ${favorited ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
              />
              <span className="tabular-nums">{item.favorites}</span>
            </button>
          </div>

          {/* Right: Title, Price, Action Buttons & Spec Table */}
          <div className="md:col-span-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-tight text-[#111216] dark:text-white">
                  {item.name}
                </h1>
                <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-[14px] text-[#4B5563] dark:text-[#9CA3AF]">
                  <span>
                    By <strong className="font-semibold text-[#111216] dark:text-white">{item.creator}</strong>
                  </span>
                  {item.owned && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#111216] dark:text-white">
                      <span className="w-[18px] h-[18px] rounded-full bg-[#00B06F] text-white inline-flex items-center justify-center">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                      Item Owned
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onShowToast(`Item display options for ${item.name}`)}
                  aria-label="Item options"
                  className="p-2 rounded-lg hover:bg-[#F2F4F7] dark:hover:bg-[#252830]"
                >
                  <SlidersHorizontal className="w-5 h-5 text-[#4B5563] dark:text-[#D1D5DB]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(item.id);
                    onShowToast(`Updated "${item.name}" in cart`);
                  }}
                  aria-label="Add to cart"
                  className="p-2 rounded-lg hover:bg-[#F2F4F7] dark:hover:bg-[#252830] relative"
                >
                  <ShoppingCart className="w-5 h-5 text-[#4B5563] dark:text-[#D1D5DB]" />
                  <span className="absolute top-0.5 right-0.5 px-1 min-w-[16px] h-[16px] rounded-full bg-[#335FFF] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                </button>
              </div>
            </div>

            <div className="h-px bg-[#EBEDF0] dark:bg-[#2B2E35] my-4" />

            <p className="text-[13.5px] text-[#393B3D] dark:text-[#D1D5DB] mb-4">
              {item.owned
                ? 'This item is available in your inventory.'
                : 'Available for instant purchase or gifting.'}
            </p>

            <div className="flex items-center gap-14 mb-5">
              <span className="text-[13.5px] font-medium text-[#60646C] dark:text-[#9CA3AF]">Price</span>
              <div className="inline-flex items-center gap-1.5 text-[22px] font-bold tabular-nums tracking-[-0.015em] text-[#111216] dark:text-white">
                <RobuxIcon size={22} />
                <span>{formatExactRobux(item.price)}</span>
              </div>
            </div>

            {/* Primary Blue Try-On Button & Dark Gift Button */}
            <div className="space-y-2.5 mb-7 pl-0 sm:pl-[88px]">
              <button
                type="button"
                onClick={() => onShowToast(`Equipped "${item.name}" on your avatar`)}
                aria-label={`Try on ${item.name}`}
                className="w-full h-[46px] rounded-lg bg-[#0066FF] hover:bg-[#0055D4] text-white font-bold flex items-center justify-center transition-colors"
              >
                <AvatarTryOnIcon size={25} />
              </button>

              <button
                type="button"
                disabled={openingGift}
                onClick={handleGiftClick}
                data-testid="pdp-gift-btn"
                className="w-full h-[46px] rounded-lg bg-[#232527] hover:bg-[#191B1D] dark:bg-[#2B2E35] dark:hover:bg-[#363A44] dark:border dark:border-white/10 text-white text-[15.5px] font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {openingGift ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Gift'}
              </button>
            </div>

            {/* Spec Metadata Table */}
            <dl className="space-y-2.5 text-[13.5px]">
              <div className="grid grid-cols-12 gap-2">
                <dt className="col-span-4 text-[#60646C] dark:text-[#9CA3AF]">Tradable</dt>
                <dd className="col-span-8 font-medium">{item.tradable ? 'Yes' : 'No'}</dd>
              </div>
              <div className="grid grid-cols-12 gap-2">
                <dt className="col-span-4 text-[#60646C] dark:text-[#9CA3AF] inline-flex items-center gap-1">
                  Type <Info className="w-3.5 h-3.5" />
                </dt>
                <dd className="col-span-8 font-medium">{item.type}</dd>
              </div>
              <div className="grid grid-cols-12 gap-2">
                <dt className="col-span-4 text-[#60646C] dark:text-[#9CA3AF]">Placement</dt>
                <dd className="col-span-8 font-medium">{item.placement}</dd>
              </div>
              <div className="grid grid-cols-12 gap-2">
                <dt className="col-span-4 text-[#60646C] dark:text-[#9CA3AF]">Created</dt>
                <dd className="col-span-8 font-medium">{item.created}</dd>
              </div>
              <div className="grid grid-cols-12 gap-2">
                <dt className="col-span-4 text-[#60646C] dark:text-[#9CA3AF]">Description</dt>
                <dd className="col-span-8 leading-relaxed text-[#393B3D] dark:text-[#D1D5DB]">
                  {item.description}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Recommendations bordered card (7 columns matching image_52d3e520.png) */}
        <section className="mt-10 rounded-2xl border border-[#EBEDF0] dark:border-[#2B2E35] p-5 bg-white dark:bg-[#17191E]">
          <h2 className="text-[18px] font-bold mb-4">Recommendations</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3.5 items-start">
            {RECOMMENDATIONS_PREVIEW.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onSelectItem(rec)}
                className="flex flex-col text-left group w-full"
              >
                <div className="aspect-square rounded-xl bg-[#D5D8DC] dark:bg-[#23262E] overflow-hidden mb-1.5">
                  <MarketplaceItemArtwork imageSrc={rec.imageSrc} alt={rec.name} size="card" />
                </div>
                <div className="text-[12.5px] font-bold leading-snug line-clamp-2 group-hover:underline">
                  {rec.name}
                </div>
                {rec.creator !== 'Roblox' && (
                  <div className="text-[11px] text-[#60646C] dark:text-[#9CA3AF] truncate mt-0.5">
                    By {rec.creator}
                  </div>
                )}
                <div className="inline-flex items-center gap-1 text-[12.5px] font-bold tabular-nums mt-1">
                  <RobuxIcon size={13} />
                  <span>{formatExactRobux(rec.price)}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Sponsored (7 columns matching image_c14ce7c9.png) */}
        <section className="mt-8">
          <h2 className="text-[18px] font-bold mb-3.5 inline-flex items-center gap-1.5">
            Sponsored <Info className="w-4 h-4 text-[#8C929C]" />
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3.5 items-start">
            {SPONSORED_ITEMS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => onSelectItem(sp)}
                className="flex flex-col text-left group w-full"
              >
                <div className="aspect-square rounded-xl bg-[#D5D8DC] dark:bg-[#23262E] overflow-hidden mb-1.5">
                  <MarketplaceItemArtwork imageSrc={sp.imageSrc} alt={sp.name} size="card" />
                </div>
                <div className="text-[12.5px] font-bold leading-snug line-clamp-2 group-hover:underline">
                  {sp.name}
                </div>
                <div className="text-[11px] text-[#60646C] dark:text-[#9CA3AF] truncate mt-0.5">
                  By {sp.creator}
                </div>
                <div className="inline-flex items-center gap-1 text-[12.5px] font-bold tabular-nums mt-1">
                  <RobuxIcon size={13} />
                  <span>{formatExactRobux(sp.price)}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Included Items (6 columns matching image_f0db66a1.png) */}
        {item.includedParts && item.includedParts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[18px] font-bold mb-3.5">Included Items</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {item.includedParts.map((part) => (
                <div key={`${part.name}-${part.partType}`}>
                  <div className="aspect-square rounded-xl bg-[#CFD4D8] dark:bg-[#23262E] overflow-hidden mb-1.5">
                    <MarketplaceItemArtwork imageSrc={part.imageSrc} alt={part.name} size="card" />
                  </div>
                  <div className="text-[12.5px] font-bold leading-snug line-clamp-2">{part.name}</div>
                  <div className="text-[11px] text-[#60646C] dark:text-[#9CA3AF] truncate mt-0.5">
                    {part.partType}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer language={language} onLanguageChange={onLanguageChange} onShowInfo={onShowToast} />
    </main>
  );
}
