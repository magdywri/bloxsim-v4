import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Loader2,
  Search,
  UserX,
  Users,
  X,
} from 'lucide-react';
import type { Friend, SendModalState } from '../types/app';
import { formatExactRobux, sanitizeSearchQuery, searchRecipients } from '../utils/robux';
import {
  fetchLiveRobloxProfile,
  getCachedSearchSync,
  searchLiveRobloxUsersDetailed,
} from '../utils/robloxApi';
import { RobloxPlusIcon, RobuxIcon, VerifiedBadgeIcon } from './Icons';
import { MarketplaceItemArtwork, UserAvatar } from './ItemArtwork';

interface SendRobuxModalProps {
  state: SendModalState;
  robuxBalance: number;
  friends: Friend[];
  allowSpacesInSearch: boolean;
  newPhoneModels: boolean;
  onUpdateState: (updater: (prev: SendModalState) => SendModalState) => void;
  onClose: () => void;
  onGoToBuyRobux: () => void;
  onExecuteSend: () => void;
}

const PRESET_AMOUNTS = [25, 50, 100, 200];

export function SendRobuxModal({
  state,
  robuxBalance,
  friends,
  allowSpacesInSearch,
  newPhoneModels,
  onUpdateState,
  onClose,
  onGoToBuyRobux,
  onExecuteSend,
}: SendRobuxModalProps) {
  const [liveResults, setLiveResults] = useState<Friend[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [searchApiError, setSearchApiError] = useState(false);

  const { matchedFriends } = useMemo(
    () => searchRecipients(state.searchQuery, friends, allowSpacesInSearch),
    [state.searchQuery, friends, allowSpacesInSearch]
  );

  // Live Roblox API search (0ms on cache hit, 130ms debounce for snappy manual typing, zero fake users)
  useEffect(() => {
    if (!state.open || state.step !== 'search') {
      setLiveResults([]);
      setIsSearchingLive(false);
      setSearchedQuery('');
      setSearchApiError(false);
      return;
    }

    if (state.drivenByBot) {
      setLiveResults([]);
      setIsSearchingLive(false);
      setSearchedQuery('');
      setSearchApiError(false);
      return;
    }

    const q = state.searchQuery.trim();
    if (q.length < 2) {
      setLiveResults([]);
      setIsSearchingLive(false);
      setSearchedQuery('');
      setSearchApiError(false);
      return;
    }

    const syncCached = getCachedSearchSync(q);
    if (syncCached !== undefined) {
      setLiveResults(syncCached);
      setIsSearchingLive(false);
      setSearchedQuery(q);
      setSearchApiError(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingLive(true);
    setSearchApiError(false);

    const timer = window.setTimeout(async () => {
      try {
        const outcome = await searchLiveRobloxUsersDetailed(q, controller.signal);
        if (!controller.signal.aborted) {
          setLiveResults(outcome.results);
          setSearchApiError(outcome.apiError);
          setSearchedQuery(q);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingLive(false);
        }
      }
    }, 130);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [state.open, state.step, state.searchQuery, state.drivenByBot]);

  // Only show genuine Roblox users (never invent fake placeholder users when not found)
  const peopleResults = useMemo(() => {
    if (state.drivenByBot) {
      if (state.botPrefetchedRecipient) {
        return [state.botPrefetchedRecipient];
      }
      return [];
    }
    const q = state.searchQuery.trim();
    if (q.length < 2) return [];
    const friendUsernames = new Set(matchedFriends.map((f) => f.username.toLowerCase()));
    return liveResults.filter((p) => !friendUsernames.has(p.username.toLowerCase()));
  }, [
    state.drivenByBot,
    state.botPrefetchedRecipient,
    state.searchQuery,
    matchedFriends,
    liveResults,
  ]);

  if (!state.open) return null;

  const isGift = state.mode === 'gift' && state.giftItem !== null;
  const headerTitle = isGift ? 'Send Gift' : 'Send Robux';
  const effectiveAmount = isGift && state.giftItem ? state.giftItem.price : state.amount;

  const handleSelectRecipient = (recipient: Friend) => {
    onUpdateState((prev) => ({
      ...prev,
      selectedRecipient: recipient,
      step: 'amount',
      amount: prev.mode === 'gift' && prev.giftItem ? prev.giftItem.price : 0,
    }));

    // Hydrate real Roblox headshot + exact join year in background (non-blocking)
    fetchLiveRobloxProfile(recipient.username)
      .then((live) => {
        if (!live.avatarUrl && !live.joinedYear) return;
        onUpdateState((prev) => {
          if (
            !prev.selectedRecipient ||
            prev.selectedRecipient.username.toLowerCase() !== recipient.username.toLowerCase()
          ) {
            return prev;
          }
          return {
            ...prev,
            selectedRecipient: {
              ...prev.selectedRecipient,
              displayName: live.displayName || prev.selectedRecipient.displayName,
              avatarUrl: live.avatarUrl || prev.selectedRecipient.avatarUrl,
              hasVerifiedBadge: live.hasVerifiedBadge,
              joinedYear: live.joinedYear || prev.selectedRecipient.joinedYear,
              joinedDate: live.joinedDate || prev.selectedRecipient.joinedDate,
            },
          };
        });
      })
      .catch(() => {});
  };

  const handleNextFromAmount = () => {
    if (effectiveAmount <= 0) return;
    if (effectiveAmount > robuxBalance) {
      onUpdateState((prev) => ({ ...prev, step: 'insufficient' }));
    } else {
      onUpdateState((prev) => ({ ...prev, step: 'confirm' }));
    }
  };

  const handleBack = () => {
    if (state.step === 'amount') {
      onUpdateState((prev) => ({ ...prev, step: 'search', selectedRecipient: null }));
    } else if (state.step === 'confirm' || state.step === 'insufficient') {
      onUpdateState((prev) => ({ ...prev, step: 'amount' }));
    } else {
      onClose();
    }
  };

  const modalPositionClasses = newPhoneModels
    ? 'items-end sm:items-center'
    : 'items-center';

  const modalRadiusClasses = newPhoneModels
    ? 'rounded-t-2xl sm:rounded-2xl'
    : 'rounded-2xl';

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/45 flex justify-center ${modalPositionClasses} p-0 sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-label={headerTitle}
    >
      <div
        className={`w-full max-w-[444px] ${modalRadiusClasses} bg-white dark:bg-[#1E2025] text-[#111216] dark:text-white shadow-2xl border border-[#E5E7EB] dark:border-[#31353E] overflow-hidden animate-modal-pop`}
      >
        {/* Top Modal Header (exact Roblox Plus icon + sleek Send Robux title + crisp Robux icon & light-medium balance + thin X) */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EBEDF0] dark:border-[#2C3038]">
          <div className="flex items-center gap-2.5">
            {state.step === 'amount' && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className="p-1 -ml-1 rounded-md text-[#111216] dark:text-white hover:bg-black/5 dark:hover:bg-white/10"
              >
                <ArrowLeft className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>
            )}
            <RobloxPlusIcon size={22} className="text-[#191B1D] dark:text-white shrink-0" />
            <h2 className="text-[19px] font-semibold tracking-[-0.015em] leading-none text-[#111216] dark:text-white">
              {headerTitle}
            </h2>
          </div>

          <div className="flex items-center gap-3.5">
            <div
              data-testid="send-modal-balance"
              className="inline-flex items-center gap-1.5 text-[16px] font-medium tracking-[-0.01em] tabular-nums text-[#191B1D] dark:text-[#F3F4F6]"
            >
              <RobuxIcon size={19} />
              <span>{formatExactRobux(robuxBalance)}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1 -mr-1 rounded-md text-[#585D67] hover:text-[#111216] dark:text-[#9CA3AF] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <X className="w-[19px] h-[19px]" strokeWidth={1.55} />
            </button>
          </div>
        </div>

        {/* STEP 1: Search & Friends List */}
        {state.step === 'search' && (
          <div className="px-5 pb-5 pt-3.5">
            {isGift && state.giftItem && (
              <div className="mb-3.5 p-2.5 rounded-xl bg-[#F4F5F7] dark:bg-[#262932] flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-white dark:bg-[#1E2025] border border-black/5 overflow-hidden shrink-0">
                  <MarketplaceItemArtwork
                    imageSrc={state.giftItem.imageSrc}
                    alt={state.giftItem.name}
                    size="mini"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold truncate">{state.giftItem.name}</div>
                  <div className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#4B5563] dark:text-[#9CA3AF] tabular-nums">
                    <RobuxIcon size={13} />
                    <span>{formatExactRobux(state.giftItem.price)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="relative mb-4">
              <Search className="w-4 h-4 text-[#4B5563] dark:text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus={!state.drivenByBot}
                value={state.searchQuery}
                onChange={(e) => {
                  const cleaned = sanitizeSearchQuery(e.target.value, allowSpacesInSearch);
                  onUpdateState((prev) => ({ ...prev, searchQuery: cleaned }));
                }}
                placeholder="Search"
                aria-label="Search recipient username"
                data-testid="send-search-input"
                className="w-full h-[42px] pl-11 pr-10 rounded-full bg-white dark:bg-[#23262E] border border-[#D4D7DC] dark:border-[#3A3E48] focus:border-[#335FFF] text-[14.5px] outline-none transition-colors"
              />
              {isSearchingLive && (
                <Loader2 className="w-4 h-4 text-[#335FFF] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>

            <div className="h-[315px] overflow-y-auto pr-1 space-y-4">
              {matchedFriends.length > 0 && (
                <div>
                  <h3 className="text-[14px] font-bold text-[#111216] dark:text-white mb-2">
                    My friends ({matchedFriends.length})
                  </h3>
                  <div className="space-y-1">
                    {matchedFriends.map((friend) => (
                      <button
                        key={friend.id}
                        type="button"
                        onClick={() => handleSelectRecipient(friend)}
                        className="w-full flex items-center gap-3.5 p-2 rounded-xl hover:bg-[#F2F4F7] dark:hover:bg-[#282C35] transition-colors text-left"
                      >
                        <UserAvatar seed={friend.avatarSeed} avatarUrl={friend.avatarUrl} size={46} />
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-bold truncate flex items-center gap-1.5">
                            <span>{friend.displayName}</span>
                            {friend.hasVerifiedBadge && <VerifiedBadgeIcon size={14} />}
                          </div>
                          {friend.username.toLowerCase() !== friend.displayName.toLowerCase() && (
                            <div className="text-[12px] text-[#6B7280] truncate">@{friend.username}</div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {peopleResults.length > 0 && (
                <div>
                  <h3 className="text-[14px] font-bold text-[#111216] dark:text-white mb-2 flex items-center gap-2">
                    <span>People ({peopleResults.length})</span>
                    {isSearchingLive && (
                      <span className="text-[11px] font-medium text-[#6B7280]">Searching Roblox...</span>
                    )}
                  </h3>
                  <div className="space-y-1">
                    {peopleResults.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        data-testid={`recipient-result-${person.username}`}
                        onClick={() => handleSelectRecipient(person)}
                        className="w-full flex items-center gap-3.5 p-2 rounded-xl hover:bg-[#F2F4F7] dark:hover:bg-[#282C35] transition-colors text-left"
                      >
                        <UserAvatar seed={person.avatarSeed} avatarUrl={person.avatarUrl} size={46} />
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-bold truncate flex items-center gap-1.5">
                            <span>{person.displayName}</span>
                            {person.hasVerifiedBadge && <VerifiedBadgeIcon size={14} />}
                          </div>
                          <div className="text-[12px] text-[#6B7280] truncate">@{person.username}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedFriends.length === 0 && peopleResults.length === 0 && (
                <div
                  data-testid="search-empty-state"
                  className="h-[225px] flex flex-col items-center justify-center text-center px-6 gap-2"
                >
                  {isSearchingLive || state.drivenByBot ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-[#335FFF]" />
                      <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                        Searching Roblox accounts...
                      </p>
                    </>
                  ) : state.searchQuery.trim().length >= 2 && searchedQuery === state.searchQuery.trim() ? (
                    <>
                      <div className="w-11 h-11 rounded-full bg-[#F3F4F6] dark:bg-[#282C35] flex items-center justify-center text-[#6B7280] dark:text-[#9CA3AF] mb-0.5">
                        <UserX className="w-5 h-5" strokeWidth={1.75} />
                      </div>
                      <p className="text-[14px] font-semibold text-[#111216] dark:text-white">
                        {searchApiError
                          ? 'Could not search Roblox right now'
                          : `No Roblox user found for "${state.searchQuery.trim()}"`}
                      </p>
                      <p className="text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF] max-w-[290px]">
                        {searchApiError
                          ? 'Roblox took too long to respond. Try typing again in a moment.'
                          : 'This username does not exist on Roblox. Check the spelling and try another username.'}
                      </p>
                    </>
                  ) : (
                    <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                      Type at least 2 characters to search Roblox players.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Enter Amount (or Gift Preview) */}
        {state.step === 'amount' && state.selectedRecipient && (
          <div className="px-6 pb-6 pt-5 flex flex-col items-center text-center">
            <UserAvatar
              seed={state.selectedRecipient.avatarSeed}
              avatarUrl={state.selectedRecipient.avatarUrl}
              size={72}
            />
            <div className="mt-2.5 text-[16px] font-bold flex items-center gap-1.5">
              <span>{state.selectedRecipient.displayName}</span>
              {state.selectedRecipient.hasVerifiedBadge && <VerifiedBadgeIcon size={15} />}
            </div>

            {isGift && state.giftItem ? (
              <div className="mt-4 mb-5 flex flex-col items-center">
                <div className="w-24 h-24 rounded-xl bg-[#F4F5F7] dark:bg-[#262932] overflow-hidden mb-2.5">
                  <MarketplaceItemArtwork
                    imageSrc={state.giftItem.imageSrc}
                    alt={state.giftItem.name}
                    size="card"
                  />
                </div>
                <div className="text-[14.5px] font-bold">{state.giftItem.name}</div>
                <div className="mt-2 inline-flex items-center gap-1.5 text-[24px] font-extrabold tabular-nums">
                  <RobuxIcon size={24} />
                  <span>{formatExactRobux(state.giftItem.price)}</span>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-5 mb-6 flex items-center justify-center gap-2.5">
                  <RobuxIcon size={32} />
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Robux amount to send"
                    data-testid="send-amount-input"
                    value={state.amount === 0 ? '0' : String(state.amount)}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^0-9]/g, '');
                      const num = digits ? Math.min(99_999_999, parseInt(digits, 10)) : 0;
                      onUpdateState((prev) => ({ ...prev, amount: num }));
                    }}
                    style={{ width: `${Math.max(1.2, String(state.amount).length * 0.65 + 0.45)}em` }}
                    className="max-w-[220px] text-[38px] font-semibold tracking-[-0.02em] tabular-nums text-left bg-transparent outline-none focus:text-[#335FFF]"
                  />
                </div>

                {/* Preset Amount Buttons */}
                <div className="grid grid-cols-4 gap-2.5 w-full max-w-[330px] mb-6">
                  {PRESET_AMOUNTS.map((preset) => {
                    const active = state.amount === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onUpdateState((prev) => ({ ...prev, amount: preset }))}
                        className={`flex items-center justify-center gap-1 py-2.5 rounded-xl text-[13.5px] font-semibold tabular-nums border transition-colors ${
                          active
                            ? 'bg-[#EEF2FF] dark:bg-[#283152] border-[#335FFF] text-[#111216] dark:text-white'
                            : 'bg-[#DFE2E7] hover:bg-[#D3D7DF] dark:bg-[#2B2F3A] dark:hover:bg-[#353A47] border-transparent text-[#111216] dark:text-white'
                        }`}
                      >
                        <RobuxIcon size={15} />
                        <span>{preset}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <button
              type="button"
              disabled={effectiveAmount <= 0}
              onClick={handleNextFromAmount}
              data-testid="send-next-btn"
              className="w-full py-3.5 rounded-xl bg-[#335FFF] hover:bg-[#254CE0] disabled:bg-[#8FA9FF] disabled:cursor-not-allowed text-white text-[15.5px] font-bold transition-colors"
            >
              Next
            </button>

            <p className="mt-3 text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF]">
              Robux are sent instantly with no fees
            </p>
          </div>
        )}

        {/* STEP 3A: Insufficient Balance */}
        {state.step === 'insufficient' && (
          <div className="px-6 pb-7 pt-6 flex flex-col items-center text-center">
            <div className="w-12 h-12 flex items-center justify-center text-[#111216] dark:text-white mb-3">
              <AlertTriangle className="w-10 h-10" strokeWidth={1.75} />
            </div>
            <p className="text-[14px] font-medium text-[#393B3D] dark:text-[#D1D5DB] mb-6">
              Buy {formatExactRobux(effectiveAmount)} Robux to complete this transaction.
            </p>
            <button
              type="button"
              onClick={onGoToBuyRobux}
              data-testid="insufficient-buy-btn"
              className="w-full py-3 rounded-xl bg-[#335FFF] hover:bg-[#254CE0] text-white text-[15px] font-bold transition-colors"
            >
              Buy
            </button>
          </div>
        )}

        {/* STEP 3B: Confirmation (exact soft-gray recipient card + amount card) */}
        {state.step === 'confirm' && state.selectedRecipient && (
          <div className="px-5 pb-6 pt-4 flex flex-col items-center text-center">
            <div className="w-full rounded-2xl bg-[#F7F8FA] dark:bg-[#23262E] px-4 py-5 flex flex-col items-center">
              <UserAvatar
                seed={state.selectedRecipient.avatarSeed}
                avatarUrl={state.selectedRecipient.avatarUrl}
                size={64}
              />
              <div className="mt-2.5 text-[16px] font-bold flex items-center gap-1.5">
                <span>{state.selectedRecipient.displayName}</span>
                {state.selectedRecipient.hasVerifiedBadge && <VerifiedBadgeIcon size={15} />}
              </div>
              <div className="text-[13px] text-[#60646C] dark:text-[#9CA3AF]">
                @{state.selectedRecipient.username}
              </div>

              {/* Connection metadata matching Roblox confirmation layout */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-[12px] text-[#4B5563] dark:text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 opacity-75" />
                  Connected {state.selectedRecipient.connectedYears} years
                </span>
                <span className="text-[#9CA3AF]">·</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 opacity-75" />
                  {state.selectedRecipient.mutualConnections} mutual Connections
                </span>
                <span className="inline-flex items-center gap-1 w-full justify-center">
                  <Clock className="w-3.5 h-3.5 opacity-75" />
                  Joined in {state.selectedRecipient.joinedYear}
                </span>
              </div>
            </div>

            {/* Amount Box */}
            <div className="mt-3.5 w-full py-5 rounded-2xl bg-[#F4F5F7] dark:bg-[#262932] flex items-center justify-center gap-2.5">
              <RobuxIcon size={28} />
              <span className="text-[28px] font-semibold tracking-[-0.015em] tabular-nums">
                {formatExactRobux(effectiveAmount)}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 grid grid-cols-2 gap-3 w-full">
              <button
                type="button"
                disabled={state.isSending}
                onClick={onExecuteSend}
                data-testid="send-confirm-btn"
                className="h-[46px] rounded-xl bg-[#335FFF] hover:bg-[#254CE0] disabled:bg-[#335FFF]/90 text-white text-[15px] font-bold flex items-center justify-center transition-colors"
              >
                {state.isSending ? (
                  <Loader2 className="w-5 h-5 animate-spin text-white" />
                ) : isGift ? (
                  'Send Gift'
                ) : (
                  'Send'
                )}
              </button>
              <button
                type="button"
                disabled={state.isSending}
                onClick={() => onUpdateState((prev) => ({ ...prev, step: 'amount' }))}
                className="h-[46px] rounded-xl bg-[#E5E7EB] hover:bg-[#D8DCE2] dark:bg-[#2B2F3A] dark:hover:bg-[#353A47] text-[#111216] dark:text-white text-[15px] font-bold transition-colors disabled:opacity-60"
              >
                Edit
              </button>
            </div>

            <p className="mt-3.5 text-[11px] leading-snug text-[#6B7280] dark:text-[#9CA3AF]">
              You need an age check or parental consent to send Robux. Once you send, you cannot cancel.
            </p>
          </div>
        )}

        {/* STEP 4: Modal Style Success */}
        {state.step === 'success' && (
          <div className="px-6 pb-6 pt-7 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full border-[3px] border-[#111216] dark:border-white flex items-center justify-center mb-4">
              <Check className="w-8 h-8 text-[#111216] dark:text-white" strokeWidth={2.5} />
            </div>
            <p
              data-testid="send-success-message"
              className="text-[15.5px] font-medium text-[#1F2329] dark:text-[#E5E7EB] mb-7"
            >
              {state.lastSentMessage}
            </p>
            <button
              type="button"
              onClick={onClose}
              data-testid="send-success-ok-btn"
              className="w-full py-3.5 rounded-xl bg-[#335FFF] hover:bg-[#254CE0] text-white text-[15.5px] font-bold transition-colors"
            >
              OK
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
