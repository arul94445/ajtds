import { useState } from 'react';
import { Megaphone, Pause, Play } from 'lucide-react';
import type { AnnouncementItem } from '../types';

interface AnnouncementsTickerProps {
  announcements: AnnouncementItem[];
  onViewAll: () => void;
}

export function AnnouncementsTicker({ announcements, onViewAll }: AnnouncementsTickerProps) {
  const [paused, setPaused] = useState(false);

  const items = announcements.length > 0 ? announcements : [];

  return (
    <div
      role="region"
      aria-label="Announcements ticker"
      className="w-full bg-[#fffbeb] dark:bg-amber-950/35 border-b border-amber-200 dark:border-amber-800/60"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-0 sm:h-11 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-1.5">
        {/* Left Navy Pill Badge */}
        <div className="order-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0f2a52] dark:bg-amber-600 text-white text-xs font-semibold shrink-0 whitespace-nowrap">
          <Megaphone className="w-3.5 h-3.5 text-amber-400 dark:text-white shrink-0" />
          <span>Announcements</span>
        </div>

        {/* Right Controls — stay together cleanly on mobile & desktop */}
        <div className="order-2 sm:order-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play announcements ticker' : 'Pause announcements ticker'}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-full border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-[#0f2a52] dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center px-3 h-9 sm:h-8 rounded-full border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#0f2a52] dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            View All ({items.length})
          </button>
        </div>

        {/* Horizontal Scrolling Marquee — full-width row on mobile, center column on sm+ */}
        <div className="order-3 sm:order-2 w-full sm:w-auto relative sm:flex-1 overflow-hidden h-7 sm:h-full flex items-center [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)]">
          {items.length === 0 ? (
            <span className="text-xs text-slate-600 dark:text-slate-300 italic">
              No active announcements.
            </span>
          ) : (
            <div
              className={`tds-marquee-track items-center gap-8 ${paused ? 'paused' : ''}`}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 shrink-0 pr-8" aria-hidden={dup === 1}>
                  {items.map((item) => (
                    <span
                      key={`${dup}-${item.id}`}
                      className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#0f2a52] dark:text-amber-100 whitespace-nowrap"
                    >
                      {item.badge && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-200/80 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200">
                          {item.badge}
                        </span>
                      )}
                      <span>{item.text}</span>
                      {item.label && (
                        <span className="text-xs font-normal text-amber-800/80 dark:text-amber-300/80">
                          ({item.label})
                        </span>
                      )}
                      <span aria-hidden="true" className="text-amber-400 dark:text-amber-600 ml-3">
                        •
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
