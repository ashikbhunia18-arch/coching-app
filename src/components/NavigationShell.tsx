import React from 'react';
import { ArrowLeft, Globe, History, Home, ShieldCheck, Trophy, User } from 'lucide-react';
import { LANGUAGES } from '../data/curriculum';
import { getAppStrings } from '../lib/i18n';
import { AppScreen } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationShellProps {
  activeScreen: AppScreen;
  canGoBack: boolean;
  isAdmin: boolean;
  language: string;
  onLanguageChange: (code: string) => void;
  onNavigateTab: (screen: 'home' | 'score' | 'history' | 'profile' | 'admin') => void;
  onBack: () => void;
  pageTitle?: string;
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeScreen,
  canGoBack,
  isAdmin,
  language,
  onLanguageChange,
  onNavigateTab,
  onBack,
  pageTitle,
  children,
}) => {
  const t = getAppStrings(language);
  const scoreLabel = language === 'bn' ? 'স্কোর' : language === 'hi' ? 'स्कोर' : 'Score';
  const isHomeTab =
    activeScreen === 'home' ||
    activeScreen === 'stream_select' ||
    activeScreen === 'subject_combo' ||
    activeScreen === 'subjects' ||
    activeScreen === 'chat' ||
    activeScreen === 'solution' ||
    activeScreen === 'exam' ||
    activeScreen === 'map_pointing';

  const navItems: Array<{
    id: 'home' | 'score' | 'history' | 'profile' | 'admin';
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    active: boolean;
  }> = [
    { id: 'home', label: t.nav.home, shortLabel: t.nav.home, icon: Home, active: isHomeTab },
    { id: 'score', label: scoreLabel, shortLabel: scoreLabel, icon: Trophy, active: activeScreen === 'score' },
    { id: 'history', label: t.nav.history, shortLabel: t.nav.historyShort, icon: History, active: activeScreen === 'history' },
    { id: 'profile', label: t.nav.profile, shortLabel: t.nav.profile, icon: User, active: activeScreen === 'profile' },
    ...(isAdmin
      ? [
          {
            id: 'admin' as const,
            label: t.nav.admin,
            shortLabel: t.nav.adminShort,
            icon: ShieldCheck,
            active: activeScreen === 'admin',
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex flex-col">
      {/* Desktop Top Bar (Strict 3-zone contract) */}
      <header className="hidden md:flex sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="w-full max-w-6xl mx-auto h-16 px-4 lg:px-6 flex items-center justify-between gap-4 lg:gap-8">
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            {canGoBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                title="Go back"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98] transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('home')}
              className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 rounded-lg"
            >
              <img
                src="/app-logo.png"
                alt=""
                className="w-8 h-8 object-contain shrink-0"
              />
              <span>VidyaPath</span>
            </button>
          </div>

          <nav className="flex items-center gap-4 lg:gap-7" aria-label="Primary">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateTab(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 rounded-sm ${
                  item.active
                    ? 'text-[#1D4ED8] border-[#1D4ED8]'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <div className="flex items-center gap-2 shrink-0">
              <Globe className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              <label htmlFor="desktop-lang" className="sr-only">
                Select language
              </label>
              <select
                id="desktop-lang"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value)}
                className="text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 max-w-[168px] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8] cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel} — {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Compact Top Bar (52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          {canGoBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:bg-slate-200 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : null}
          {!canGoBack && (
            <img
              src="/app-logo.png"
              alt=""
              className="w-7 h-7 object-contain shrink-0 ml-0.5"
            />
          )}
          <span
            className={`font-display font-bold tracking-tight text-slate-900 truncate ${
              canGoBack ? 'text-base' : 'text-lg pl-1'
            }`}
          >
            {canGoBack && pageTitle ? pageTitle : 'VidyaPath'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton compact />
          <label htmlFor="mobile-lang" className="sr-only">
            Select language
          </label>
          <select
            id="mobile-lang"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 max-w-[104px] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeLabel}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12">
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (60px) */}
      <nav
        aria-label="Mobile navigation"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe grid ${
          isAdmin ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                item.active ? 'text-[#1D4ED8]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium mt-0.5 leading-none whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
