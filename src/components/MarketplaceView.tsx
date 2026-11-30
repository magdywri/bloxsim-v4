import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Search, ShoppingCart, Trash2, X } from 'lucide-react';
import type { MarketplaceItem } from '../types/app';
import { MARKETPLACE_ITEMS, MARKETPLACE_TAGS } from '../data/catalog';
import { formatExactRobux } from '../utils/robux';
import { RobuxIcon, VerifiedBadgeIcon } from './Icons';
import { MarketplaceItemArtwork } from './ItemArtwork';
import { Footer } from './Footer';

interface MarketplaceViewProps {
  initialSearch: string;
  cartIds: string[];
  onToggleCart: (itemId: string) => void;
  onClearCart: () => void;
  onSelectItem: (item: MarketplaceItem) => void;
  onGoBuyRobux: () => void;
  onCheckoutCart: (items: MarketplaceItem[]) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  onShowToast: (msg: string) => void;
}

export const MarketplaceView = React.memo(function MarketplaceView({
  initialSearch,
  cartIds,
  onToggleCart,
  onClearCart,
  onSelectItem,
  onGoBuyRobux,
  onCheckoutCart,
  language,
  onLanguageChange,
  onShowToast,
}: MarketplaceViewProps) {
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState('All');
  const [creatorFilter, setCreatorFilter] = useState('All Creators');
  const [priceFilter, setPriceFilter] = useState('Any Price');
  const [sortBy, setSortBy] = useState('Relevance');
  const [salesType, setSalesType] = useState('All');
  const [unavailableFilter, setUnavailableFilter] = useState('Hide');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  // Crisp page refresh shimmer when entering Marketplace
  useEffect(() => {
    setLoading(true);
    const t = window.setTimeout(() => setLoading(false), 320);
    return () => window.clearTimeout(t);
  }, []);

  const triggerFilterRefresh = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 180);
  };

  const filteredItems = useMemo(() => {
    let list = [...MARKETPLACE_ITEMS];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.creator.toLowerCase().includes(q) ||
          item.tags.some((t) => t.includes(q))
      );
    }
    if (category !== 'All') {
      list = list.filter((i) => i.category === category);
    }
    if (creatorFilter === 'Roblox') {
      list = list.filter((i) => i.creator === 'Roblox');
    } else if (creatorFilter === 'Community UGC') {
      list = list.filter((i) => i.creator !== 'Roblox');
    }
    if (priceFilter === 'Under 200') {
      list = list.filter((i) => i.price < 200);
    } else if (priceFilter === '200 - 1,000') {
      list = list.filter((i) => i.price >= 200 && i.price <= 1000);
    } else if (priceFilter === '1,000+') {
      list = list.filter((i) => i.price > 1000);
    }
    if (salesType !== 'All') {
      list = list.filter((i) => i.salesType === salesType);
    }
    if (activeTag) {
      list = list.filter((i) => i.tags.includes(activeTag));
    }
    if (sortBy === 'PriceLow') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'PriceHigh') {
      list.sort((a, b) => b.price - a.price);
    }
    return list;
  }, [search, category, creatorFilter, priceFilter, salesType, activeTag, sortBy]);

  const cartItems = useMemo(
    () => MARKETPLACE_ITEMS.filter((i) => cartIds.includes(i.id)),
    [cartIds]
  );

  const cartTotal = cartItems.reduce((sum, i) => sum + i.price, 0);

  return (
    <main className="flex-1 min-w-0 bg-white dark:bg-[#121417] px-4 sm:px-6 pt-5 relative">
      {/* Subtle top page-refresh progress bar */}
      {loading && (
        <div className="absolute top-0 left-0 right-0 h-[2.5px] bg-[#E5E7EB] dark:bg-[#23262E] overflow-hidden z-20">
          <div className="h-full w-2/3 bg-[#335FFF] animate-pulse rounded-r-full" />
        </div>
      )}

      <div className="max-w-[1140px] mx-auto">
        {/* Top Marketplace Header Row matching image_025f20d5.png */}
        <div className="flex flex-wrap items-center gap-3 mb-3.5">
          <h1 className="text-[28px] font-extrabold tracking-tight text-[#111216] dark:text-white mr-2">
            Marketplace
          </h1>

          <div className="flex items-center gap-2.5 flex-1 justify-end min-w-[260px]">
            <div className="relative flex-1 max-w-[380px]">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                aria-label="Search marketplace items"
                className="w-full h-[38px] pl-9 pr-3 rounded-lg bg-[#E9ECEF] dark:bg-[#1F2229] border border-transparent focus:border-[#335FFF] focus:bg-white dark:focus:bg-[#1E2025] text-[14px] outline-none transition-colors"
              />
            </div>

            <select
              aria-label="Primary category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                triggerFilterRefresh();
              }}
              className="hidden sm:block h-[38px] w-[170px] px-3 rounded-lg border border-[#C6CAD2] dark:border-[#373B44] bg-white dark:bg-[#1E2025] text-[13.5px] font-medium outline-none focus:border-[#335FFF]"
            >
              <option value="All">All</option>
              <option value="Characters">Characters</option>
              <option value="Accessories">Accessories</option>
              <option value="Clothing">Clothing</option>
            </select>

            <button
              type="button"
              onClick={onGoBuyRobux}
              className="h-[38px] px-4 rounded-lg bg-[#335FFF] hover:bg-[#254CE0] text-white text-[13.5px] font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              Buy Robux
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping cart with ${cartIds.length} items`}
              className="h-[38px] px-2.5 rounded-lg hover:bg-[#F2F4F7] dark:hover:bg-[#252830] flex items-center relative shrink-0"
            >
              <ShoppingCart className="w-[21px] h-[21px] text-[#393B3D] dark:text-white" strokeWidth={1.8} />
              <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#335FFF] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartIds.length}
              </span>
            </button>
          </div>
        </div>

        {/* Clean Borderless Dropdown Filter Row matching image_025f20d5.png */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-3.5 text-[#393B3D] dark:text-[#D1D5DB]">
          <select
            aria-label="Category filter"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              triggerFilterRefresh();
            }}
            className="bg-transparent text-[13.5px] font-medium outline-none cursor-pointer hover:text-[#111216] dark:hover:text-white"
          >
            <option value="All">All</option>
            <option value="Characters">Characters</option>
            <option value="Accessories">Accessories</option>
            <option value="Clothing">Clothing</option>
          </select>

          <select
            aria-label="Creator filter"
            value={creatorFilter}
            onChange={(e) => {
              setCreatorFilter(e.target.value);
              triggerFilterRefresh();
            }}
            className="bg-transparent text-[13.5px] font-medium outline-none cursor-pointer hover:text-[#111216] dark:hover:text-white"
          >
            <option value="All Creators">All Creators</option>
            <option value="Roblox">Roblox Official</option>
            <option value="Community UGC">Community UGC</option>
          </select>

          <select
            aria-label="Price filter"
            value={priceFilter}
            onChange={(e) => {
              setPriceFilter(e.target.value);
              triggerFilterRefresh();
            }}
            className="bg-transparent text-[13.5px] font-medium outline-none cursor-pointer hover:text-[#111216] dark:hover:text-white"
          >
            <option value="Any Price">Any Price</option>
            <option value="Under 200">Under 200</option>
            <option value="200 - 1,000">200 - 1,000</option>
            <option value="1,000+">1,000+</option>
          </select>

          <select
            aria-label="Sort items"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              triggerFilterRefresh();
            }}
            className="bg-transparent text-[13.5px] font-medium outline-none cursor-pointer hover:text-[#111216] dark:hover:text-white"
          >
            <option value="Relevance">Sort by Relevance</option>
            <option value="PriceHigh">Price: High to Low</option>
            <option value="PriceLow">Price: Low to High</option>
          </select>

          <select
            aria-label="Sales type filter"
            value={salesType}
            onChange={(e) => {
              setSalesType(e.target.value);
              triggerFilterRefresh();
            }}
            className="bg-transparent text-[13.5px] font-medium outline-none cursor-pointer hover:text-[#111216] dark:hover:text-white"
          >
            <option value="All">Sales Type</option>
            <option value="Buyable">Buyable</option>
            <option value="Limited">Limited</option>
          </select>

          <select
            aria-label="Unavailable items filter"
            value={unavailableFilter}
            onChange={(e) => setUnavailableFilter(e.target.value)}
            className="bg-transparent text-[13.5px] font-medium outline-none cursor-pointer hover:text-[#111216] dark:hover:text-white"
          >
            <option value="Hide">Unavailable Items</option>
            <option value="Show">Show Unavailable</option>
          </select>
        </div>

        {/* Category Filter Chips Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
          {MARKETPLACE_TAGS.map((tag) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setActiveTag(active ? null : tag);
                  triggerFilterRefresh();
                }}
                className={`px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#111216] text-white dark:bg-white dark:text-[#111216]'
                    : 'bg-[#E9ECEF] dark:bg-[#23262E] text-[#393B3D] dark:text-[#D1D5DB] hover:bg-[#DCE0E6] dark:hover:bg-[#2F333E]'
                }`}
              >
                {tag}
              </button>
            );
          })}
          <span className="w-8 h-8 rounded-full bg-white dark:bg-[#1E2025] border border-[#E3E5E8] dark:border-[#373B44] shadow-sm flex items-center justify-center shrink-0 text-[#60646C]">
            <ChevronRight className="w-4 h-4" />
          </span>
        </div>

        {/* Item Grid (Skeleton Refresh -> 7-Column Catalog matching image_025f20d5.png) */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-x-3.5 gap-y-5">
            {Array.from({ length: 21 }).map((_, idx) => (
              <div key={idx} className="space-y-2">
                <div className="aspect-square rounded-xl rbx-skeleton" />
                <div className="h-3.5 w-4/5 rounded rbx-skeleton" />
                <div className="h-3 w-3/5 rounded rbx-skeleton" />
                <div className="h-3 w-2/5 rounded rbx-skeleton" />
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-16 text-center text-[#6B7280]">
            <p className="text-[15px] font-semibold">No Marketplace items matched your filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setCreatorFilter('All Creators');
                setPriceFilter('Any Price');
                setSalesType('All');
                setActiveTag(null);
              }}
              className="mt-3 px-4 py-2 rounded-lg bg-[#335FFF] text-white text-[13px] font-bold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-x-3.5 gap-y-5">
            {filteredItems.map((item) => {
              const inCart = cartIds.includes(item.id);
              return (
                <div key={item.id} className="group flex flex-col [content-visibility:auto]">
                  <div className="relative aspect-square rounded-xl bg-[#F4F5F7] dark:bg-[#1E2025] overflow-hidden mb-2">
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      data-testid={`marketplace-item-${item.id}`}
                      aria-label={`View ${item.name}`}
                      className="w-full h-full block transition-transform duration-150 group-hover:scale-[1.03]"
                    >
                      <MarketplaceItemArtwork imageSrc={item.imageSrc} alt={item.name} size="card" />
                    </button>

                    {/* Hover Add button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCart(item.id);
                      }}
                      className={`absolute left-2 right-2 bottom-2 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
                        inCart
                          ? 'bg-[#335FFF] text-white opacity-100'
                          : 'bg-[#111216]/90 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-[#111216]'
                      }`}
                    >
                      {inCart ? 'Added' : 'Add'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="text-left"
                  >
                    <div className="text-[13px] font-bold text-[#111216] dark:text-white truncate hover:underline leading-snug">
                      {item.name}
                    </div>
                    <div className="flex items-center gap-1 text-[11.5px] text-[#60646C] dark:text-[#9CA3AF] truncate mt-0.5">
                      <span className="truncate">By {item.creator}</span>
                      {item.creatorVerified && <VerifiedBadgeIcon size={12} />}
                    </div>
                    <div className="flex items-center gap-1 mt-1 text-[13px] font-bold tabular-nums text-[#111216] dark:text-white">
                      <RobuxIcon size={14} />
                      <span>{formatExactRobux(item.price)}</span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cart Drawer Modal */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart"
        >
          <div className="w-full max-w-[420px] rounded-2xl bg-white dark:bg-[#1E2025] border border-[#E5E7EB] dark:border-[#31353E] shadow-2xl overflow-hidden animate-modal-pop">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EBEDF0] dark:border-[#2C3038]">
              <h2 className="text-[16px] font-bold">Shopping Cart ({cartItems.length})</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 max-h-[340px] overflow-y-auto space-y-3">
              {cartItems.length === 0 ? (
                <p className="text-center text-[13px] text-[#6B7280] py-8">Your cart is empty.</p>
              ) : (
                cartItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-[#F4F5F7] dark:bg-[#262932] shrink-0 overflow-hidden">
                        <MarketplaceItemArtwork imageSrc={item.imageSrc} alt={item.name} size="mini" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold truncate">{item.name}</div>
                        <div className="flex items-center gap-1 text-[12px] font-semibold tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                          <RobuxIcon size={12} />
                          <span>{formatExactRobux(item.price)}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleCart(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="px-5 py-4 border-t border-[#EBEDF0] dark:border-[#2C3038] space-y-3">
                <div className="flex items-center justify-between text-[14px] font-bold">
                  <span>Total</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <RobuxIcon size={16} />
                    {formatExactRobux(cartTotal)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onCheckoutCart(cartItems);
                      setCartOpen(false);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#335FFF] hover:bg-[#254CE0] text-white text-[14px] font-bold"
                  >
                    Buy All
                  </button>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="px-4 py-2.5 rounded-xl bg-[#EBEDF0] dark:bg-[#2A2E37] text-[13px] font-semibold"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Footer language={language} onLanguageChange={onLanguageChange} onShowInfo={onShowToast} />
    </main>
  );
});
