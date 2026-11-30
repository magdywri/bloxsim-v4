import React from 'react';

/**
 * Exact official ROBLOX wordmark (matches image_51e99e7c.png: chunky R, tilted square O, solid BLOX).
 */
export function RobloxWordmark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center font-black tracking-[-0.03em] select-none text-[#393B3D] dark:text-white ${className}`}
    >
      <span className="text-[21px] leading-none font-black">R</span>
      <svg
        viewBox="0 0 24 24"
        className="w-[18px] h-[18px] mx-[0.5px] inline-block translate-y-[0.5px]"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M5.6 1.8L22.2 6.3L17.7 22.9L1.1 18.4L5.6 1.8ZM10.4 9.7L9.4 13.4L13.1 14.4L14.1 10.7L10.4 9.7Z"
        />
      </svg>
      <span className="text-[21px] leading-none font-black tracking-[-0.02em]">BLOX</span>
    </span>
  );
}

/**
 * Exact official Roblox Robux hexagonal coin icon (matches image_1fa06e00.png & image_ba2f4545.png):
 * crisp outer hexagon border + clean white gap + SOLID dark charcoal inner hexagon with rounded-square hollow center.
 */
export function RobuxIcon({
  size = 20,
  className = '',
  muted = false,
}: {
  size?: number;
  className?: string;
  muted?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className={`shrink-0 ${
        muted ? 'text-[#8C929C] dark:text-[#6B7280]' : 'text-[#1F2124] dark:text-white'
      } ${className}`}
      aria-hidden="true"
    >
      <path
        d="M14 2.1L24.2 7.98V20.02L14 25.9L3.8 20.02V7.98L14 2.1Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M14 6.15L20.8 10.08V17.92L14 21.85L7.2 17.92V10.08L14 6.15ZM11.75 11.25C11.47 11.25 11.25 11.47 11.25 11.75V16.25C11.25 16.53 11.47 16.75 11.75 16.75H16.25C16.53 16.75 16.75 16.53 16.75 16.25V11.75C16.75 11.47 16.53 11.25 16.25 11.25H11.75Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Exact spiraling hexagonal "P" Roblox Plus icon (matches image_9236df11.png & image_e30637d7.png).
 */
export function RobloxPlusIcon({ size = 21, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M6.8 18.8L4.3 17.3V7.3L12 2.8L19.7 7.3V16.7L12 21.2L9.3 19.6V8.9H14.3C15.4 8.9 16 9.5 16 10.6V12.6C16 13.7 15.4 14.2 14.3 14.2H11.8" />
    </svg>
  );
}

/**
 * Exact Send icon from the top balance pill [↑_ Send] (matches image_07e0da4a.png).
 */
export function SendBoxIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 13.2V3.8" />
      <path d="M6.6 7.2L10 3.8L13.4 7.2" />
      <path d="M4.2 16.5H15.8" />
    </svg>
  );
}

/**
 * Exact Roblox blue tilted-square Verified Badge.
 */
export function VerifiedBadgeIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-label="Verified"
    >
      <rect
        x="2.5"
        y="2.5"
        width="15"
        height="15"
        rx="2.6"
        transform="rotate(14 10 10)"
        fill="#0066FF"
      />
      <path
        d="M6.4 10.3L8.8 12.7L13.8 7.4"
        stroke="white"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Exact Roblox 360-degree blocky Avatar Try-On icon on the blue PDP button (matches image_7f5c7af9.png & image_45a707d6.png).
 */
export function AvatarTryOnIcon({ size = 25, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Blocky rounded square Roblox head */}
      <rect x="11.2" y="4.5" width="5.6" height="5.2" rx="1.6" />
      {/* Blocky R6 torso, arms, and split legs */}
      <path d="M9.6 10.2H18.4C19.3 10.2 20 10.9 20 11.8V16.4C20 17.1 19.4 17.6 18.7 17.6H17.5V20.8C17.5 21.5 17 22 16.3 22H15.2C14.7 22 14.3 21.6 14.3 21.1V18.4H13.7V21.1C13.7 21.6 13.3 22 12.8 22H11.7C11 22 10.5 21.5 10.5 20.8V17.6H9.3C8.6 17.6 8 17.1 8 16.4V11.8C8 10.9 8.7 10.2 9.6 10.2Z" />
      {/* Crisp 360° oval platform ring around feet */}
      <path d="M7.2 19.6C4.7 20.3 3.4 21.3 3.4 22.3C3.4 24 8.1 25.3 14 25.3C19.9 25.3 24.6 24 24.6 22.3C24.6 21.3 23.3 20.3 20.8 19.6" />
    </svg>
  );
}

/* ============================================================================
 * EXACT SIDEBAR ICONS pixel-matched to zoomed-in reference screenshots:
 * image_f31783f3.png .. image_0a785e8c.png
 * ============================================================================ */

export function SidebarProfileIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9.1" y="4.2" width="5.8" height="5.8" rx="1.1" transform="rotate(12 12 7.1)" />
      <path d="M5.6 19.3C6.1 15.1 7.6 13.5 12 13.5C16.4 13.5 17.9 15.1 18.4 19.3C16.6 20.3 14.4 20.8 12 20.8C9.6 20.8 7.4 20.3 5.6 19.3Z" />
    </svg>
  );
}

export function SidebarMessagesIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 5.6H19.5C20.2 5.6 20.8 6.2 20.8 6.9V16.1C20.8 16.8 20.2 17.4 19.5 17.4H14.4L12 20.2L9.6 17.4H4.5C3.8 17.4 3.2 16.8 3.2 16.1V6.9C3.2 6.2 3.8 5.6 4.5 5.6Z" />
      <path d="M8.8 10.3H15.2" />
      <path d="M10.4 13.2H13.6" />
    </svg>
  );
}

export function SidebarFriendsIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {/* Left person with tilted Roblox square head */}
      <rect x="5.4" y="4.8" width="4.8" height="4.8" rx="1" transform="rotate(14 7.8 7.2)" />
      <path d="M3.2 18.8C3.6 15.4 5 13.9 8.1 13.9C11.2 13.9 12.6 15.4 13 18.8C11.5 19.5 9.8 19.8 8.1 19.8C6.4 19.8 4.7 19.5 3.2 18.8Z" />
      {/* Right person with circular head */}
      <circle cx="16.4" cy="7.3" r="2.5" />
      <path d="M14.4 14.1C15.1 13.9 15.8 13.8 16.6 13.8C19.3 13.8 20.5 15.2 20.9 18.2C19.7 18.8 18.3 19.1 16.8 19.1" />
    </svg>
  );
}

export function SidebarAvatarIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5.6" r="2.3" />
      <path d="M9.1 10.1L6.8 14.9L8.5 15.6L9.9 13.2V19.9H11.5V15.9H12.5V19.9H14.1V13.2L15.5 15.6L17.2 14.9L14.9 10.1C14.6 9.5 14 9.1 13.3 9.1H10.7C10 9.1 9.4 9.5 9.1 10.1Z" />
    </svg>
  );
}

export function SidebarInventoryIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="8.2" y="4.3" width="7.6" height="3.1" rx="0.9" />
      <path d="M6.4 7.4H17.6L19.8 12.1C18.3 12.8 16.7 12.8 15.3 12.1C14.2 12.8 12.9 12.8 12 12.1C11.1 12.8 9.8 12.8 8.7 12.1C7.3 12.8 5.7 12.8 4.2 12.1L6.4 7.4Z" />
      <path d="M5.6 12.5V19.5H13.6V12.5" />
      <path d="M18.4 12.5V19.5" />
    </svg>
  );
}

export function SidebarTradeIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.5 6.4H17.8M17.8 6.4L15.5 4.2M17.8 6.4L15.5 8.6" />
      <path d="M14.2 10.6H6.8M6.8 10.6L9.1 8.4M6.8 10.6L9.1 12.8" />
      <path d="M4.2 15.4H10.6C11.5 15.4 12.3 15.9 12.7 16.6H14.3C15.1 16.6 15.7 17.2 15.7 17.9C16.9 17.1 18.2 16.2 19.3 15.7C20 15.4 20.6 16.1 20.1 16.8L16.5 19.8C15.8 20.4 14.8 20.7 13.8 20.6L8.2 19.9H4.2V15.4Z" />
    </svg>
  );
}

export function SidebarCommunitiesIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8.4" r="2.2" />
      <path d="M7.9 19.2C8.3 16.1 9.6 14.8 12 14.8C14.4 14.8 15.7 16.1 16.1 19.2C14.8 19.8 13.4 20.1 12 20.1C10.6 20.1 9.2 19.8 7.9 19.2Z" />
      <circle cx="6.2" cy="9.4" r="1.75" />
      <path d="M3.2 17.4C3.5 15.2 4.6 14.2 6.5 14.2" />
      <circle cx="17.8" cy="9.4" r="1.75" />
      <path d="M20.8 17.4C20.5 15.2 19.4 14.2 17.5 14.2" />
    </svg>
  );
}

export function SidebarBlogIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.6 4.4L19.6 9.4L16.6 12.4L11.6 7.4L14.6 4.4Z" />
      <path d="M11.6 7.4L6.3 9.9L4.6 19.4L14.1 17.7L16.6 12.4" />
      <path d="M4.6 19.4L10.4 13.6" />
      <circle cx="11.4" cy="12.6" r="1.25" />
    </svg>
  );
}

export function SidebarOfficialStoreIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.6 6.4V5.2C9.6 4.2 10.4 3.5 11.4 3.5H12.6C13.6 3.5 14.4 4.2 14.4 5.2V6.4" />
      <path d="M6.3 10.5C6.3 8.2 8.2 6.4 10.6 6.4H13.4C15.8 6.4 17.7 8.2 17.7 10.5V18.2C17.7 19.4 16.8 20.3 15.6 20.3H8.4C7.2 20.3 6.3 19.4 6.3 18.2V10.5Z" />
      <circle cx="12" cy="11.2" r="1.4" />
      <path d="M6.5 15.2H17.5" />
      <path d="M9.6 15.2V17.4" />
    </svg>
  );
}

export function SidebarGiftCardsIcon({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="7.8" width="17" height="11.5" rx="2" />
      <path d="M3.5 15.2H20.5" />
      <path d="M12 7.8C12 5.9 10.4 4.8 9.2 5.3C8.2 5.8 8.4 7.4 10.4 7.8" />
      <path d="M12 7.8C12 5.9 13.6 4.8 14.8 5.3C15.8 5.8 15.6 7.4 13.6 7.8" />
      <path d="M12 7.8L10 10.2" />
      <path d="M12 7.8L14 10.2" />
    </svg>
  );
}

export function PaymentBrandBadge({ brand }: { brand: 'visa' | 'mastercard' | 'paypal' | 'discover' | 'amex' }) {
  switch (brand) {
    case 'visa':
      return (
        <span className="inline-flex items-center justify-center w-11 h-7 rounded border border-gray-200 dark:border-gray-700 bg-white text-[#1434CB] font-black italic text-[11px] tracking-tighter">
          VISA
        </span>
      );
    case 'mastercard':
      return (
        <span className="inline-flex items-center justify-center w-11 h-7 rounded border border-gray-200 dark:border-gray-700 bg-white">
          <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
            <circle cx="9.5" cy="8" r="6" fill="#EB001B" />
            <circle cx="16.5" cy="8" r="6" fill="#F79E1B" fillOpacity="0.9" />
          </svg>
        </span>
      );
    case 'paypal':
      return (
        <span className="inline-flex items-center justify-center w-11 h-7 rounded border border-gray-200 dark:border-gray-700 bg-white text-[#003087] font-extrabold text-[10px]">
          <span className="text-[#003087]">Pay</span>
          <span className="text-[#009CDE]">Pal</span>
        </span>
      );
    case 'discover':
      return (
        <span className="inline-flex items-center justify-center w-11 h-7 rounded border border-gray-200 dark:border-gray-700 bg-white text-[#111] font-bold text-[8px] tracking-tight">
          DISC<span className="text-[#F97316]">O</span>VER
        </span>
      );
    case 'amex':
      return (
        <span className="inline-flex items-center justify-center w-11 h-7 rounded bg-[#2E77BC] text-white font-black text-[9px] tracking-tight">
          AMEX
        </span>
      );
  }
}

export function PrivacyChoicesIcon() {
  return (
    <svg width="26" height="13" viewBox="0 0 30 14" fill="none" className="inline-block ml-1 align-middle" aria-hidden="true">
      <rect x="0.75" y="0.75" width="28.5" height="12.5" rx="6.25" fill="#FFFFFF" stroke="#0066FF" strokeWidth="1.5" />
      <path d="M15 0.75H23C26.45 0.75 29.25 3.55 29.25 7C29.25 10.45 26.45 13.25 23 13.25H13.5L15 0.75Z" fill="#0066FF" />
      <path d="M5.5 7.2L7.5 9.2L11 5.2" stroke="#0066FF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 4.8L23.4 9.2M23.4 4.8L19 9.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
