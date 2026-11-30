import React from 'react';
import { Globe } from 'lucide-react';
import { PrivacyChoicesIcon } from './Icons';

interface FooterProps {
  language: string;
  onLanguageChange: (lang: string) => void;
  onShowInfo: (msg: string) => void;
}

const FOOTER_LINKS = [
  'About Us',
  'Jobs',
  'Newsroom',
  'Parents',
  'Buy Gift Cards',
  'Help',
  'Terms',
  'Accessibility',
  'Privacy',
];

export function Footer({ language, onLanguageChange, onShowInfo }: FooterProps) {
  return (
    <footer className="w-full max-w-[920px] mx-auto pt-12 pb-10 px-4 text-[#60646C] dark:text-[#9CA3AF]">
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-[13px] font-medium">
        {FOOTER_LINKS.map((label) => (
          <button
            key={label}
            type="button"
            onClick={() => onShowInfo(`${label} — Educational simulation preview`)}
            className="hover:text-[#111216] dark:hover:text-white transition-colors"
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onShowInfo('Privacy choices stored locally in your browser')}
          className="inline-flex items-center hover:text-[#111216] dark:hover:text-white transition-colors"
        >
          Your Privacy Choices
          <PrivacyChoicesIcon />
        </button>
        <button
          type="button"
          onClick={() => onShowInfo('Sitemap — Home, Marketplace, Edit Profile, Auto Gift')}
          className="hover:text-[#111216] dark:hover:text-white transition-colors"
        >
          Sitemap
        </button>
      </div>

      <div className="mt-8 pt-6 border-t border-[#E5E7EB] dark:border-[#2B2E35] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative inline-flex items-center">
          <Globe className="w-4 h-4 text-[#60646C] dark:text-[#9CA3AF] absolute left-3 pointer-events-none" />
          <select
            aria-label="Select Language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="pl-9 pr-8 py-2 rounded-lg border border-[#D4D7DC] dark:border-[#373B44] bg-white dark:bg-[#1E2025] text-[13px] font-medium text-[#111216] dark:text-white focus:outline-none focus:border-[#335FFF]"
          >
            <option value="English (United States)">English (United States)</option>
            <option value="العربية (Arabic)">العربية (Arabic)</option>
            <option value="Español (Latinoamérica)">Español (Latinoamérica)</option>
            <option value="Français (France)">Français (France)</option>
          </select>
        </div>

        <p className="text-[11px] leading-relaxed text-[#717680] dark:text-[#8B929E] max-w-[540px] text-center sm:text-left">
          ©2026 Roblox Corporation. Roblox, the Roblox logo and Powering Imagination are among our registered and
          unregistered trademarks in the U.S. and other countries.
        </p>
      </div>
    </footer>
  );
}
