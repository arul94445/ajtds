import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type NavItemKey = 'home' | 'contact' | 'help' | 'manual';

interface TopNavbarProps {
  activeKey: NavItemKey;
  onSelect: (key: NavItemKey) => void;
}

const NAV_ITEMS: Array<{ key: NavItemKey; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'contact', label: 'Contact' },
  { key: 'help', label: 'Help' },
  { key: 'manual', label: 'User manual' },
];

export function TopNavbar({ activeKey, onSelect }: TopNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleClick = (key: NavItemKey) => {
    onSelect(key);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#153668] dark:bg-[#0b1f3d] text-white shadow-sm border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleClick('home')}
            className="text-base sm:text-lg font-bold tracking-tight text-white hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 rounded"
          >
            TDS Portal
          </button>

          {/* Desktop Navigation — strictly 4 items */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center h-full gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-link="true"
                  onClick={() => handleClick(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full px-4 flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-amber-400 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-3 right-3 h-[3px] rounded-t bg-[#f59e0b]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#0f2a52] dark:bg-[#08172e] border-t border-white/10 px-4 py-2 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-link="true"
                onClick={() => handleClick(item.key)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                  isActive
                    ? 'bg-white/10 text-amber-300'
                    : 'text-slate-100 hover:bg-white/5'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-amber-400"
                  />
                )}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
