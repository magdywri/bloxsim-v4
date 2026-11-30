import React from 'react';
import { X } from 'lucide-react';
import type { EditProfileTab, PageView, UserProfile } from '../types/app';
import {
  RobloxPlusIcon,
  SidebarAvatarIcon,
  SidebarBlogIcon,
  SidebarCommunitiesIcon,
  SidebarFriendsIcon,
  SidebarGiftCardsIcon,
  SidebarInventoryIcon,
  SidebarMessagesIcon,
  SidebarOfficialStoreIcon,
  SidebarProfileIcon,
  SidebarTradeIcon,
  VerifiedBadgeIcon,
} from './Icons';
import { UserAvatar } from './ItemArtwork';

interface SidebarProps {
  currentView: PageView;
  profile: UserProfile;
  friendsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenEditProfile: (tab?: EditProfileTab) => void;
  onNavigate: (view: PageView) => void;
  onScrollToSection: (sectionId: string) => void;
  autoGiftFlash?: 'none' | 'on' | 'off';
  autoGiftFlashKey?: number;
}

export const Sidebar = React.memo(function Sidebar({
  currentView,
  profile,
  friendsCount,
  mobileOpen,
  onCloseMobile,
  onOpenEditProfile,
  onNavigate,
  onScrollToSection,
  autoGiftFlash = 'none',
  autoGiftFlashKey = 0,
}: SidebarProps) {
  const navRows = [
    {
      label: 'Profile',
      icon: <SidebarProfileIcon size={21} />,
      active: false,
      onClick: () => onOpenEditProfile('profile'),
    },
    {
      label: 'Roblox Plus',
      icon: <RobloxPlusIcon size={21} />,
      active: currentView === 'home',
      onClick: () => {
        onNavigate('home');
        onScrollToSection('section-roblox-plus');
      },
    },
    {
      label: 'Messages',
      icon: <SidebarMessagesIcon size={21} />,
      badge: '20',
      active: false,
      onClick: () => onOpenEditProfile('transaction'),
    },
    {
      label: 'Friends',
      icon: <SidebarFriendsIcon size={21} />,
      badge: String(friendsCount + 8),
      active: false,
      onClick: () => onOpenEditProfile('friends'),
    },
    {
      label: 'Avatar',
      icon: <SidebarAvatarIcon size={21} />,
      active: false,
      onClick: () => onNavigate('marketplace'),
    },
    {
      label: 'Inventory',
      icon: <SidebarInventoryIcon size={21} />,
      active: currentView === 'marketplace' || currentView === 'item-detail',
      onClick: () => onNavigate('marketplace'),
    },
    {
      label: 'Trade',
      icon: <SidebarTradeIcon size={21} />,
      active: false,
      onClick: () => onOpenEditProfile('autogift'),
    },
    {
      label: 'Communities',
      icon: <SidebarCommunitiesIcon size={21} />,
      active: currentView === 'charts',
      onClick: () => onNavigate('charts'),
    },
    {
      label: 'Blog',
      icon: <SidebarBlogIcon size={21} />,
      active: false,
      onClick: () => onOpenEditProfile('disclaimer'),
    },
    {
      label: 'Official Store',
      icon: <SidebarOfficialStoreIcon size={21} />,
      active: false,
      onClick: () => onNavigate('marketplace'),
    },
    {
      label: 'Buy Gift Cards',
      icon: <SidebarGiftCardsIcon size={21} />,
      active: false,
      onClick: () => {
        onNavigate('home');
        onScrollToSection('section-packages');
      },
    },
  ];

  const avatarFlashClass =
    autoGiftFlash === 'on'
      ? 'animate-avatar-flash-green'
      : autoGiftFlash === 'off'
        ? 'animate-avatar-flash-red'
        : '';

  const content = (
    <div className="h-full flex flex-col justify-between bg-white dark:bg-[#191B1F] border-r border-[#EBEDF0] dark:border-[#2B2E35] px-2.5 py-3 select-none">
      <div>
        {/* Mobile header close */}
        <div className="flex items-center justify-between lg:hidden mb-2 px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Menu</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Profile Row */}
        <button
          type="button"
          onClick={() => {
            onOpenEditProfile('profile');
            onCloseMobile();
          }}
          data-testid="sidebar-profile-trigger"
          className="w-full flex items-center gap-3 px-2.5 py-1.5 rounded-lg hover:bg-[#F2F4F7] dark:hover:bg-[#252830] transition-colors text-left mb-2"
        >
          <span
            key={autoGiftFlashKey}
            data-testid="sidebar-avatar-ring"
            className={`rounded-full inline-flex shrink-0 ${avatarFlashClass}`}
          >
            <UserAvatar seed={profile.avatarSeed} avatarUrl={profile.avatarUrl} size={30} />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#111216] dark:text-white truncate">
            {profile.displayName}
          </span>
          {profile.verifiedBadge && <VerifiedBadgeIcon size={14} />}
        </button>

        {/* Navigation Links matching reference sidebar */}
        <nav className="space-y-0.5" aria-label="Sidebar navigation">
          {navRows.map((row) => (
            <button
              key={row.label}
              type="button"
              onClick={() => {
                row.onClick();
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-[8.5px] rounded-lg text-[15px] tracking-[-0.01em] transition-colors ${
                row.active
                  ? 'bg-[#F0F1F4] dark:bg-[#262932] font-semibold text-[#111216] dark:text-white'
                  : 'font-medium text-[#1F2329] dark:text-[#D5D8DF] hover:bg-[#F2F4F7] dark:hover:bg-[#252830]'
              }`}
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span className="w-[21px] h-[21px] flex items-center justify-center text-[#111216] dark:text-[#E5E7EB] shrink-0">
                  {row.icon}
                </span>
                <span className="truncate">{row.label}</span>
              </span>
              {row.badge && (
                <span className="ml-2 px-2 py-[1.5px] min-w-[27px] text-center rounded-full bg-[#111216] dark:bg-[#3A3E4A] text-white text-[11px] font-bold tabular-nums">
                  {row.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Bottom Roblox Plus Promo Card */}
      <div className="mt-4 px-1">
        <div className="rounded-xl border border-[#E3E5E8] dark:border-[#2C3038] bg-[#FAFAFB] dark:bg-[#20232A] p-3.5">
          <div className="mb-2.5 text-[#111216] dark:text-white">
            <RobloxPlusIcon size={21} />
          </div>
          <p className="text-[12px] leading-[1.45] text-[#4B5563] dark:text-[#9CA3AF] mb-2.5">
            More fun for less Robux. Subscribe to Roblox Plus.
          </p>
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              onScrollToSection('section-roblox-plus');
              onCloseMobile();
            }}
            className="text-[12.5px] font-semibold text-[#111216] dark:text-white underline underline-offset-2 hover:opacity-75 transition-opacity"
          >
            Subscribe
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[200px] shrink-0 sticky top-[44px] h-[calc(100vh-44px)] overflow-y-auto">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[224px] max-w-[80vw] h-full z-10 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
});
