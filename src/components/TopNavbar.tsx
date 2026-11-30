import React, { useEffect, useRef, useState } from 'react';
import { Bell, Menu, Search, Settings } from 'lucide-react';
import type { EditProfileTab, PageView, TransactionRecord, UserProfile } from '../types/app';
import { formatCompactRobux } from '../utils/robux';
import { RobloxPlusIcon, RobloxWordmark, RobuxIcon, VerifiedBadgeIcon } from './Icons';
import { UserAvatar } from './ItemArtwork';

interface TopNavbarProps {
  currentView: PageView;
  onNavigate: (view: PageView) => void;
  profile: UserProfile;
  robuxBalance: number;
  compactBalance: boolean;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onOpenEditProfile: (tab?: EditProfileTab) => void;
  onToggleMobileSidebar: () => void;
  onShowToast: (msg: string) => void;
  transactions: TransactionRecord[];
}

export const TopNavbar = React.memo(function TopNavbar({
  currentView,
  onNavigate,
  profile,
  robuxBalance,
  compactBalance,
  globalSearch,
  onGlobalSearchChange,
  onOpenEditProfile,
  onToggleMobileSidebar,
  onShowToast,
  transactions,
}: TopNavbarProps) {
  const [openMenu, setOpenMenu] = useState<'none' | 'notifications' | 'robux' | 'settings'>('none');
  const [notifLoading, setNotifLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleNotifications = () => {
    if (openMenu === 'notifications') {
      setOpenMenu('none');
      return;
    }
    setOpenMenu('notifications');
    setNotifLoading(true);
    window.setTimeout(() => setNotifLoading(false), 380);
  };

  const navItems: { id: PageView; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'charts', label: 'Charts' },
    { id: 'marketplace', label: 'Marketplace' },
    { id: 'create', label: 'Create' },
  ];

  return (
    <header className="sticky top-0 z-40 h-[44px] w-full bg-[#F7F8FA] dark:bg-[#191B1F] border-b border-[#E3E5E8] dark:border-[#2B2E35] px-3 sm:px-4 flex items-center justify-between gap-3">
      {/* Left: Mobile drawer + Brand + Nav links */}
      <div className="flex items-center gap-3 sm:gap-5 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Toggle sidebar menu"
          className="lg:hidden p-1.5 rounded-md text-[#111216] dark:text-white hover:bg-black/5 dark:hover:bg-white/10"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Roblox Home"
          className="shrink-0 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#335FFF] rounded"
        >
          <RobloxWordmark />
        </button>

        <nav className="hidden md:flex items-center gap-1.5" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'marketplace' && currentView === 'item-detail');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3 py-1.5 text-[14.5px] tracking-[-0.01em] whitespace-nowrap shrink-0 rounded-md transition-colors ${
                  active
                    ? 'font-semibold text-[#111216] dark:text-white relative after:content-[""] after:absolute after:left-3 after:right-3 after:-bottom-[6px] after:h-[2px] after:bg-[#111216] dark:after:bg-white'
                    : 'font-medium text-[#2B2D31] dark:text-[#C5C8CE] hover:text-[#111216] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Global Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onNavigate('marketplace');
          }}
          className="hidden sm:flex items-center relative w-[200px] md:w-[260px] lg:w-[290px] ml-2"
        >
          <Search className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Search Marketplace"
            className="w-full h-[32px] pl-9 pr-3 rounded-lg bg-[#EAECEF] dark:bg-[#252830] border border-transparent focus:border-[#335FFF] focus:bg-white dark:focus:bg-[#1E2025] text-[13.5px] text-[#111216] dark:text-white placeholder:text-[#6B7280] focus:outline-none transition-colors"
          />
        </form>
      </div>

      {/* Right: User profile + Bell + Robux balance + Settings */}
      <div ref={menuRef} className="flex items-center gap-2 sm:gap-3 shrink-0 relative">
        {profile.enableHeaderUsername && (
          <button
            type="button"
            onClick={() => onOpenEditProfile('profile')}
            className="flex items-center gap-2 px-1.5 py-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            title="Edit Profile"
          >
            <UserAvatar seed={profile.avatarSeed} avatarUrl={profile.avatarUrl} size={26} />
            <span className="hidden sm:inline text-[14px] font-semibold tracking-[-0.01em] text-[#111216] dark:text-white max-w-[115px] truncate">
              {profile.displayName}
            </span>
            {profile.verifiedBadge && <VerifiedBadgeIcon size={14} />}
            {profile.robloxPlusBadge && (
              <RobloxPlusIcon size={14} className="text-[#111216] dark:text-white" />
            )}
          </button>
        )}

        {/* Notifications Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={toggleNotifications}
            aria-label="Notifications"
            className="p-1.5 rounded-md text-[#111216] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors relative"
          >
            <Bell className="w-[19px] h-[19px]" strokeWidth={2} />
          </button>

          {openMenu === 'notifications' && (
            <div className="absolute right-0 mt-2 w-[310px] sm:w-[340px] min-h-[280px] rounded-xl bg-white dark:bg-[#1E2025] border border-[#E3E5E8] dark:border-[#31353E] shadow-xl flex flex-col overflow-hidden animate-modal-pop z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#EBEDF0] dark:border-[#2C3038]">
                <span className="text-[14px] font-bold text-[#111216] dark:text-white">Notifications</span>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu('none');
                    onOpenEditProfile('notifications');
                  }}
                  className="text-[12px] font-medium text-[#60646C] dark:text-[#9CA3AF] hover:text-[#111216] dark:hover:text-white"
                >
                  Settings
                </button>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                {notifLoading ? (
                  <div className="flex items-center gap-1.5" aria-label="Loading notifications">
                    <span className="w-2 h-2 rounded-sm bg-[#335FFF] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-sm bg-[#335FFF] animate-bounce" style={{ animationDelay: '120ms' }} />
                    <span className="w-2 h-2 rounded-sm bg-[#335FFF] animate-bounce" style={{ animationDelay: '240ms' }} />
                  </div>
                ) : transactions.length === 0 ? (
                  <>
                    <div className="w-11 h-11 rounded-full bg-[#F2F4F7] dark:bg-[#2A2D35] flex items-center justify-center mb-3 text-[#8C929C]">
                      <Bell className="w-5 h-5" />
                    </div>
                    <p className="text-[14px] font-semibold text-[#111216] dark:text-white">No Notifications</p>
                    <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">You're all caught up!</p>
                  </>
                ) : (
                  <div className="w-full space-y-2 text-left max-h-[240px] overflow-y-auto">
                    {transactions.slice(0, 6).map((tx) => (
                      <div
                        key={tx.id}
                        className="p-2.5 rounded-lg bg-[#F7F8FA] dark:bg-[#252830] border border-[#EBEDF0] dark:border-[#31353E]"
                      >
                        <div className="text-[12px] font-semibold text-[#111216] dark:text-white">
                          {tx.title}
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 flex items-center justify-between">
                          <span>{tx.recipient ? `To ${tx.recipient}` : 'Completed'}</span>
                          <span className="tabular-nums">{tx.timestamp}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Robux Balance Pill + Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'robux' ? 'none' : 'robux')}
            aria-label="Robux balance menu"
            data-testid="header-robux-balance"
            className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <RobuxIcon size={19} />
            <span className="text-[14px] font-semibold tabular-nums tracking-[-0.01em] text-[#111216] dark:text-white">
              {formatCompactRobux(robuxBalance, compactBalance)}
            </span>
          </button>

          {openMenu === 'robux' && (
            <div className="absolute right-0 mt-2 w-[195px] rounded-xl bg-white dark:bg-[#1E2025] border border-[#E3E5E8] dark:border-[#31353E] shadow-xl py-1.5 animate-modal-pop z-50">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onNavigate('home');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                Buy Robux
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenEditProfile('transaction');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                My Transactions
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenEditProfile('profile');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                Redeem Roblox Codes
              </button>
            </div>
          )}
        </div>

        {/* Settings Gear + Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'settings' ? 'none' : 'settings')}
            aria-label="Settings menu"
            className="p-1.5 rounded-md text-[#111216] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <Settings className="w-[19px] h-[19px]" strokeWidth={2} />
          </button>

          {openMenu === 'settings' && (
            <div className="absolute right-0 mt-2 w-[180px] rounded-xl bg-white dark:bg-[#1E2025] border border-[#E3E5E8] dark:border-[#31353E] shadow-xl py-1.5 animate-modal-pop z-50">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenEditProfile('settings');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenEditProfile('autogift');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                Quick Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenEditProfile('disclaimer');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                Help & Safety
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenEditProfile('profile');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                Switch Accounts
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onShowToast('Local simulator session active');
                }}
                className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-[#111216] dark:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});
